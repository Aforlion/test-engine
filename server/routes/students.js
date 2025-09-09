// server/routes/students.js
const multer = require('multer');
const csv = require('csv-parser');
const { Readable } = require('stream');

// Set up multer for in-memory file storage
const upload = multer({ storage: multer.memoryStorage() });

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

// @route   POST /api/students/bulk-import
// @desc    Bulk register students from a CSV file
// @access  Private (Admins and Examiners only)
router.post(
  '/bulk-import',
  [auth, roleAuth(['admin', 'examiner']), upload.single('studentsFile')],
  async (req, res) => {
    // upload.single('studentsFile') is the middleware from multer.
    // It processes a single file upload from a form field named 'studentsFile'.
    // The file is available at req.file.

    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded.' });
    }

    const results = [];
    const readableStream = Readable.from(req.file.buffer.toString('utf-8'));

    readableStream
      .pipe(csv({ headers: ['username', 'password'], skipLines: 0 })) // Assumes columns are username,password
      .on('data', (data) => results.push(data))
      .on('end', async () => {
        try {
          if (results.length === 0) {
            return res.status(400).json({ message: 'CSV file is empty or invalid.' });
          }

          // Hash all passwords
          const salt = await bcrypt.genSalt(10);
          const usersToInsert = await Promise.all(
            results.map(async (user) => ({
              username: user.username,
              password_hash: await bcrypt.hash(user.password, salt),
              role: 'student',
            }))
          );

          // Perform a bulk insert
          const { data, error } = await supabase
            .from('users')
            .insert(usersToInsert)
            .select();

          if (error) {
              // Handle potential duplicate usernames in the batch
              if (error.code === '23505') {
                  return res.status(409).json({ message: 'One or more usernames in the file already exist.' });
              }
              throw error;
          }

          res.status(201).json({ message: `Successfully imported ${data.length} students.` });

        } catch (err) {
          console.error(err.message);
          res.status(500).send('Server Error');
        }
      });
  }
);

// @route   DELETE /api/students/:studentId
// @desc    Delete a student account
// @access  Private (Admins and Examiners only)
router.delete(
  '/:studentId',
  [auth, roleAuth(['admin', 'examiner'])],
  async (req, res) => {
    try {
      const { studentId } = req.params;

      // Our database will handle cascading the delete to the user's submissions.
      const { error } = await supabase
        .from('users')
        .delete()
        .eq('user_id', studentId);

      if (error) throw error;

      res.json({ message: 'Student account and all associated submissions have been deleted.' });

    } catch (err) {
      console.error(err.message);
      res.status(500).send('Server Error');
    }
  }
);

// @route   PUT /api/students/:studentId
// @desc    Update a student's details (username/password)
// @access  Private (Admins and Examiners only)
router.put(
  '/:studentId',
  [auth, roleAuth(['admin', 'examiner'])],
  async (req, res) => {
    const { studentId } = req.params;
    const { username, password } = req.body;

    // We'll build an object with only the fields we want to update
    const updateFields = {};

    try {
      if (username) {
        // If a new username is provided, check if it's already taken by ANOTHER user
        const { data: existingUser } = await supabase
          .from('users')
          .select('user_id')
          .eq('username', username)
          .not('user_id', 'eq', studentId) // Important: Exclude the current user from the check
          .maybeSingle();

        if (existingUser) {
          return res.status(409).json({ message: 'Username is already taken by another user.' });
        }
        updateFields.username = username;
      }

      if (password) {
        // If a new password is provided, hash it
        const salt = await bcrypt.genSalt(10);
        updateFields.password_hash = await bcrypt.hash(password, salt);
      }

      // Check if there's anything to update
      if (Object.keys(updateFields).length === 0) {
        return res.status(400).json({ message: 'No update fields provided.' });
      }

      // Perform the update
      const { data: updatedUser, error } = await supabase
        .from('users')
        .update(updateFields)
        .eq('user_id', studentId)
        .select('user_id, username, role, created_at')
        .single();

      if (error) throw error;

      res.json(updatedUser);

    } catch (err) {
      console.error(err.message);
      res.status(500).send('Server Error');
    }
  }
);

module.exports = router;