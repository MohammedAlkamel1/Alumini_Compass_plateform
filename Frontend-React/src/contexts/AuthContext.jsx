import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import * as authApi from '../api/auth';
import { parseAuthResponse } from '../utils/extract';

const AuthContext = createContext(undefined);

const TOKEN_KEY = 'auth_token';
const USER_KEY = 'auth_user';
const SESSION_TOKEN_KEY = 'auth_token_session';
const SESSION_USER_KEY = 'auth_user_session';

function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(SESSION_TOKEN_KEY);
}

function getStoredUser() {
  const local = localStorage.getItem(USER_KEY);
  if (local) return JSON.parse(local);
  const session = sessionStorage.getItem(SESSION_USER_KEY);
  if (session) return JSON.parse(session);
  return null;
}

function storeAuthData(token, userData, rememberMe) {
  if (rememberMe) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(userData));
    sessionStorage.removeItem(SESSION_TOKEN_KEY);
    sessionStorage.removeItem(SESSION_USER_KEY);
  } else {
    sessionStorage.setItem(SESSION_TOKEN_KEY, token);
    sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(userData));
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }
}

function clearAllAuthData() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(SESSION_TOKEN_KEY);
  sessionStorage.removeItem(SESSION_USER_KEY);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser());
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    clearAllAuthData();
    setUser(null);
  }, []);

  const fetchUser = useCallback(async () => {
    try {
      const { data } = await authApi.me();
      const { user: userData } = parseAuthResponse(data);
      const storedToken = getStoredToken();
      const isRemembered = !!localStorage.getItem(TOKEN_KEY);
      if (storedToken) {
        storeAuthData(storedToken, userData, isRemembered);
      }
      setUser(userData);
      return userData;
    } catch {
      clearSession();
      throw new Error('Failed to fetch user');
    }
  }, [clearSession]);

  const login = useCallback(async (credentials) => {
    const { remember_me, ...rest } = credentials;
    const { data } = await authApi.login({
      ...rest,
      remember: remember_me === true,
    });
    const { token, user: userData } = parseAuthResponse(data);
    if (!token) {
      throw new Error('No token received from server');
    }
    storeAuthData(token, userData, remember_me === true);
    setUser(userData);
    return userData;
  }, []);

  const register = useCallback(async (formData) => {
    const { data } = await authApi.register(formData);
    const { token, user: userData } = parseAuthResponse(data);
    if (token) {
      storeAuthData(token, userData, true);
      setUser(userData);
    }
    return userData;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // proceed with local logout even if API fails
    }
    clearSession();
  }, [clearSession]);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setLoading(false);
      return;
    }
    fetchUser().finally(() => setLoading(false));
  }, [fetchUser]);

  const isAuthenticated = !!user;
  const role = user?.role?.toLowerCase?.() || '';
  const isStudent = role === 'student';
  const isMentor = role === 'mentor';
  const isAdmin = role === 'admin';

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        fetchUser,
        isAuthenticated,
        isStudent,
        isMentor,
        isAdmin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (ctx === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
