// client/src/pages/ResultsPage.jsx
import React, { useState, useEffect } from 'react';
import { useParams, Link as RouterLink } from 'react-router-dom';
import api from '../api/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Container, Paper, Typography, Box, Button, CircularProgress, Card, CardContent, List, ListItem, ListItemIcon, ListItemText } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle'; // Correct answer
import CancelIcon from '@mui/icons-material/Cancel'; // User's wrong answer
import RadioButtonCheckedIcon from '@mui/icons-material/RadioButtonChecked'; // User's correct answer

const ResultsPage = () => {
  const { submissionId } = useParams();
  const { token } = useAuth();
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchResults = async () => {
      setLoading(true);
      try {
        const config = { headers: { 'x-auth-token': token } };
        const res = await api.get(`/submissions/${submissionId}`, config);
        setResults(res.data);
      } catch (err) {
        console.error("Failed to fetch results:", err);
      } finally {
        setLoading(false);
      }
    };
    if (token) fetchResults();
  }, [submissionId, token]);

  if (loading) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}><CircularProgress /></Box>;
  }

  if (!results) {
    return <Typography>Could not load results.</Typography>;
  }

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
      <Paper elevation={3} sx={{ p: 4, textAlign: 'center' }}>
        <Typography variant="h3" component="h1" gutterBottom>Exam Complete: {results.exam_title}</Typography>
        <Typography variant="h5" color="text.secondary" sx={{ mb: 2 }}>Your Final Score:</Typography>
        <Typography variant="h2" component="p" color={results.score >= 50 ? 'primary' : 'error'} sx={{ mb: 4 }}>
          {results.score}%
        </Typography>
        <Button variant="contained" component={RouterLink} to="/student/exams">Back to Exams List</Button>
      </Paper>

      <Box sx={{ mt: 4 }}>
        <Typography variant="h4" gutterBottom>Review Your Answers</Typography>
        {results.questions.map((q, index) => (
          <Card key={q.question_id} variant="outlined" sx={{ mb: 2 }}>
            <CardContent>
              <Typography variant="h6">{index + 1}. {q.question_text}</Typography>
              <List dense>
                {q.options.map(opt => {
                  const isCorrectAnswer = opt.is_correct;
                  const isUserSelection = q.user_selected_option_id === opt.option_id;
                  let icon = <Box sx={{ width: 24 }} />; // Placeholder for spacing

                  if (isCorrectAnswer && isUserSelection) {
                    icon = <RadioButtonCheckedIcon color="success" />;
                  } else if (isCorrectAnswer) {
                    icon = <CheckCircleIcon color="disabled" />;
                  } else if (isUserSelection) {
                    icon = <CancelIcon color="error" />;
                  }

                  return (
                    <ListItem key={opt.option_id} sx={{ color: isCorrectAnswer ? 'green' : (isUserSelection ? 'red' : 'inherit') }}>
                      <ListItemIcon>{icon}</ListItemIcon>
                      <ListItemText primary={opt.option_text} />
                    </ListItem>
                  );
                })}
              </List>
            </CardContent>
          </Card>
        ))}
      </Box>
    </Container>
  );
};

export default ResultsPage;
