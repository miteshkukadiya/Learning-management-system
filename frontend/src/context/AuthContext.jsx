import { createContext, useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { authService } from '../services/authService';
import { tokenStorage } from '../utils/tokenStorage';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const token = tokenStorage.get();
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const res = await authService.getMe();
      setUser(res.data);
    } catch (err) {
      tokenStorage.clear();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = async (email, password, remember = true) => {
    const res = await authService.login({ email, password });
    tokenStorage.set(res.data.token, remember);
    setUser(res.data.user);
    await loadUser();
    return res.data.user;
  };

  const register = async (payload) => {
    const res = await authService.register(payload);
    tokenStorage.set(res.data.token, true);
    setUser(res.data.user);
    await loadUser();
    return res.data.user;
  };

  const logout = () => {
    tokenStorage.clear();
    setUser(null);
    toast.success("You're logged out.");
  };

  const refreshUser = async () => {
    const res = await authService.getMe();
    setUser(res.data);
    return res.data;
  };

  const value = {
    user,
    loading,
    isAuthenticated: !!user,
    login,
    register,
    logout,
    refreshUser,
    setUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
