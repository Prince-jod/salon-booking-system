import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

// Reads the saved user from localStorage (if any)
function getSavedUser() {
  const savedUser = localStorage.getItem('user');

  if (!savedUser) {
    return null;
  }

  try {
    return JSON.parse(savedUser);
  } catch (error) {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getSavedUser());

  // Called after a successful login or registration
  function saveLogin(token, userData) {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
  }

  // Called when the user edits their profile
  function updateUser(userData) {
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
  }

  function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  }

  const value = {
    user,
    isLoggedIn: user !== null,
    isAdmin: user !== null && user.role === 'admin',
    saveLogin,
    updateUser,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Any component can call useAuth() to get the user and the functions above
export function useAuth() {
  return useContext(AuthContext);
}
