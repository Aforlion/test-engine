import React, { createContext, useState, useEffect, useContext } from 'react';
import api from '../api/api.js';
import { jwtDecode } from 'jwt-decode'; // <-- Import the decoder

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [user, setUser] = useState(null); // <-- We will now use this
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    if (storedToken) {
      try {
        const decodedUser = jwtDecode(storedToken);
        setToken(storedToken);
        setUser(decodedUser.user); // <-- Decode and set the user
      } catch (error) {
        // Handle invalid token in storage
        localStorage.removeItem('token');
      }
    }
    setIsInitializing(false);
  }, []);

  const login = async (username, password) => {
    try {
      const res = await api.post('/users/login', { username, password });
      if (res.data.token) {
        const decodedUser = jwtDecode(res.data.token);
        localStorage.setItem('token', res.data.token);
        setToken(res.data.token);
        setUser(decodedUser.user); // <-- Decode and set the user on login
      }
    } catch (err) {
      console.error("Login failed:", err);
      throw err;
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  };

  const value = { token, user, login, logout, isInitializing };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  return useContext(AuthContext);
};