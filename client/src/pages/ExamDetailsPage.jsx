// client/src/pages/ExamDetailsPage.jsx

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, Link as RouterLink, useNavigate } from 'react-router-dom';
import api from '../api/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import toast from 'react-hot-toast';
import { 
  Container, Box, Typography, Paper, CircularProgress, Button, Card, CardContent, List, ListItem, ListItemIcon, 
  ListItemText, TextField, RadioGroup, FormControlLabel, Radio, IconButton, Dialog, DialogTitle, DialogContent,
  DialogActions, Alert, Input, DialogContentText, Grid, Divider
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline';

const ExamDetailsPage = () => {
  const { examId } = useParams();
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const [exam, setExam] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);

  // --- Determine the correct dashboard path ---
  const dashboardPath = user?.role === 'admin' ? '/admin/dashboard' : '/examiner/dashboard';

  // State for single question form
  const [newQuestion, setNewQuestion] = useState({ question_text: '', options: [{ option_text: '', is_correct: false }, { option_text: '', is_correct: false }] });
  
  // --- New state for enrollments ---
  const [allStudents, setAllStudents] = useState([]);
  const [enrolledStudents, setEnrolledStudents] = useState([]);
  
  // --- New State for Bulk Import Modal ---
  const [bulkOpen, setBulkOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // --- New State for Delete Confirmation ---
  const [deleteExamOpen, setDeleteExamOpen] = useState(false);
  const [addQuestionOpen, setAddQuestionOpen] = useState(false);
  const [deleteQuestionOpen, setDeleteQuestionOpen] = useState(false); // New state for question delete confirmation
  const [questionToDelete, setQuestionToDelete] = useState(null); // State to hold the question ID to delete
  const [editExamOpen, setEditExamOpen] = useState(false); // New state for edit exam modal
  const [editExamData, setEditExamData] = useState({ title: '', description: '', time_limit_minutes: '' }); // New state for edit form
  
  const initialQuestionState = { question_text: '', options: [{ option_text: '', is_correct: false }, { option_text: '', is_correct: false }] };
    // --- New State for Editing a Question ---
  const [editQuestionOpen, setEditQuestionOpen] = useState(false);
  const [questionToEdit, setQuestionToEdit] = useState(null);

  const [deleteOpen, setDeleteOpen] = useState(false); // State for delete confirmation dialog

  const fetchData = useCallback(async () => {
    // Wrapped data fetching in useCallback
    setLoading(true);
    try {
      const config = { headers: { 'x-auth-token': token } };
      const [examRes, questionsRes, allStudentsRes, enrolledRes] = await Promise.all([
        api.get(`/exams/${examId}`, config),
        api.get(`/exams/${examId}/questions`, config),
        api.get('/students', config), // New API call to get all students
        api.get(`/exams/${examId}/enrollments`, config) // New API call to get enrolled students
      ]);
      setExam(examRes.data);
      setQuestions(questionsRes.data);
      setAllStudents(allStudentsRes.data);
      setEnrolledStudents(enrolledRes.data);  
    } catch (err) {
      console.error('Failed to fetch data:', err);
      toast.error('Failed to load exam data.');
    } finally {
      setLoading(false);
    }
  }, [examId, token]);

  useEffect(() => {
    if (token) fetchData();
  }, [token, fetchData]);

  // --- Compute the list of available (unenrolled) students ---
  const availableStudents = useMemo(() => {
    const enrolledIds = new Set(enrolledStudents.map(s => s.user_id));
    return allStudents.filter(s => !enrolledIds.has(s.user_id));
  }, [allStudents, enrolledStudents]);

  // --- Handlers for Enrollment ---
  const handleEnroll = async (studentId) => {
    try {
      const config = { headers: { 'x-auth-token': token } };
      await api.post(`/exams/${examId}/enroll`, { studentId }, config);
      toast.success('Student enrolled successfully!');
      fetchData(); // Re-fetch all data to update lists
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to enroll student.');
    }
  };

  // --- Handlers for Edit Exam Flow ---
  const handleEditExamOpen = () => {
    // Pre-fill the form with the current exam data
    setEditExamData({
      title: exam.title,
      description: exam.description || '',
      time_limit_minutes: exam.time_limit_minutes,
    });
    setEditExamOpen(true);
  };
  const handleEditExamClose = () => setEditExamOpen(false);
  const handleEditExamFormChange = (e) => {
    setEditExamData({ ...editExamData, [e.target.name]: e.target.value });
  };
  const handleUpdateExam = async (e) => {
    e.preventDefault();
    try {
      const config = { headers: { 'x-auth-token': token } };
      const res = await api.put(`/exams/${examId}`, editExamData, config);
      setExam(res.data); // Update the exam details on the page instantly
      toast.success('Exam details updated successfully!');
      handleEditExamClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update exam.');
    }
  };
   // --- Handlers for Edit Question Flow ---
  const handleEditQuestionOpen = (question) => {
    setQuestionToEdit(question);
    setEditQuestionOpen(true);
  };
  const handleEditQuestionClose = () => {
    setQuestionToEdit(null);
    setEditQuestionOpen(false);
  };
  const handleEditQuestionTextChange = (e) => {
    setQuestionToEdit({ ...questionToEdit, question_text: e.target.value });
  };
  const handleEditOptionTextChange = (index, value) => {
    const updatedOptions = questionToEdit.options.map((opt, i) => i === index ? { ...opt, option_text: value } : opt);
    setQuestionToEdit({ ...questionToEdit, options: updatedOptions });
  };
  const handleEditCorrectOptionChange = (index) => {
    const updatedOptions = questionToEdit.options.map((opt, i) => ({ ...opt, is_correct: i === index }));
    setQuestionToEdit({ ...questionToEdit, options: updatedOptions });
  };
  const handleUpdateQuestion = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const { question_id, question_text, options } = questionToEdit;
      const config = { headers: { 'x-auth-token': token } };
      await api.put(`/questions/${question_id}`, { question_text, options }, config);
      toast.success('Question updated successfully!');
      handleEditQuestionClose();
      fetchData(); // Re-fetch data to show the update
    } catch (err) {
      toast.error('Failed to update question.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- Handlers for Unenrolling a Student ---
  // This function will be called when the "Unenroll" button is clicked
  const handleUnenroll = async (enrollmentId) => {
    try {
      const config = { headers: { 'x-auth-token': token } };
      await api.delete(`/enrollments/${enrollmentId}`, config);
      toast.success('Student unenrolled successfully!');
      fetchData(); // Re-fetch all data to update lists
    } catch (err) {
      toast.error('Failed to unenroll student.');
    }
  };
  // --- Handlers for Deleting a Question ---
  const handleDeleteQuestionOpen = (questionId) => {
    setQuestionToDelete(questionId);
    setDeleteQuestionOpen(true);
  };
  const handleDeleteQuestionClose = () => {
    setQuestionToDelete(null);
    setDeleteQuestionOpen(false);
  };
  const handleDeleteQuestionConfirm = async () => {
    if (!questionToDelete) return;
    try {
      const config = { headers: { 'x-auth-token': token } };
      await api.delete(`/questions/${questionToDelete}`, config);
      toast.success('Question deleted successfully!');
      // Update UI instantly by filtering out the deleted question
      setQuestions(questions.filter(q => q.question_id !== questionToDelete));
      handleDeleteQuestionClose();
    } catch (err) {
      console.error("Failed to delete question:", err);
      toast.error("Failed to delete question.");
    }
  };

  // --- Handlers for Bulk Import ---
  const handleBulkOpen = () => setBulkOpen(true);
  const handleBulkClose = () => {
    setBulkOpen(false);
    setSelectedFile(null);
    setFormError('');
  };
  const handleFileChange = (e) => setSelectedFile(e.target.files[0]);
  const handleBulkImportSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) return toast.error('Please select a file.');
    
    setIsSubmitting(true);
    setFormError('');
    const formData = new FormData();
    formData.append('questionsFile', selectedFile);

    try {
      const config = { headers: { 'x-auth-token': token, 'Content-Type': 'multipart/form-data' } };
      const res = await api.post(`/exams/${examId}/questions/bulk-import`, formData, config);
      toast.success(res.data.message);
      handleBulkClose();
      fetchData(); // Re-fetch all data to show new questions
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Bulk import failed.';
      setFormError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- State for the new question form ---
  // const initialQuestionState = {
  //  question_text: '',
  //  options: [
  //    { option_text: '', is_correct: false },
  //    { option_text: '', is_correct: false },
  //  ],
  // };
  // const [newQuestion, setNewQuestion] = useState(initialQuestionState);

  // --- Handlers for the dynamic "Add Question" form ---
  const handleQuestionTextChange = (e) => {
    setNewQuestion({ ...newQuestion, question_text: e.target.value });
  };

  const handleOptionTextChange = (index, value) => {
    const updatedOptions = newQuestion.options.map((option, i) => 
      i === index ? { ...option, option_text: value } : option
    );
    setNewQuestion({ ...newQuestion, options: updatedOptions });
  };

  const handleCorrectOptionChange = (index) => {
    const updatedOptions = newQuestion.options.map((option, i) => ({
      ...option,
      is_correct: i === index,
    }));
    setNewQuestion({ ...newQuestion, options: updatedOptions });
  };
  
  const addOption = () => {
    setNewQuestion({ ...newQuestion, options: [...newQuestion.options, { option_text: '', is_correct: false }]});
  };

  const removeOption = (index) => {
    const updatedOptions = newQuestion.options.filter((_, i) => i !== index);
    setNewQuestion({ ...newQuestion, options: updatedOptions });
  };

  const handleQuestionSubmit = async (e) => {
    e.preventDefault();
    try {
      const config = { headers: { 'x-auth-token': token } };
      const body = { ...newQuestion };
      const res = await api.post(`/exams/${examId}/questions`, body, config);
      
      // Add the new question to our list and reset the form
      setQuestions([...questions, res.data]);
      setNewQuestion(initialQuestionState);
    } catch (err) {
      console.error("Failed to create question:", err);
      alert("Failed to create question. Please check the console.");
    }
  };

  useEffect(() => {
    // ... useEffect logic is the same as before ...
    const fetchData = async () => {
      setLoading(true);
      try {
        const config = { headers: { 'x-auth-token': token } };
        const [examRes, questionsRes] = await Promise.all([
          api.get(`/exams/${examId}`, config),
          api.get(`/exams/${examId}/questions`, config)
        ]);
        setExam(examRes.data);
        setQuestions(questionsRes.data);
      } catch (err) {
        console.error('Failed to fetch data:', err);
      } finally {
        setLoading(false);
      }
    };
    if (token) fetchData();
  }, [examId, token]);

  // --- Handlers for Delete ---
  const handleDeleteOpen = () => setDeleteOpen(true);
  const handleDeleteClose = () => setDeleteOpen(false);
  const handleDeleteConfirm = async () => {
    try {
      const config = { headers: { 'x-auth-token': token } };
      await api.delete(`/exams/${examId}`, config);
      toast.success('Exam deleted successfully!');
      navigate(dashboardPath); // Navigate back to the dashboard after deletion
    } catch (err) {
      console.error("Failed to delete exam:", err);
      toast.error("Failed to delete exam.");
    }
  };

  if (loading) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}><CircularProgress /></Box>;
  }
  
  // If loading is finished but we still don't have an exam, it means it wasn't found.
  if (!exam) {
      return (
          <Container>
              <Typography variant="h5" color="error">Exam Not Found </Typography>
              <Typography>The exam you are looking for does not exist or could not be loaded.</Typography>
              <Button component={RouterLink} to="/admin/dashboard" sx={{ mt: 2 }}>
                  Back to Dashboard
              </Button>
          </Container>
        );
  }

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
      <Button component={RouterLink} to={dashboardPath} sx={{ mb: 2 }}>
        &larr; Back to Dashboard
      </Button>
      <Paper elevation={3} sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box>
            <Typography variant="h4" component="h1" gutterBottom>{exam.title}</Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>{exam.description || 'No description available.'}</Typography>
            <Typography variant="body2"><strong>Time Limit:</strong> {exam.time_limit_minutes} minutes</Typography>
          </Box>
          <IconButton onClick={() => setEditExamOpen(true)} sx={{ mr: 1 }}><EditIcon /></IconButton>
          <Button variant="outlined" color="error" startIcon={<DeleteIcon />} onClick={handleDeleteOpen}>
            Delete Exam
          </Button>
        </Box>
      </Paper>
      {/* --- Edit Exam Modal --- */}
      <Dialog open={editExamOpen} onClose={handleEditExamClose} fullWidth maxWidth="sm">
        <DialogTitle>Edit Exam Details</DialogTitle>
        <Box component="form" onSubmit={handleUpdateExam}>
          <DialogContent>
            <TextField autoFocus margin="dense" name="title" label="Exam Title" type="text" fullWidth variant="standard" required value={editExamData.title} onChange={handleEditExamFormChange} />
            <TextField margin="dense" name="description" label="Description" type="text" fullWidth multiline rows={4} variant="standard" value={editExamData.description} onChange={handleEditExamFormChange} />
            <TextField margin="dense" name="time_limit_minutes" label="Time Limit (minutes)" type="number" fullWidth variant="standard" required value={editExamData.time_limit_minutes} onChange={handleEditExamFormChange} />
          </DialogContent>
          <DialogActions>
            <Button onClick={handleEditExamClose}>Cancel</Button>
            <Button type="submit">Update Exam</Button>
          </DialogActions>
        </Box>
      </Dialog>
      {/* --- New Student Enrollment Section --- */}
      <Paper elevation={3} sx={{ p: 3, mt: 4 }}>
        <Typography variant="h5" component="h2" gutterBottom>Student Enrollments</Typography>
        <Grid container spacing={2}>
          {/* Enrolled Students List */}
          <Grid item xs={12} md={6}>
            <Typography variant="h6">Enrolled ({enrolledStudents.length})</Typography>
            <List dense>
              {enrolledStudents.map(student => (
                <ListItem 
                  key={student.user_id} 
                  divider
                  // Add explicit flexbox styling here, removing secondaryAction
                  sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                >
                  <ListItemText primary={student.username} />
                  <Button size="small" variant="outlined" sx={{ ml: 3 }} onClick={() => handleUnenroll(student.enrollment_id)}>
                    Unenroll
                  </Button>
                </ListItem>
              ))}
            </List>
          </Grid>
          {/* Available Students List */}
          <Grid item xs={12} md={6}>
            <Typography variant="h6">Available ({availableStudents.length})</Typography>
            <List dense>
              {availableStudents.map(student => (
                <ListItem 
                  key={student.user_id} 
                  divider
                  // Add explicit flexbox styling here as well
                  sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                >
                  <ListItemText primary={student.username} />
                  <Button size="small" sx={{ ml: 3 }} onClick={() => handleEnroll(student.user_id)}>
                    Enroll
                  </Button>
                </ListItem>
              ))}
            </List>
          </Grid>
        </Grid>
      </Paper>
      
      {/* --- Section to Add a New Question --- */}
      <Paper elevation={3} sx={{ p: 3, mt: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h5" component="h2" gutterBottom>Add New Question</Typography>
            <Button variant="outlined" onClick={handleBulkOpen}>Bulk Import from CSV</Button>
        </Box>
        <Box component="form" onSubmit={handleQuestionSubmit}>
          <TextField label="Question Text" fullWidth required variant="filled" margin="normal" value={newQuestion.question_text} onChange={handleQuestionTextChange} />
          <Typography sx={{ mt: 2 }}>Options:</Typography>
          <RadioGroup name="correct-option-group" value={newQuestion.options.findIndex(o => o.is_correct)}>
            {newQuestion.options.map((option, index) => (
              <Box key={index} sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <FormControlLabel value={index} control={<Radio />} label={`Option ${index + 1}`} onChange={() => handleCorrectOptionChange(index)} />
                <TextField label={`Option ${index + 1} Text`} fullWidth variant="outlined" size="small" value={option.option_text} onChange={(e) => handleOptionTextChange(index, e.target.value)} required />
                <IconButton onClick={() => removeOption(index)} disabled={newQuestion.options.length <= 2}>
                  <RemoveCircleOutlineIcon />
                </IconButton>
              </Box>
            ))}
          </RadioGroup>
          <Button startIcon={<AddCircleOutlineIcon />} onClick={addOption} sx={{ mt: 1 }}>Add Option</Button>
          <Button type="submit" variant="contained" sx={{ display: 'block', mt: 2 }}>Save Question</Button>
        </Box>
      </Paper>

      {/* --- Bulk Import Modal --- */}
      <Dialog open={bulkOpen} onClose={handleBulkClose}>
        <DialogTitle>Bulk Import Questions</DialogTitle>
        <Box component="form" onSubmit={handleBulkImportSubmit}>
          <DialogContent>
            {formError && <Alert severity="error" sx={{ mb: 2 }}>{formError}</Alert>}
            <Typography variant="body2" sx={{ mb: 2 }}>
              Upload a CSV file where each row is a question. Format: <strong>question_text, option1, is_correct1, option2, is_correct2,...</strong>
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

      {/* --- Section to Display Existing Questions --- */}
      <Paper elevation={3} sx={{ p: 3, mt: 4 }}>
        <Typography variant="h5" component="h2" gutterBottom>Existing Questions</Typography>
        {questions.length === 0 ? <Typography>No questions have been added yet.</Typography> : (
          <Box sx={{ mt: 2 }}>
            {questions.map((question, index) => (
              <Card key={question.question_id} variant="outlined" sx={{ mb: 2 }}>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <Typography variant="h6" sx={{ flexGrow: 1 }}>{index + 1}. {question.question_text}</Typography>
                    {/* --- New Edit and Delete Icon Button --- */}
                    <Box>
                      <IconButton onClick={() => handleEditQuestionOpen(question)} size="small"><EditIcon /></IconButton>
                      <IconButton onClick={() => handleDeleteQuestionOpen(question.question_id)} size="small"><DeleteIcon color="error" /></IconButton>
                    </Box>
                  </Box>
                  <List dense>
                    {question.options.map((option) => (
                      <ListItem key={option.option_id}>
                        <ListItemIcon>{option.is_correct ? <CheckCircleIcon color="success" /> : <RadioButtonUncheckedIcon />}</ListItemIcon>
                        <ListItemText primary={option.option_text} />
                      </ListItem>
                    ))}
                  </List>
                </CardContent>
              </Card>
            ))}
          </Box>
        )}
      </Paper>
      
       {/* --- New Edit Question Modal --- */}
      {questionToEdit && (
        <Dialog open={editQuestionOpen} onClose={handleEditQuestionClose} fullWidth maxWidth="sm">
          <DialogTitle>Edit Question</DialogTitle>
          <Box component="form" onSubmit={handleUpdateQuestion}>
            <DialogContent>
              <TextField label="Question Text" fullWidth required variant="filled" margin="normal" value={questionToEdit.question_text} onChange={handleEditQuestionTextChange} />
              <Typography sx={{ mt: 2 }}>Options:</Typography>
              <RadioGroup name="correct-option-group" value={questionToEdit.options.findIndex(o => o.is_correct)}>
                {questionToEdit.options.map((option, index) => (
                  <Box key={index} sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                    <FormControlLabel value={index} control={<Radio />} label={`Option ${index + 1}`} onChange={() => handleEditCorrectOptionChange(index)} />
                    <TextField label={`Option ${index + 1} Text`} fullWidth variant="outlined" size="small" value={option.option_text} onChange={(e) => handleEditOptionTextChange(index, e.target.value)} required />
                  </Box>
                ))}
              </RadioGroup>
              {/* Note: add/remove options during edit is a more complex feature we can add later */}
            </DialogContent>
            <DialogActions>
              <Button onClick={handleEditQuestionClose} disabled={isSubmitting}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? <CircularProgress size={24} /> : 'Save Changes'}
              </Button>
            </DialogActions>
          </Box>
        </Dialog>
      )}

      {/* --- New Delete Question Confirmation Dialog --- */}
      <Dialog open={deleteQuestionOpen} onClose={handleDeleteQuestionClose}>
        <DialogTitle>Delete Question?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete this question? This cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleDeleteQuestionClose}>Cancel</Button>
          <Button onClick={handleDeleteQuestionConfirm} color="error">
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      {/* --- Delete Confirmation Dialog --- */}
      <Dialog open={deleteOpen} onClose={handleDeleteClose}>
        <DialogTitle>Delete Exam?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete this exam? This will also delete all of its questions and cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleDeleteClose}>Cancel</Button>
          <Button onClick={handleDeleteConfirm} color="error">
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default ExamDetailsPage;