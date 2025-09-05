// server/routes/submissions.js

const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const supabase = require('../config/db');

// @route   POST /api/submissions
// @desc    Submit an exam for grading
// @access  Private
router.post('/', auth, async (req, res) => {
  const { examId, answers } = req.body;
  const userId = req.user.id;

  if (!examId || !answers) {
    return res.status(400).json({ message: 'Exam ID and answers are required.' });
  }

  try {
    // --- SERVER-SIDE GRADING ---

    // 1. Fetch all questions and their correct options for this exam from the DB.
    // This is the source of truth. We NEVER trust the client for correct answers.
    const { data: correctQuestions, error: fetchError } = await supabase
      .from('questions')
      .select('question_id, options ( option_id, is_correct )')
      .eq('exam_id', examId);

    if (fetchError) throw fetchError;

    // 2. Calculate the score
    let score = 0;
    let correctAnswersCount = 0;
    const totalQuestions = correctQuestions.length;

    correctQuestions.forEach(question => {
      const correctOption = question.options.find(opt => opt.is_correct === true);
      const userAnswerId = answers[question.question_id];

      // If the correct option exists and the user's answer matches it
      if (correctOption && userAnswerId === correctOption.option_id) {
        correctAnswersCount++;
      }
    });
    
    // Calculate percentage score
    score = totalQuestions > 0 ? (correctAnswersCount / totalQuestions) * 100 : 0;


    // --- SAVING THE RESULTS ---

    // 3. Save the overall submission record to the 'submissions' table
    const { data: submission, error: submissionError } = await supabase
      .from('submissions')
      .insert({
        exam_id: examId,
        user_id: userId,
        score: score.toFixed(2), // Save score with 2 decimal places
      })
      .select()
      .single();

    if (submissionError) throw submissionError;

    // 4. Prepare and save the individual answers to the 'submission_answers' table
    const answersToInsert = Object.keys(answers).map(questionId => ({
        submission_id: submission.submission_id,
        question_id: parseInt(questionId, 10),
        selected_option_id: answers[questionId],
    }));

    const { error: answersError } = await supabase
        .from('submission_answers')
        .insert(answersToInsert);

    if (answersError) throw answersError;

    // 5. Send the final submission result back to the client
    res.status(201).json(submission);

  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;