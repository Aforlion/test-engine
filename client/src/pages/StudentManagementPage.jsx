// client/src/pages/StudentManagementPage.jsx
import React, { useState, useEffect } from 'react';
import {Link as RouterLink} from 'react-router-dom';
import api from '../api/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { 
  Typography, Box, Paper, CircularProgress, Button,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, 
  Dialog, DialogActions, DialogContent, DialogTitle, TextField, Alert,
  List, ListItem, ListItemButton, ListItemText, 
} from '@mui/material';

const StudentManagementPage = () => {
  const { token } = useAuth();
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  // --- State for the Modal ---
  const [open, setOpen] = useState(false);
  const [newStudentData, setNewStudentData] = useState({ username: '', password: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    const fetchStudents = async () => {
      setLoading(true);
      try {
        const config = { headers: { 'x-auth-token': token } };
        const res = await api.get('/students', config);
        setStudents(res.data);
      } catch (err) {
        console.error('Failed to fetch students:', err);
      } finally {
        setLoading(false);
      }
    };
    if (token) fetchStudents();
  }, [token]);

   // --- Handlers for the Modal ---
  const handleClickOpen = () => setOpen(true);
  const handleClose = () => {
    setOpen(false);
    setFormError('');
    setNewStudentData({ username: '', password: '' });
  };
  const handleFormChange = (e) => {
    setNewStudentData({ ...newStudentData, [e.target.name]: e.target.value });
  };

  const handleRegisterStudent = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFormError('');
    try {
      const config = { headers: { 'x-auth-token': token } };
      const body = newStudentData;
      const res = await api.post('/students', body, config);

      // Add new student to the top of the list and reset form
      setStudents([res.data, ...students]);
      toast.success('Student registered successfully!');
      handleClose();
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Registration failed.';
      setFormError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return <Box sx={{ display: 'flex', justifyContent: 'center' }}><CircularProgress /></Box>;
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h4" component="h1">Student Management</Typography>
        {/* --- The New "Register Student" Button --- */}
        <Button variant="contained" onClick={handleClickOpen}>
          Register New Student
        </Button>
      </Box>

      {/* --- The Modal Dialog for Registering a Student --- */}
      <Dialog open={open} onClose={handleClose}>
        <DialogTitle>Register a New Student</DialogTitle>
        <Box component="form" onSubmit={handleRegisterStudent}>
          <DialogContent>
            {formError && <Alert severity="error" sx={{ mb: 2 }}>{formError}</Alert>}
            <TextField autoFocus margin="dense" name="username" label="Username" type="text" fullWidth variant="standard" required onChange={handleFormChange} />
            <TextField margin="dense" name="password" label="Password" type="password" fullWidth variant="standard" required onChange={handleFormChange} />
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClose} disabled={isSubmitting}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <CircularProgress size={24} /> : 'Register'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
      <Typography variant="h4" component="h1" sx={{ mb: 2 }}>
        Student Management
      </Typography>
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>ID</TableCell>
              <TableCell>Username</TableCell>
              <TableCell>Date Registered</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {students.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} align="center">No students found.</TableCell>
              </TableRow>
            ) : (
              students.map((student) => (
                <TableRow key={student.user_id}>
                  <TableCell>{student.user_id}</TableCell>
                  <TableCell>{student.username}</TableCell>
                  <TableCell>{new Date(student.created_at).toLocaleDateString()}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <Paper elevation={3}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress /></Box>
        ) : exams.length === 0 ? (
          <Typography sx={{ p: 2 }}>No exams found. Create one!</Typography>
        ) : (
          <List>
            {exams.map((exam) => (
              // --- This is the updated structure ---
              <ListItem key={exam.exam_id} divider disablePadding>
                <ListItemButton component={RouterLink} to={`/exam/${exam.exam_id}`}>
                  <ListItemText 
                    primary={exam.title} 
                    secondary={exam.description || 'No description'} 
                  />
                </ListItemButton>
              </ListItem>
            ))}
          </List>
        )}
      </Paper>
    </Box>
  );
};

export default StudentManagementPage;