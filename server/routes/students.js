// server/routes/students.js

const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth'); // For checking if logged in
const roleAuth = require('../middleware/roleAuth'); // For checking role
const supabase = require('../config/db');

// @route   GET /api/students
// @desc    Get a list of all student users
// @access  Private (Admins and Examiners only)
router.get(
  '/',
  [auth, roleAuth(['admin', 'examiner'])], // Chain of middleware
  async (req, res) => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('user_id, username, role, created_at') // Exclude password_hash
        .eq('role', 'student'); // Only fetch users with the 'student' role

      if (error) throw error;

      res.json(data);
    } catch (err) {
      console.error(err.message);
      res.status(500).send('Server Error');
    }
  }
);

// Add this code after the GET '/' route
const bcrypt = require('bcryptjs'); // Don't forget to require bcryptjs

// @route   POST /api/students
// @desc    Register a new student by an admin/examiner
// @access  Private (Admins and Examiners only)
router.post(
  '/',
  [auth, roleAuth(['admin', 'examiner'])],
  async (req, res) => {
    const { username, password } = req.body;

    // Basic validation
    if (!username || !password) {
      return res.status(400).json({ message: 'Please provide a username and password.' });
    }

    try {
      // Check if user already exists
      let { data: existingUser, error: existingUserError } = await supabase
        .from('users')
        .select('username')
        .eq('username', username)
        .single();

      if (existingUser) {
        return res.status(409).json({ message: 'Username already exists.' });
      }

      // Hash the password
      const salt = await bcrypt.genSalt(10);
      const password_hash = await bcrypt.hash(password, salt);

      // Insert the new user with the 'student' role
      const { data: newUser, error: insertError } = await supabase
        .from('users')
        .insert({
          username: username,
          password_hash: password_hash,
          role: 'student', // Explicitly set the role
        })
        .select('user_id, username, role, created_at')
        .single();

      if (insertError) throw insertError;

      res.status(201).json(newUser);

    } catch (err) {
      // This handles errors that aren't the 'user already exists' case
      if (err.code !== 'PGRST116') { // PGRST116 is "No rows found", which is expected
         console.error(err.message);
         return res.status(500).send('Server Error');
      }
       // This part is for the logic flow to continue if user doesn't exist
       // The actual insert happens after this block. So we will re-structure a bit
    }

  }
);

// Let's rewrite the try-catch for clarity. Please use this version:
router.post(
  '/',
  [auth, roleAuth(['admin', 'examiner'])],
  async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ message: 'Please provide a username and password.' });
    }

    try {
      // Check if user exists
      const { data: existingUser } = await supabase.from('users').select('username').eq('username', username).maybeSingle();
      if (existingUser) {
        return res.status(409).json({ message: 'Username already exists.' });
      }

      // Hash password
      const salt = await bcrypt.genSalt(10);
      const password_hash = await bcrypt.hash(password, salt);

      // Create new user
      const { data: newUser, error: insertError } = await supabase
        .from('users')
        .insert({ username, password_hash, role: 'student' })
        .select('user_id, username, role, created_at')
        .single();

      if (insertError) throw insertError;

      res.status(201).json(newUser);

    } catch (err) {
      console.error(err.message);
      res.status(500).send('Server Error');
    }
  }
);

module.exports = router;