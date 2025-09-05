import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { Link as RouterLink } from 'react-router-dom';
import api from '../api/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import {
  Typography, Button, Box, Paper, List, ListItem, ListItemText, CircularProgress,
  Dialog, DialogActions, DialogContent, DialogTitle, TextField, Alert
} from '@mui/material';

const ExamManagementPage = () => {
  // We only need the token here now, not logout
  const { token } = useAuth();
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [newExamData, setNewExamData] = useState({
    title: '',
    description: '',
    time_limit_minutes: 60,
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const handleClickOpen = () => setOpen(true);
  const handleClose = () => setOpen(false);

  const handleFormChange = (e) => {
    setNewExamData({ ...newExamData, [e.target.name]: e.target.value });
  };

  const handleCreateExam = async (e) => {
    e.preventDefault();
    setIsSubmitting(true); // Start submission loading state
    setFormError(''); // Clear previous errors

    try {
      const config = { headers: { 'x-auth-token': token } };
      const body = newExamData;
      const res = await api.post('/exams', body, config);

      setExams([res.data, ...exams]);
      toast.success('Exam created successfully!'); // Success toast
      handleClose(); // Close the modal
      setNewExamData({ title: '', description: '', time_limit_minutes: 60 }); // Reset form
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Failed to create exam.';
      setFormError(errorMessage); // Set inline error
      toast.error(errorMessage); // Error toast
    } finally {
      setIsSubmitting(false); // Stop submission loading state
    }
  };
  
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

  return (
    // The main outer Box is no longer needed as Layout.jsx provides it
    <>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h4" component="h1">
          Admin Dashboard
        </Typography>
        {/* The Logout Button has been removed from here */}
      </Box>

      <Button variant="contained" sx={{ mb: 2 }} onClick={handleClickOpen}>
        + Create New Exam
      </Button>

      <Dialog open={open} onClose={handleClose}>
        <DialogTitle>Create a New Exam</DialogTitle>
        <Box component="form" onSubmit={handleCreateExam}>
          <DialogContent>
            {/* Display inline error if it exists */}
            {formError && <Alert severity="error" sx={{ mb: 2 }}>{formError}</Alert>}

            <TextField autoFocus margin="dense" name="title" label="Exam Title" type="text" fullWidth variant="standard" required onChange={handleFormChange} />
            <TextField margin="dense" name="description" label="Description" type="text" fullWidth multiline rows={4} variant="standard" onChange={handleFormChange} />
            <TextField margin="dense" name="time_limit_minutes" label="Time Limit (minutes)" type="number" fullWidth variant="standard" required onChange={handleFormChange} defaultValue={60} />
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClose} disabled={isSubmitting}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <CircularProgress size={24} /> : 'Create'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      <Paper elevation={3}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress /></Box>
        ) : exams.length === 0 ? (
          <Typography sx={{ p: 2 }}>No exams found. Create one!</Typography>
        ) : (
          <List>
            {exams.map((exam) => (
              <ListItem 
                  key={exam.exam_id} 
                  divider
                  button
                  component={RouterLink}
                  to={`/exam/${exam.exam_id}`}
              >
                <ListItemText primary={exam.title} secondary={exam.description || 'No description'} />
              </ListItem>
            ))}
          </List>
        )}
      </Paper>
    </>
  );
};

export default ExamManagementPage;