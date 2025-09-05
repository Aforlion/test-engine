// client/src/pages/ExamDetailsPage.jsx

import React, { useState, useEffect } from 'react';
import { useParams, Link as RouterLink } from 'react-router-dom';
import api from '../api/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { 
  Container, Box, Typography, Paper, CircularProgress, Button, Card, CardContent, List, ListItem, ListItemIcon, 
  ListItemText, TextField, RadioGroup, FormControlLabel, Radio, IconButton 
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline';


const ExamDetailsPage = () => {
  const { examId } = useParams();
  const { token } = useAuth();
  const [exam, setExam] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);

  // --- State for the new question form ---
  const initialQuestionState = {
    question_text: '',
    options: [
      { option_text: '', is_correct: false },
      { option_text: '', is_correct: false },
    ],
  };
  const [newQuestion, setNewQuestion] = useState(initialQuestionState);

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

  if (loading) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}><CircularProgress /></Box>;
  }

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
      {/* ... Exam Details Paper is the same ... */}
      <Button component={RouterLink} to="/dashboard" sx={{ mb: 2 }}>&larr; Back to Dashboard</Button>
      <Paper elevation={3} sx={{ p: 3 }}>
        <Typography variant="h4" component="h1" gutterBottom>{exam.title}</Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>{exam.description || 'No description available.'}</Typography>
        <Typography variant="body2"><strong>Time Limit:</strong> {exam.time_limit_minutes} minutes</Typography>
      </Paper>
      
      {/* --- Section to Add a New Question --- */}
      <Paper elevation={3} sx={{ p: 3, mt: 4 }}>
        <Typography variant="h5" component="h2" gutterBottom>Add New Question</Typography>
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

      {/* --- Section to Display Existing Questions --- */}
      <Paper elevation={3} sx={{ p: 3, mt: 4 }}>
        <Typography variant="h5" component="h2" gutterBottom>Existing Questions</Typography>
        {questions.length === 0 ? <Typography>No questions have been added yet.</Typography> : (
          <Box sx={{ mt: 2 }}>
            {questions.map((question, index) => (
              <Card key={question.question_id} variant="outlined" sx={{ mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">{index + 1}. {question.question_text}</Typography>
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
    </Container>
  );
};

export default ExamDetailsPage;