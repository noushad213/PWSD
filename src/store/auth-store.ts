import { create } from 'zustand';

export type UserRole = 'CITIZEN' | 'OFFICER' | 'ADMIN';

export interface UserDepartment {
  id: number;
  name: string;
  state: { name: string; code: string };
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  stateId?: number;
  departmentId?: number;
  department?: UserDepartment | null;
}

export type ViewType = 'auth' | 'schemes' | 'scheme-detail' | 'grievances' | 'dashboard';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  currentView: ViewType;
  selectedSchemeId: number | null;
  login: (user: User) => void;
  logout: () => void;
  setView: (view: ViewType) => void;
  setSelectedScheme: (id: number | null) => void;
  refreshUser: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  currentView: 'auth',
  selectedSchemeId: null,

  login: (user: User) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('pwsd_user', JSON.stringify(user));
    }
    set({
      user,
      isAuthenticated: true,
      currentView: user.role === 'ADMIN' || user.role === 'OFFICER' ? 'dashboard' : 'schemes',
    });
  },

  logout: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('pwsd_user');
    }
    set({ user: null, isAuthenticated: false, currentView: 'auth', selectedSchemeId: null });
  },

  setView: (view: ViewType) => set({ currentView: view }),

  setSelectedScheme: (id: number | null) =>
    set({ selectedSchemeId: id, currentView: id ? 'scheme-detail' : 'schemes' }),

  // Refresh user data from the database (ensures departmentId etc. are up-to-date)
  refreshUser: async () => {
    const { user } = get();
    if (!user) return;
    try {
      const res = await fetch(`/api/auth/me?userId=${user.id}`);
      if (res.ok) {
        const data = await res.json();
        const refreshed = data.user as User;
        // Update store AND localStorage with fresh data
        if (typeof window !== 'undefined') {
          localStorage.setItem('pwsd_user', JSON.stringify(refreshed));
        }
        set({ user: refreshed });
      } else {
        // User no longer exists in DB (e.g., after re-seed) — force logout
        get().logout();
      }
    } catch {
      // Network error — keep existing session
    }
  },
}));

// Initialize store from localStorage on client side
if (typeof window !== 'undefined') {
  const stored = localStorage.getItem('pwsd_user');
  if (stored) {
    try {
      const user = JSON.parse(stored);
      useAuthStore.setState({
        user,
        isAuthenticated: true,
        currentView: user.role === 'ADMIN' || user.role === 'OFFICER' ? 'dashboard' : 'schemes',
      });
    } catch {
      localStorage.removeItem('pwsd_user');
    }
  }
}
