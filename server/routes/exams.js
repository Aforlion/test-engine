// server/routes/exams.js

const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth'); // Our authentication middleware
const roleAuth = require('../middleware/roleAuth.js'); // Our role authorization middleware
const supabase = require('../config/db'); // Our Supabase client

const multer = require('multer'); // For handling file uploads  
const csv = require('csv-parser');  // For parsing CSV files  
const { Readable } = require('stream'); // To convert buffer to stream

// Set up multer for in-memory file storage
const upload = multer({ storage: multer.memoryStorage() }); 

// @route   GET /api/exams
// @desc    Get all exams
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    // We use our supabase client to select all entries from the 'exams' table
    const { data, error } = await supabase
      .from('exams')
      .select('*')
      .order('created_at', { ascending: false }); // Show newest exams first

    if (error) {
      throw error;
    }

    // If successful, send the list of exams back to the client
    res.json(data);

  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   POST /api/exams
// @desc    Create a new exam
// @access  Private
router.post('/', auth, async (req, res) => {
  // 1. Destructure the exam details from the request body
  const { title, description, time_limit_minutes } = req.body;

  // 2. Basic validation
  if (!title || !time_limit_minutes) {
    return res.status(400).json({ message: 'Please provide a title and a time limit.' });
  }

  try {
    // 3. Insert the new exam into the database
    // The user's ID is available from our auth middleware via req.user.id
    const { data, error } = await supabase
      .from('exams')
      .insert([
        {
          title: title,
          description: description,
          time_limit_minutes: time_limit_minutes,
          created_by: req.user.id, // Associate the exam with the logged-in user
        },
      ])
      .select() // .select() returns the newly created row
      .single(); // We expect to insert and return just one row

    if (error) {
      throw error;
    }

    // 4. Send a success response with the new exam data
    res.status(201).json(data);

  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET /api/exams/:examId
// @desc    Get a single exam by its ID
// @access  Private
router.get('/:examId', auth, async (req, res) => {
  try {
    // 1. Get the examId from the URL parameters
    const { examId } = req.params;

    // 2. Fetch the specific exam from the database
    const { data: exam, error } = await supabase
      .from('exams')
      .select('*')
      .eq('exam_id', examId) // Find the row where exam_id matches
      .single(); // We expect only one result

    // 3. Handle errors, including if no exam was found
    if (error) {
      // If the error code indicates no rows were found
      if (error.code === 'PGRST116') {
        return res.status(404).json({ message: 'Exam not found.' });
      }
      throw error;
    }

    // 4. If successful, send the exam data
    res.json(exam);

  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   POST /api/exams/:examId/questions
// @desc    Add a new question to a specific exam
// @access  Private
router.post('/:examId/questions', auth, async (req, res) => {
  // Get the examId from the URL parameter
  const { examId } = req.params;

  // Get the question details from the request body
  // We expect the options to be an array of objects
  const { question_text, options } = req.body;

  // Basic validation
  if (!question_text || !options || !Array.isArray(options) || options.length === 0) {
    return res.status(400).json({ message: 'Please provide question text and at least one option.' });
  }

  try {
    // --- This is a multi-step database operation ---

    // 1. Insert the new question into the 'questions' table
    const { data: newQuestion, error: questionError } = await supabase
      .from('questions')
      .insert({
        exam_id: examId,
        question_text: question_text,
        created_by: req.user.id,
      })
      .select()
      .single();

    if (questionError) throw questionError;

    // 2. Prepare the options for insertion by adding the new question's ID to each one
    const optionsToInsert = options.map(option => ({
      question_id: newQuestion.question_id,
      option_text: option.option_text,
      is_correct: option.is_correct,
    }));

    // 3. Insert the options into the 'options' table
    const { data: newOptions, error: optionsError } = await supabase
      .from('options')
      .insert(optionsToInsert)
      .select();

    if (optionsError) {
      // If inserting options fails, we should ideally roll back the question insertion.
      // For now, we'll log the error and send a failure response.
      // In a production app, this would be wrapped in a database transaction.
      console.error('Failed to insert options, question was created with id:', newQuestion.question_id);
      throw optionsError;
    }

    // 4. If everything is successful, send back the created question and its options
    res.status(201).json({ ...newQuestion, options: newOptions });

  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET /api/exams/:examId/questions
// @desc    Get all questions for a specific exam, including their options
// @access  Private
router.get('/:examId/questions', auth, async (req, res) => {
  try {
    const { examId } = req.params;

    // This is the powerful part. The select query tells Supabase:
    // "Get all columns from 'questions', and for each question, also get all
    // columns from the related 'options' table."
    // Supabase knows the relationship because of the foreign key we set up.
    const { data, error } = await supabase
      .from('questions')
      .select(`
        *,
        options ( * )
      `)
      .eq('exam_id', examId);

    if (error) {
      throw error;
    }

    res.json(data);

  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   POST /api/exams/:examId/questions/bulk-import
// @desc    Bulk import questions for an exam from a CSV file
// @access  Private (Admin/Examiner only)
router.post(
  '/:examId/questions/bulk-import',
  [auth, roleAuth(['admin', 'examiner']), upload.single('questionsFile')],
  (req, res) => {
    const { examId } = req.params;
    const creatorId = req.user.id;

    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded.' });
    }

    const questionsData = [];
    const readableStream = Readable.from(req.file.buffer.toString('utf-8'));

    readableStream
      .pipe(csv({ headers: false })) // We are parsing custom headers
      .on('data', (row) => {
        // This logic parses each row of the CSV into our desired JSON structure
        const question_text = row['0'];
        const options = [];
        // Loop through the rest of the columns in pairs (option, is_correct)
        for (let i = 1; row[`${i}`]; i += 2) {
          options.push({
            option_text: row[`${i}`],
            is_correct: row[`${i + 1}`].toLowerCase() === 'true',
          });
        }
        questionsData.push({ question_text, options });
      })
      .on('end', async () => {
        try {
          if (questionsData.length === 0) {
            return res.status(400).json({ message: 'CSV file is empty or invalid.' });
          }

          // This is where we call our PostgreSQL function!
          const { data, error } = await supabase.rpc('bulk_insert_questions', {
            target_exam_id: examId,
            creator_id: creatorId,
            questions_data: questionsData,
          });

          if (error) throw error;

          res.status(201).json({ message: `Successfully imported ${questionsData.length} questions.` });

        } catch (err) {
          console.error(err.message);
          res.status(500).send('Server Error: Could not process the file.');
        }
      });
  }
);

// @route   DELETE /api/exams/:examId
// @desc    Delete an exam
// @access  Private (Admin/Examiner only)
router.delete(
  '/:examId',
  [auth, roleAuth(['admin', 'examiner'])],
  async (req, res) => {
    try {
      const { examId } = req.params;

      // Our database is set up with "ON DELETE CASCADE".
      // This means when we delete this exam, PostgreSQL will automatically
      // delete all the questions and options associated with it. It's very powerful.
      const { error } = await supabase
        .from('exams')
        .delete()
        .eq('exam_id', examId);

      if (error) throw error;

      res.json({ message: 'Exam and all associated questions have been deleted.' });

    } catch (err) {
      console.error(err.message);
      res.status(500).send('Server Error');
    }
  }
);

// @route   POST /api/exams/:examId/enroll
// @desc    Enroll a student in a specific exam
// @access  Private (Admin/Examiner only)
router.post(
  '/:examId/enroll',
  [auth, roleAuth(['admin', 'examiner'])],
  async (req, res) => {
    try {
      const { examId } = req.params;
      const { studentId } = req.body; // We'll send the student's ID in the request body

      if (!studentId) {
        return res.status(400).json({ message: 'Student ID is required.' });
      }

      // Insert a new row into our linking table
      const { data, error } = await supabase
        .from('exam_enrollments')
        .insert({
          exam_id: examId,
          user_id: studentId,
        })
        .select()
        .single();

      if (error) {
        // Handle the case where the student is already enrolled (due to our UNIQUE constraint)
        if (error.code === '23505') {
          return res.status(409).json({ message: 'Student is already enrolled in this exam.' });
        }
        throw error;
      }

      res.status(201).json({ message: 'Student successfully enrolled.', enrollment: data });

    } catch (err) {
      console.error(err.message);
      res.status(500).send('Server Error');
    }
  }
);

// @route   GET /api/exams/:examId/enrollments
// @desc    Get all students enrolled in a specific exam
// @access  Private (Admin/Examiner only)
router.get(
  '/:examId/enrollments',
  [auth, roleAuth(['admin', 'examiner'])],
  async (req, res) => {
    try {
      const { examId } = req.params;

      // This query tells Supabase:
      // 1. Start at the 'exam_enrollments' table.
      // 2. Filter it to find rows matching our 'examId'.
      // 3. Instead of returning the user_id, use the relationship to fetch
      //    the full details from the 'users' table.
      const { data, error } = await supabase
        .from('exam_enrollments')
        .select(`
          enrollment_id,
          users ( user_id, username )
        `)
        .eq('exam_id', examId);

      if (error) throw error;

      // The data is nested, let's simplify it for the frontend
      const enrolledStudents = data.map(enrollment => ({
        enrollment_id: enrollment.enrollment_id,
        ...enrollment.users
      }));

      res.json(enrolledStudents);

    } catch (err) {
      console.error(err.message);
      res.status(500).send('Server Error');
    }
  }
);

// @route   PUT /api/exams/:examId
// @desc    Update an exam's details
// @access  Private (Admin/Examiner only)
router.put(
  '/:examId',
  [auth, roleAuth(['admin', 'examiner'])],
  async (req, res) => {
    const { examId } = req.params;
    const { title, description, time_limit_minutes } = req.body;

    const updateFields = {};
    if (title) updateFields.title = title;
    if (description) updateFields.description = description;
    if (time_limit_minutes) updateFields.time_limit_minutes = time_limit_minutes;

    // Check if there's anything to update
    if (Object.keys(updateFields).length === 0) {
      return res.status(400).json({ message: 'No update fields provided.' });
    }

    try {
      const { data: updatedExam, error } = await supabase
        .from('exams')
        .update(updateFields)
        .eq('exam_id', examId)
        .select()
        .single();

      if (error) throw error;

      if (!updatedExam) {
        return res.status(404).json({ message: 'Exam not found.' });
      }

      res.json(updatedExam);

    } catch (err) {
      console.error(err.message);
      res.status(500).send('Server Error');
    }
  }
);

module.exports = router;