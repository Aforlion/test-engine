// server/routes/questions.js
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth.js');
const roleAuth = require('../middleware/roleAuth.js');
const supabase = require('../config/db');

// @route   DELETE /api/questions/:questionId
// @desc    Delete a question
// @access  Private (Admin/Examiner only)
router.delete(
  '/:questionId',
  [auth, roleAuth(['admin', 'examiner'])],
  async (req, res) => {
    try {
      const { questionId } = req.params;

      // Similar to deleting an exam, our database has "ON DELETE CASCADE"
      // for the options. When we delete a question, PostgreSQL automatically
      // deletes all of its associated answer options.
      const { error } = await supabase
        .from('questions')
        .delete()
        .eq('question_id', questionId);

      if (error) throw error;

      res.json({ message: 'Question and its options have been deleted.' });

    } catch (err) {
      console.error(err.message);
      res.status(500).send('Server Error');
    }
  }
);

// @route   PUT /api/questions/:questionId
// @desc    Update a question's text and its options
// @access  Private (Admin/Examiner only)
router.put(
  '/:questionId',
  [auth, roleAuth(['admin', 'examiner'])],
  async (req, res) => {
    try {
      const { questionId } = req.params;
      const { question_text, options } = req.body;

      // Basic validation
      if (!question_text || !options || !Array.isArray(options) || options.length === 0) {
        return res.status(400).json({ message: 'Question text and options are required.' });
      }

      // Call our database function using the rpc() method
      const { data, error } = await supabase.rpc('update_question_and_options', {
        target_question_id: questionId,
        new_question_text: question_text,
        new_options: options
      });

      if (error) throw error;

      // The function returns a success message, which we can send back
      res.json({ message: data });

    } catch (err) {
      console.error(err.message);
      res.status(500).send('Server Error');
    }
  }
);

module.exports = router;