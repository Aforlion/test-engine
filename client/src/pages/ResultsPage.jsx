// client/src/pages/ResultsPage.jsx
import React from 'react';
import { useLocation, Link as RouterLink } from 'react-router-dom';
import { Container, Paper, Typography, Box, Button } from '@mui/material';

const ResultsPage = () => {
  const location = useLocation();
  const { submission } = location.state || {}; // Get the submission data passed during navigation

  if (!submission) {
    return (
      <Container>
        <Typography>No submission data found. Please return to your dashboard.</Typography>
        <Button component={RouterLink} to="/student/exams">Back to Exams</Button>
      </Container>
    );
  }

  return (
    <Container maxWidth="sm" sx={{ mt: 4 }}>
      <Paper elevation={3} sx={{ p: 4, textAlign: 'center' }}>
        <Typography variant="h3" component="h1" gutterBottom>
          Exam Complete!
        </Typography>
        <Typography variant="h5" color="text.secondary" sx={{ mb: 2 }}>
          Your Score:
        </Typography>
        <Typography variant="h2" component="p" color="primary" sx={{ mb: 4 }}>
          {submission.score}%
        </Typography>
        <Button variant="contained" component={RouterLink} to="/student/exams">
          Back to Exams List
        </Button>
      </Paper>
    </Container>
  );
};

export default ResultsPage;