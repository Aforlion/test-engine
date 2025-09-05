// client/src/pages/StudentExamsPage.jsx
import React, { useState, useEffect } from 'react';
import api from '../api/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Link as RouterLink } from 'react-router-dom';
import { Typography, Box, Paper, CircularProgress, Grid, Card, CardContent, CardActions, Button, List, ListItem, ListItemText, ListItemButton } from '@mui/material';

const StudentExamsPage = () => {
  const { token } = useAuth();
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchExams = async () => {
      setLoading(true);
      try {
        const config = { headers: { 'x-auth-token': token } };
        const res = await api.get('/exams', config);
        setExams(res.data);
      } catch (err) {
        console.error('Failed to fetch exams:', err);
      } finally {
        setLoading(false);
      }
    };
    if (token) fetchExams();
  }, [token]);

  if (loading) {
    return <Box sx={{ display: 'flex', justifyContent: 'center' }}><CircularProgress /></Box>;
  }

  return (
    <Box>
      <Typography variant="h4" component="h1" sx={{ mb: 2 }}>Available Exams</Typography>
      {exams.length === 0 ? (
        <Typography variant="body1" color="text.secondary">
          No exams available.
        </Typography>
      ) : (
        <Paper elevation={3}>
          <List>
            {exams.map((exam) => (
              <ListItem key={exam.exam_id} divider disablePadding>
                <ListItemButton component={RouterLink} to={`/exam/${exam.exam_id}/take`}>
                  <ListItemText 
                    primary={exam.title} 
                    secondary={`${exam.time_limit_minutes} minutes - ${exam.description || 'No description'}`}
                  />
                </ListItemButton>
              </ListItem>
            ))}
          </List>
        </Paper>
      
      )}
    </Box>
  );
};

export default StudentExamsPage;