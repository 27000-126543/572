import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, UserRole } from '../types';
import { getSeedData, saveSeedData } from '../mock/seed';

interface AuthState {
  currentUser: User | null;
  users: User[];
  loading: boolean;
  error: string | null;
  login: (role: UserRole, remember?: boolean) => Promise<User>;
  logout: () => Promise<void>;
  fetchUsers: (projectId?: string) => Promise<void>;
  getUserById: (id: string) => User | undefined;
}

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      currentUser: null,
      users: [],
      loading: false,
      error: null,

      login: async (role, remember = true) => {
        set({ loading: true, error: null });
        await delay(300);
        const seed = getSeedData();
        const user = seed.users.find(u => u.role === role);
        if (!user) {
          const err = new Error(`未找到角色为 ${role} 的用户`);
          set({ error: err.message, loading: false });
          throw err;
        }
        seed.currentUserId = user.id;
        saveSeedData(seed);
        set({ currentUser: user, loading: false });
        return user;
      },

      logout: async () => {
        await delay(300);
        const seed = getSeedData();
        seed.currentUserId = null;
        saveSeedData(seed);
        set({ currentUser: null });
      },

      fetchUsers: async (projectId) => {
        set({ loading: true, error: null });
        await delay(300);
        const seed = getSeedData();
        let result = [...seed.users];
        if (projectId) {
          const project = seed.projects.find(p => p.id === projectId);
          if (project) {
            result = result.filter(u => project.memberIds.includes(u.id));
          }
        }
        set({ users: result, loading: false });
      },

      getUserById: (id) => {
        return get().users.find(u => u.id === id);
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ currentUser: state.currentUser }),
    }
  )
);
