import { create } from 'zustand';
import api from '../lib/api';

interface User {
    id: string;
    username: string;
    role: string;
}

interface AuthState {
    user: User | null;
    token: string | null;
    login: (token: string, user: User) => void;
    logout: () => void;
    checkAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()((set) => ({
    user: null,
    token: localStorage.getItem('token'),
    login: (token, user) => {
        localStorage.setItem('token', token);
        set({ token, user });
    },
    logout: () => {
        localStorage.removeItem('token');
        set({ token: null, user: null });
    },
    checkAuth: async () => {
        const token = localStorage.getItem('token');
        if (token) {
            try {
                const res = await api.get('/auth/me');
                // Assuming /auth/me returns the user object directly or we decode token
                // For now, let's just assume the token is valid if we can fetch /auth/me
                // But wait, /auth/me in backend just returns req.user which is decoded token.
                set({ user: res.data });
            } catch (e) {
                localStorage.removeItem('token');
                set({ token: null, user: null });
            }
        }
    },
}));
