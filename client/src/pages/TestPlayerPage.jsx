// client/src/pages/TestPlayerPage.jsx
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Container, Box, Typography, CircularProgress, Button, Paper, RadioGroup, FormControlLabel, Radio, FormControl } from '@mui/material';

// --- New Helper Function to Format Time ---
const formatTime = (seconds) => {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

const TestPlayerPage = () => {
  const { examId } = useParams();
  const { token } = useAuth();
  const navigate = useNavigate();
  const [exam, setExam] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // --- New state for navigation ---
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  // --- New state to store user's answers ---
  const [answers, setAnswers] = useState({});
    // --- New State for the Timer ---
  const [timeRemaining, setTimeRemaining] = useState(null);

  useEffect(() => {
    // ... useEffect to fetch data is the same as before ...
    const fetchExamData = async () => {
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
        console.error('Failed to fetch exam data:', err);
        navigate('/student/exams');
      } finally {
        setLoading(false);
      }
    };
    if (token) fetchExamData();
  }, [examId, token, navigate]);

    // --- New useEffect for the Timer Logic ---
  useEffect(() => {
    // We only start the timer once the exam data (and its time limit) is loaded
    if (exam) {
      setTimeRemaining(exam.time_limit_minutes * 60);
    }
    }, [exam]); // This effect depends on the 'exam' object

  useEffect(() => {
    // If time is up, or the test isn't loaded, don't run the timer
    if (timeRemaining === null || timeRemaining <= 0 || !exam) return;

    // Set up an interval to tick down every second
    const timerId = setInterval(() => {
      setTimeRemaining(prevTime => prevTime - 1);
    }, 1000);
    
    // This is a crucial cleanup function.
    // React runs this when the component is unmounted (e.g., user navigates away)
    // to prevent memory leaks from the interval continuing to run.
    return () => clearInterval(timerId);

  }, [timeRemaining, exam]); // This effect depends on 'timeRemaining'

  
   // --- The Final submitExam Function ---
  const submitExam = async () => {
    // Prevent multiple submissions
    if (isSubmitting) return;
    setIsSubmitting(true);
    
    console.log("Submitting exam with answers:", answers);
    try {
      const body = {
        examId: parseInt(examId, 10),
        answers: answers
      };
      const config = { headers: { 'x-auth-token': token } };

      const res = await api.post('/submissions', body, config);
      
      // Redirect to the results page, passing the submission data
      // navigate('/results', { state: { submission: res.data } });
      navigate(`/submission/${res.data.submission_id}/results`);

    } catch (err) {
      console.error("Failed to submit exam:", err);
      alert("There was an error submitting your exam.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Check if time is up to trigger submission
  useEffect(() => {
    if (timeRemaining === 0 && exam) {
      console.log("Time is up! Auto-submitting...");
      submitExam();
    }
  }, [timeRemaining, exam]);

  // --- New function to handle answer selection ---
  const handleAnswerChange = (event) => {
    const questionId = questions[currentQuestionIndex].question_id;
    const optionId = parseInt(event.target.value, 10);
    setAnswers({
      ...answers,
      [questionId]: optionId,
    });
  };

  // --- Navigation Functions ---
  const goToNextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };

  const goToPreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  if (loading) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}><CircularProgress />;
    </Box>;}
  
  if (!exam || questions.length === 0) {
    // ... this error handling is the same as before ...
    return <Container><Typography>This exam has no questions or could not be loaded.</Typography></Container>;
  }

  // Get the current question object from the array
  const currentQuestion = questions[currentQuestionIndex];
  const selectedOption = answers[currentQuestion.question_id] || '';

  return (
    <Container maxWidth="md" sx={{ mt: 4 }}>
       <Paper elevation={3} sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Box>
            <Typography variant="h5">{exam.title}</Typography>
            <Typography variant="body1" color="text.secondary">
              Question {currentQuestionIndex + 1} of {questions.length}
            </Typography>
          </Box>
          {/* --- New Timer Display --- */}
          <Box>
            <Typography variant="h6" color={timeRemaining < 60 ? 'error' : 'primary'}>
              Time: {timeRemaining !== null ? formatTime(timeRemaining) : '...'}
            </Typography>
          </Box>
        </Box>

        {/* Display the current question and options */}
        <Box>
          <Typography variant="h6" sx={{ mb: 2 }}>{currentQuestion.question_text}</Typography>
          <FormControl component="fieldset" fullWidth>
            <RadioGroup 
              name={`options-group-${currentQuestion.question_id}`}
              value={selectedOption}
              onChange={handleAnswerChange}
                >
              {currentQuestion.options.map((option) => (
                <FormControlLabel 
                  key={option.option_id} 
                  value={option.option_id} 
                  control={<Radio />} 
                  label={option.option_text} 
                />
              ))}
            </RadioGroup>
          </FormControl>
        </Box>

        {/* Navigation Buttons */}
        <Box sx={{ mt: 4, display: 'flex', justifyContent: 'space-between' }}>
          <Button variant="outlined" onClick={goToPreviousQuestion} disabled={currentQuestionIndex === 0 || isSubmitting}>
            Previous
          </Button>
          
          {currentQuestionIndex === questions.length - 1 ? (
            // Show SUBMIT button on the last question
            <Button variant="contained" color="success" onClick={submitExam} disabled={isSubmitting}>
              {isSubmitting ? <CircularProgress size={24} /> : 'Submit Exam'}
            </Button>
          ) : (
            // Show NEXT button on all other questions
            <Button variant="contained" onClick={goToNextQuestion} disabled={isSubmitting}>
              Next
            </Button>
          )}
        </Box>
      </Paper>
    </Container>
  );
};

export default TestPlayerPage;