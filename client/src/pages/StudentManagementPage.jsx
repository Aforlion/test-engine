// client/src/pages/StudentManagementPage.jsx
import React, { useState, useEffect, useCallback } from 'react';
import api from '../api/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import toast from 'react-hot-toast';
import { 
  Typography, Box, Paper, CircularProgress, Button,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Dialog, DialogActions, DialogContent, DialogTitle, TextField, Alert, 
  Input, DialogContentText, IconButton
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';

const StudentManagementPage = () => {
  const { token } = useAuth();
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // --- State for the Modal ---
  const [open, setOpen] = useState(false);
  const [newStudentData, setNewStudentData] = useState({ username: '', password: '' });
  
  // State for modals
  const [registerOpen, setRegisterOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [studentToEdit, setStudentToEdit] = useState({ id: null, username: '', password: '' });
  
  // --- New State for Delete Confirmation ---
    const [studentToDelete, setStudentToDelete] = useState(null);

  // State for bulk import modal
  const [bulkOpen, setBulkOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [bulkLoading, setBulkLoading] = useState(false); // for bulk import submission
  const [bulkError, setBulkError] = useState(''); // for bulk import errors. Na me add these 2 states.
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Use useCallback to memorize the fetch function
  const fetchStudents = useCallback(async () => {
    setLoading(true);
    try {
      const config = { headers: { 'x-auth-token': token } };
      const res = await api.get('/students', config);
      setStudents(res.data);
    } catch (err) {
      console.error('Failed to fetch students:', err);
      toast.error('Failed to fetch students.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) fetchStudents();
  }, [token, fetchStudents]);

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
      const res = await api.post('/students', newStudentData, config);
      toast.success('Student registered successfully!');
      handleClose();
      fetchStudents(); // Re-fetch the list to include the new student
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Registration failed.';
      setFormError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- Handlers for Edit Flow ---
  const handleEditOpen = (student) => {
    setStudentToEdit({ id: student.user_id, username: student.username, password: '' });
    setEditOpen(true);
  };
  const handleEditClose = () => {
    setEditOpen(false);
    setFormError('');
    setStudentToEdit({ id: null, username: '', password: '' });
  };
  const handleEditFormChange = (e) => {
    setStudentToEdit({ ...studentToEdit, [e.target.name]: e.target.value });
  };
  const handleUpdateStudent = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFormError('');
    try {
      const body = {
        username: studentToEdit.username,
      };
      // Only include the password in the request if the user entered one
      if (studentToEdit.password) {
        body.password = studentToEdit.password;
      }
      
      const config = { headers: { 'x-auth-token': token } };
      const res = await api.put(`/students/${studentToEdit.id}`, body, config);
      
      // Update the student in the list
      setStudents(students.map(s => s.user_id === studentToEdit.id ? res.data : s));
      toast.success('Student updated successfully!');
      handleEditClose();
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Update failed.';
      setFormError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };


  // --- Handlers for Bulk Import Modal ---
  const handleBulkOpen = () => setBulkOpen(true);
  const handleBulkClose = () => {
    setBulkOpen(false);
    setSelectedFile(null);
    setFormError('');
  };
  const handleFileChange = (e) => {
    setSelectedFile(e.target.files[0]);
  };
  
  const handleBulkImport = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      toast.error('Please select a file to upload.');
      return;
    }
    setIsSubmitting(true);
    setFormError('');

    // Use FormData for file uploads
    const formData = new FormData();
    formData.append('studentsFile', selectedFile);

    try {
      const config = { headers: { 'x-auth-token': token, 'Content-Type': 'multipart/form-data' } };
      const res = await api.post('/students/bulk-import', formData, config);
      toast.success(res.data.message);
      handleBulkClose();
      fetchStudents(); // Re-fetch student list
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Bulk import failed.';
      setFormError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- Handlers for Delete Flow ---
  const handleDeleteOpen = (student) => {
    setStudentToDelete(student);
    setDeleteOpen(true);
  };
  const handleDeleteClose = () => {
    setStudentToDelete(null);
    setDeleteOpen(false);
  };
  const handleDeleteConfirm = async () => {
    if (!studentToDelete) return;
    try {
      const config = { headers: { 'x-auth-token': token } };
      await api.delete(`/students/${studentToDelete.user_id}`, config);
      toast.success(`Student "${studentToDelete.username}" deleted successfully!`);
      // Instantly update the UI by filtering out the deleted student
      setStudents(students.filter(s => s.user_id !== studentToDelete.user_id));
      handleDeleteClose();
    } catch (err) {
      console.error("Failed to delete student:", err);
      toast.error("Failed to delete student.");
    }
  };

  if (loading) {
    return <Box sx={{ display: 'flex', justifyContent: 'center' }}><CircularProgress /></Box>;
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h4" component="h1">Student Management</Typography>
        <Box>
          <Button variant="outlined" onClick={handleBulkOpen} sx={{ mr: 1 }}>
            Bulk Import Students
          </Button>
          <Button variant="contained" onClick={handleClickOpen}>
            Register New Student
          </Button>
        </Box>
      </Box>

      {/* --- The Modal Dialog for Registering a Student --- */}
      <Dialog open={open} onClose={handleClose}>
        <DialogTitle>Register a New Student</DialogTitle>
        <Box component="form" onSubmit={handleRegisterStudent}>
          <DialogContent>
            {formError && <Alert severity="error" sx={{ mb: 2 }}>{formError}</Alert>}
            <TextField autoFocus margin="dense" name="username" label="Username" type="text" fullWidth variant="standard" required onChange={handleFormChange} />
            <TextField margin="dense" name="password" label="Initial Password" type="password" fullWidth variant="standard" required onChange={handleFormChange} />
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClose} disabled={isSubmitting}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <CircularProgress size={24} /> : 'Register'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      {/* --- Bulk Import Modal --- */}
      <Dialog open={bulkOpen} onClose={handleBulkClose}>
        <DialogTitle>Bulk Import Students from CSV</DialogTitle>
        <Box component="form" onSubmit={handleBulkImport}>
          <DialogContent>
            {formError && <Alert severity="error" sx={{ mb: 2 }}>{formError}</Alert>}
            <Typography variant="body2" sx={{ mb: 2 }}>
              Upload a CSV file with two columns: <strong>username</strong> and <strong>password</strong>. Do not include a header row.
            </Typography>
            <Input type="file" onChange={handleFileChange} fullWidth accept=".csv" />
          </DialogContent>
          <DialogActions>
            <Button onClick={handleBulkClose} disabled={isSubmitting}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <CircularProgress size={24} /> : 'Upload and Import'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      {/* --- Edit Student Modal --- */}
      <Dialog open={editOpen} onClose={handleEditClose}>
        <DialogTitle>Edit Student</DialogTitle>
        <Box component="form" onSubmit={handleUpdateStudent}>
          <DialogContent>
            {formError && <Alert severity="error" sx={{ mb: 2 }}>{formError}</Alert>}
            <TextField autoFocus margin="dense" name="username" label="Username" type="text" fullWidth variant="standard" required value={studentToEdit.username} onChange={handleEditFormChange} />
            <TextField margin="dense" name="password" label="New Password (optional)" placeholder="Leave blank to keep unchanged" type="password" fullWidth variant="standard" value={studentToEdit.password} onChange={handleEditFormChange} />
          </DialogContent>
          <DialogActions>
            <Button onClick={handleEditClose} disabled={isSubmitting}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <CircularProgress size={24} /> : 'Update Student'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
      
      {/* --- Delete Student Confirmation Dialog --- */}
      <Dialog open={deleteOpen} onClose={handleDeleteClose}>
        <DialogTitle>Delete Student?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete the student <strong>{studentToDelete?.username}</strong>? 
            This will also delete all of their exam submissions and cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleDeleteClose}>Cancel</Button>
          <Button onClick={handleDeleteConfirm} color="error">
            Delete
          </Button>
        </DialogActions>
      </Dialog>
      
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>ID</TableCell>
              <TableCell>Username</TableCell>
              <TableCell>Date Registered</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {students.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} align="center">No students found.</TableCell>
              </TableRow>
            ) : (
              students.map((student) => (
                <TableRow key={student.user_id}>
                  <TableCell>{student.user_id}</TableCell>
                  <TableCell>{student.username}</TableCell>
                  <TableCell>{new Date(student.created_at).toLocaleDateString()}</TableCell>
                  <TableCell align="right">
                    <IconButton onClick={() => handleEditOpen(student)} size="small" sx={{ mr: 1 }}>
                      <EditIcon />
                    </IconButton>
                    <IconButton onClick={() => handleDeleteOpen(student)} size="small">
                      <DeleteIcon color="error" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export default StudentManagementPage;
// client/src/pages/StudentManagementPage.jsx