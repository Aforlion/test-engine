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

// @route   GET /api/submissions/:submissionId
// @desc    Get detailed results for a single submission
// @access  Private (Student must own the submission)
router.get(
  '/:submissionId',
  auth, // We only need to check if they are logged in first
  async (req, res) => {
    try {
      const { submissionId } = req.params;
      const userId = req.user.id; // Get the logged-in user's ID

      // 1. Fetch the submission and perform a security check in one go.
      // This query also joins through multiple tables to get all related data.
      const { data: submission, error } = await supabase
        .from('submissions')
        .select(`
          submission_id,
          score,
          submitted_at,
          user_id,
          exam:exams (
            title,
            questions (
              question_id,
              question_text,
              options ( option_id, option_text, is_correct )
            )
          ),
          submission_answers ( question_id, selected_option_id )
        `)
        .eq('submission_id', submissionId)
        .eq('user_id', userId) // SECURITY: Ensures the user owns this submission
        .single();

      if (error) throw error;

      if (!submission) {
        // This happens if the submission doesn't exist OR the user doesn't own it.
        return res.status(404).json({ message: 'Submission not found or access denied.' });
      }

      // 2. Process the data to make it easier for the frontend to use.
      // We will combine the questions with the student's answers.
      const processedQuestions = submission.exam.questions.map(question => {
        const userAnswer = submission.submission_answers.find(
          ans => ans.question_id === question.question_id
        );
        return {
          ...question,
          user_selected_option_id: userAnswer ? userAnswer.selected_option_id : null,
        };
      });

      const result = {
        submission_id: submission.submission_id,
        score: submission.score,
        submitted_at: submission.submitted_at,
        exam_title: submission.exam.title,
        questions: processedQuestions,
      };

      res.json(result);

    } catch (err) {
      console.error(err.message);
      res.status(500).send('Server Error');
    }
  }
);

module.exports = router;