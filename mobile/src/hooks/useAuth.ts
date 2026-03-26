import { useState, useEffect } from 'react';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, onAuthStateChanged } from 'firebase/auth';
import { auth } from '../config/firebaseClient';
import { useAuthStore } from '../store/useAuthStore';
import api from '../services/api';

export function useAuth() {
  const { setUser, logout, setLoading } = useAuthStore();
  const [error, setError] = useState<string | null>(null);

  // A local flag to prevent onAuthStateChanged from racing the backend register POST
  const [isRegistering, setIsRegistering] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: any) => {
      // If we are currently registering, skip the automatic profile fetch
      // rely purely on the register() function to populate the Zustand store manually
      if (useAuthStore.getState().isRegisteringFlag) return;

      setLoading(true);
      if (firebaseUser) {
        try {
          const token = await firebaseUser.getIdToken();
          const response = await api.get('/users/me', {
            headers: { Authorization: `Bearer ${token}` }
          });
          setUser(response.data.data, token);
        } catch (err) {
          console.error("Backend Auth Sync failed:", err);
          logout();
        }
      } else {
        logout();
      }
    });
    return unsubscribe;
  }, []);

  const login = async (email: string, pass: string) => {
    setError(null);
    try {
      await signInWithEmailAndPassword(auth, email, pass);
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  };

  const register = async (email: string, pass: string, fullName: string) => {
    setError(null);
    useAuthStore.getState().setIsRegisteringFlag(true);
    try {
      const userCred = await createUserWithEmailAndPassword(auth, email, pass);
      const token = await userCred.user.getIdToken();
      
      // Post to Node backend to register the Supabase row
      await api.post('/users/register', {
        full_name: fullName,
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Immediately fetch the created profile to hydrate the store
      const response = await api.get('/users/me', {
        headers: { Authorization: `Bearer ${token}` }
      });
      useAuthStore.getState().setUser(response.data.data, token);

    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      useAuthStore.getState().setIsRegisteringFlag(false);
    }
  };

  const signout = async () => {
    await auth.signOut();
  };

  return { login, register, signout, error };
}
