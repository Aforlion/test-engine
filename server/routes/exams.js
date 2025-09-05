// server/routes/exams.js

const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth'); // Our authentication middleware
const supabase = require('../config/db'); // Our Supabase client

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

module.exports = router;