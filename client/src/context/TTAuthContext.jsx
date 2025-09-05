import React, { createContext, useState, useEffect, useContext } from 'react';
import api from '../api/api.js';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [isInitializing, setIsInitializing] = useState(true); // Our new state

  // This effect runs once on app load to check for a token
  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    if (storedToken) {
      setToken(storedToken);
      // You could also verify the token with the server here
    }
    setIsInitializing(false); // Finished initializing
  }, []);

  const login = async (username, password) => {
    // ... login function is the same ...
    try {
        const res = await api.post('/users/login', { username, password });
        if (res.data) {
            localStorage.setItem('token', res.data.token);
            setToken(res.data.token);
        }
    } catch (err) {
        console.error("Login failed:", err.response?.data?.message || err.message);
        throw err;
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  };

  const value = { token, user, login, logout, isInitializing }; // Export the new state

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  return useContext(AuthContext);
};