// server/config/db.js
const { createClient } = require('@supabase/supabase-js');
const fetch = require('node-fetch'); // Assuming you still need this for your Node.js version

// Load the variables from the .env file
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

// Create and export the Supabase client
const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: false
  },
  global: { 
    fetch: fetch 
  }
});

module.exports = supabase;