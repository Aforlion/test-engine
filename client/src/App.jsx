// client/src/App.jsx
import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import { Box, CircularProgress } from '@mui/material';
import { Toaster } from 'react-hot-toast';

// The single, correct Layout
import AppLayout from './components/AppLayout.jsx';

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

// Define navigation items for each role
const adminNavItems = [
  { label: 'Exams', path: '/admin/dashboard' },
  { label: 'Students', path: '/examiner/students' },
  { label: 'Examiners', path: '/admin/examiners' },
  { label: 'Results', path: '/admin/results' },
  { label: 'Settings', path: '/admin/settings' },
  // We will add student management link for admins later
];
const examinerNavItems = [
  { label: 'Dashboard', path: '/examiner/dashboard' },
  { label: 'Students', path: '/examiner/students' },
];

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
        
        {/* Admin Route */}
        <Route path="/admin/dashboard" element={<RoleBasedRoute allowedRoles={['admin']}><AppLayout navItems={adminNavItems}><ExamManagementPage /></AppLayout></RoleBasedRoute>} />
        
        {/* Examiner Routes */}
        <Route path="/examiner/dashboard" element={<RoleBasedRoute allowedRoles={['admin', 'examiner']}><AppLayout navItems={examinerNavItems}><ExaminerDashboard /></AppLayout></RoleBasedRoute>} />
        <Route path="/examiner/students"  element={<RoleBasedRoute allowedRoles={['admin', 'examiner']}><AppLayout navItems={user?.role === 'admin' ? adminNavItems : examinerNavItems}><StudentManagementPage /></AppLayout></RoleBasedRoute>} />
        
        {/* Shared Management Route */}
        <Route path="/exam/:examId" element={<RoleBasedRoute allowedRoles={['admin', 'examiner']}><AppLayout navItems={user?.role === 'admin' ? adminNavItems : examinerNavItems}><ExamDetailsPage /></AppLayout></RoleBasedRoute>} />

        {/* Student Routes */}
        <Route path="/student/exams" element={<ProtectedRoute><AppLayout><StudentExamsPage /></AppLayout></ProtectedRoute>} />
        <Route path="/exam/:examId/take" element={<ProtectedRoute><AppLayout><StartExamPage /></AppLayout></ProtectedRoute>} />
        <Route path="/exam/:examId/player" element={<ProtectedRoute><TestPlayerPage /></ProtectedRoute>} />
        <Route
              path="/submission/:submissionId/results" // This path now matches the URL
              element={
                  <ProtectedRoute>
                      <AppLayout>
                          <ResultsPage />
                      </AppLayout>
                  </ProtectedRoute>
              }
          />
      </Routes>
    </>
  );
}

export default App;