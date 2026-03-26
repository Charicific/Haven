import { create } from 'zustand';

interface AuthState {
  user: any | null;
  token: string | null;
  isLoading: boolean;
  isRegisteringFlag: boolean;
  setUser: (user: any, token: string) => void;
  logout: () => void;
  setLoading: (status: boolean) => void;
  setIsRegisteringFlag: (status: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isLoading: true,
  isRegisteringFlag: false,
  setUser: (user, token) => set({ user, token, isLoading: false }),
  logout: () => set({ user: null, token: null, isLoading: false, isRegisteringFlag: false }),
  setLoading: (status) => set({ isLoading: status }),
  setIsRegisteringFlag: (status) => set({ isRegisteringFlag: status })
}));
