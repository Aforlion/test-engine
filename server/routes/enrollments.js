// server/routes/enrollments.js
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth.js');
const roleAuth = require('../middleware/roleAuth.js');
const supabase = require('../config/db');

// @route   DELETE /api/enrollments/:enrollmentId
// @desc    Unenroll a student from an exam
// @access  Private (Admin/Examiner only)
router.delete(
  '/:enrollmentId',
  [auth, roleAuth(['admin', 'examiner'])],
  async (req, res) => {
    try {
      const { enrollmentId } = req.params;

      const { error } = await supabase
        .from('exam_enrollments')
        .delete()
        .eq('enrollment_id', enrollmentId);

      if (error) throw error;

      res.json({ message: 'Student successfully unenrolled.' });

    } catch (err) {
      console.error(err.message);
      res.status(500).send('Server Error');
    }
  }
);

module.exports = router;