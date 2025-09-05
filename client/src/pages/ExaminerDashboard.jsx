// client/src/pages/ExaminerDashboard.jsx
import React from 'react';
import { Typography, Box, Button } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import ExamManagementPage from './ExamManagementPage.jsx'; // 1. Import the exam list

const ExaminerDashboard = () => {
  return (
    
    <Box>
      <Typography variant="h4" component="h1">
        Examiner Dashboard
      </Typography>
      <Typography sx={{ mb: 2 }}>
        Welcome! From here you can manage students and exams.
      </Typography>

      {/* The button to the student management page */}
      <Button component={RouterLink} to="/examiner/students" variant="contained" sx={{ mb: 4 }}>
        Manage Students
      </Button>

      {/* 2. Render the entire exam management component here */}
      <ExamManagementPage />

    </Box>
  );
};

export default ExaminerDashboard;