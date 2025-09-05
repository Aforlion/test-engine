// client/src/App.jsx
import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import { Box, CircularProgress } from '@mui/material';
import { Toaster } from 'react-hot-toast';

// Layouts
import AdminLayout from './components/AdminLayout.jsx';
import ExaminerLayout from './components/ExaminerLayout.jsx';
import StudentLayout from './components/StudentLayout.jsx';

// Route Guards
import ProtectedRoute from './components/ProtectedRoute.jsx';
import RoleBasedRoute from './components/RoleBasedRoute.jsx';

// Pages
import LoginPage from './pages/LoginPage.jsx';
import ExamManagementPage from './pages/ExamManagementPage.jsx';
import ExamDetailsPage from './pages/ExamDetailsPage.jsx';
import StudentManagementPage from './pages/StudentManagementPage.jsx';
import StudentExamsPage from './pages/StudentExamsPage.jsx';
import StartExamPage from './pages/StartExamPage.jsx';
import TestPlayerPage from './pages/TestPlayerPage.jsx';
import ResultsPage from './pages/ResultsPage.jsx';
import ExaminerDashboard from './pages/ExaminerDashboard.jsx';


function App() {
  const { token, user, isInitializing } = useAuth();

  if (isInitializing) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}><CircularProgress /></Box>;
  }

  return (
    <>
      <Toaster position="top-center" />
      <Routes>
        <Route path="/login" element={token ? <Navigate to="/" /> : <LoginPage />} />
        <Route path="/" element={ !token ? <Navigate to="/login" /> : user.role === 'admin' ? <Navigate to="/admin/dashboard" /> : user.role === 'examiner' ? <Navigate to="/examiner/dashboard" /> : <Navigate to="/student/exams" /> } />
        
        {/* Admin Routes */}
        <Route path="/admin/dashboard" element={<RoleBasedRoute allowedRoles={['admin']}><AdminLayout><ExamManagementPage /></AdminLayout></RoleBasedRoute>} />
        
        {/* Examiner Routes */}
        <Route path="/examiner/dashboard" element={<RoleBasedRoute allowedRoles={['admin', 'examiner']}><ExaminerLayout><ExaminerDashboard /></ExaminerLayout></RoleBasedRoute>} />
        <Route path="/examiner/students" element={<RoleBasedRoute allowedRoles={['admin', 'examiner']}><ExaminerLayout><StudentManagementPage /></ExaminerLayout></RoleBasedRoute>} />
        
        {/* Shared Management Route */}
        <Route path="/exam/:examId" element={<RoleBasedRoute allowedRoles={['admin', 'examiner']}><AdminLayout><ExamDetailsPage /></AdminLayout></RoleBasedRoute>} />

        {/* Student Routes */}
        <Route path="/student/exams" element={<ProtectedRoute><StudentLayout><StudentExamsPage /></StudentLayout></ProtectedRoute>} />
        <Route path="/exam/:examId/take" element={<ProtectedRoute><StudentLayout><StartExamPage /></StudentLayout></ProtectedRoute>} />
        <Route path="/exam/:examId/player" element={<ProtectedRoute><TestPlayerPage /></ProtectedRoute>} />
        <Route path="/results" element={<ProtectedRoute><StudentLayout><ResultsPage /></StudentLayout></ProtectedRoute>} />
      </Routes>
    </>
  );
}

export default App;