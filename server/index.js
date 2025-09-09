// server/index.js

require('dotenv').config();

const express = require('express');
const supabase = require('./config/db'); // Import our new supabase client

const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());

// --- Test Database Connection on Startup ---
async function testDbConnection() {
  try {
    // Use the Supabase client to perform a simple query
    const { data, error } = await supabase.from('users').select('*').limit(1);

    if (error) {
      // A "relation does not exist" error is OK, it means we connected
      // but the table isn't created yet. Any other error is a problem.
      if (error.code === '42P01') { 
        console.log('✅ Database connection successful! (Table "users" not found, which is expected for now.)');
      } else {
        throw new Error(error.message);
      }
    } else {
      console.log('✅ Database connection successful!');
    }
  } catch (err) {
    console.error('❌ Failed to connect to the database:', err.message);
    // Exit the process if we can't connect to the DB
    process.exit(1); 
  }
}
// ---

// Create a basic route
app.get('/', (req, res) => {
  res.send('Hello from the Test Engine Backend!');
});

// ---Define Routes---
app.use('/api/users', require('./routes/users')); // Import the users route 
app.use('/api/exams', require('./routes/exams')); // Import the exams route
app.use('/api/submissions', require('./routes/submissions')); // Import the submissions route
app.use('/api/students', require('./routes/students')); // Import the students route
app.use('/api/questions', require('./routes/questions')); // Import the questions route
app.use('/api/enrollments', require('./routes/enrollments')); // Import the enrollments route

// Start the server only after ensuring the DB connection is valid
testDbConnection().then(() => {
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
});