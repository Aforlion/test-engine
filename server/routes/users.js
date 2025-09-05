// server/routes/users.js

const express = require('express');
const bcrypt = require('bcryptjs');
const supabase = require('../config/db'); // note the .. to go up one directory
const jwt = require('jsonwebtoken');
const auth = require('../middleware/auth'); // Import the auth middleware
// This is the router for user-related routes
// It handles user registration and login functionality

const router = express.Router();

// @route   POST /api/users/register
// @desc    Register a new user
// @access  Public
router.post('/register', async (req, res) => {
  try {
    // 1. Destructure username and password from the request body
    const { username, password } = req.body;

    // 2. Basic validation
    if (!username || !password) {
      return res.status(400).json({ message: 'Please provide a username and password.' });
    }

    // 3. Hash the password
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    // 4. Insert the new user into the database
    const { data, error } = await supabase
      .from('users')
      .insert([
        { username: username, password_hash: password_hash }
      ])
      .select();

    // 5. Handle potential database errors
    if (error) {
      // Check for a unique constraint violation (duplicate username)
      if (error.code === '23505') {
        return res.status(409).json({ message: 'Username already exists.' });
      }
      // For other errors
      throw error;
    }

    // 6. Send a success response
    res.status(201).json({ 
      message: 'User registered successfully!',
      user: data[0] // The user data returned from Supabase
    });

  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST /api/users/login
// @desc    Authenticate user & get token
// @access  Public
router.post('/login', async (req, res) => {
  try {
    // 1. Destructure username and password from the request body
    const { username, password } = req.body;

    // 2. Basic validation
    if (!username || !password) {
      return res.status(400).json({ message: 'Please provide a username and password.' });
    }

    // 3. Find the user in the database
    const { data: user, error: fetchError } = await supabase
      .from('users')
      .select('*')
      .eq('username', username) // Find the user by their username
      .single(); // We expect only one user

    // Handle any errors during fetch
    if (fetchError && fetchError.code !== 'PGRST116') {
        // PGRST116 is the code for "No rows found", which is not a server error.
        throw fetchError;
    }

    // 4. If user doesn't exist, send an error
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    // 5. Compare the submitted password with the stored hash
    const isMatch = await bcrypt.compare(password, user.password_hash);

    // 6. If passwords don't match, send an error
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    // 7. If credentials are correct, create a JWT
    const payload = {
      user: {
        id: user.user_id,
        role: user.role
      }
    };

    // This secret should be in an environment variable in a real app!
    const jwtSecret = process.env.JWT_SECRET;

    jwt.sign(
      payload,
      jwtSecret,
      { expiresIn: '5h' }, // Token expires in 5 hours
      (err, token) => {
        if (err) throw err;
        res.json({ token }); // Send the token back to the client
      }
    );

  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET /api/users/me
// @desc    Get current user's data
// @access  Private (because we use the 'auth' middleware)
router.get('/me', auth, async (req, res) => {
  try {
    // The 'auth' middleware has already run, verified the token,
    // and attached the user payload to req.user. We can now use req.user.id
    const { data: user, error } = await supabase
      .from('users')
      .select('user_id, username, role, created_at') // select all columns except password_hash
      .eq('user_id', req.user.id)
      .single();

    if (error) {
        throw error;
    }

    if (!user) {
        return res.status(404).json({ message: 'User not found.' });
    }

    res.json(user);

  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;