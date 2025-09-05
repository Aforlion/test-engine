// client/src/components/RoleBasedRoute.jsx
import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const RoleBasedRoute = ({ allowedRoles, children }) => {
  const { user, token, isInitializing } = useAuth();

  if (isInitializing) {
    return null; // Or a loading spinner, but null is fine for now
  }

  if (!token) {
    return <Navigate to="/login" replace />;
  }
  
  // The key logic: check if the user's role is in the list of allowed roles
  if (!user || !allowedRoles.includes(user.role)) {
    // If they are not authorized, send them to their default homepage.
    const defaultPath = user.role === 'student' ? '/student/exams' : '/';
    return <Navigate to={defaultPath} replace />;
  }

  // If they are authorized, render the component they were trying to access
  return children;
};

export default RoleBasedRoute;