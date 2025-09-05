// client/src/pages/StartExamPage.jsx
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Container, Box, Typography, Paper, CircularProgress, Button } from '@mui/material';

const StartExamPage = () => {
  const { examId } = useParams();
  const { token } = useAuth();
  const navigate = useNavigate();
  const [exam, setExam] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchExam = async () => {
      setLoading(true);
      try {
        const config = { headers: { 'x-auth-token': token } };
        const res = await api.get(`/exams/${examId}`, config);
        setExam(res.data);
      } catch (err) {
        console.error('Failed to fetch exam details:', err);
      } finally {
        setLoading(false);
      }
    };
    if (token) fetchExam();
  }, [examId, token]);

  const handleBeginTest = () => {
    // We will build the test player page next
    console.log("Beginning test for exam ID:", examId);
    navigate(`/exam/${examId}/player`);
  };

  if (loading) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}><CircularProgress /></Box>;
  }

  if (!exam) {
    return <Typography>Exam not found.</Typography>;
  }

  return (
    <Container maxWidth="md" sx={{ mt: 4 }}>
      <Paper elevation={3} sx={{ p: 4, textAlign: 'center' }}>
        <Typography variant="h3" component="h1" gutterBottom>{exam.title}</Typography>
        <Typography variant="h6" color="text.secondary" sx={{ mb: 2 }}>Instructions</Typography>
        <Typography variant="body1" sx={{ mb: 3 }}>{exam.instructions || 'No specific instructions were provided.'}</Typography>
        <Typography variant="h6" sx={{ mb: 4 }}>Time Limit: <strong>{exam.time_limit_minutes} minutes</strong></Typography>
        <Button variant="contained" size="large" onClick={handleBeginTest}>
          Begin Test
        </Button>
      </Paper>
    </Container>
  );
};

export default StartExamPage;