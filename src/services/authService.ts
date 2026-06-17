import type { User, UserRole } from '../types';
import { getSeedData, saveSeedData } from '../mock/seed';

const REMEMBER_KEY = 'platform_remember_role';

function delay<T>(data: T, ms: number = 300): Promise<T> {
  return new Promise(resolve => setTimeout(() => resolve(data), ms));
}

export const authService = {
  async login(role: UserRole, remember: boolean = true): Promise<User> {
    const data = getSeedData();
    const user = data.users.find(u => u.role === role);

    if (!user) {
      throw new Error(`没有找到角色为 ${role} 的用户`);
    }

    const updatedUser: User = {
      ...user,
      online: true,
      lastActive: new Date(),
    };

    const userIndex = data.users.findIndex(u => u.id === user.id);
    if (userIndex >= 0) {
      data.users[userIndex] = updatedUser;
    }
    data.currentUserId = user.id;
    saveSeedData(data);

    if (remember) {
      try {
        localStorage.setItem(REMEMBER_KEY, role);
      } catch (e) {
        console.warn('Failed to save remember role:', e);
      }
    }

    return delay(updatedUser);
  },

  async logout(): Promise<void> {
    const data = getSeedData();

    if (data.currentUserId) {
      const userIndex = data.users.findIndex(u => u.id === data.currentUserId);
      if (userIndex >= 0) {
        data.users[userIndex] = {
          ...data.users[userIndex],
          online: false,
          lastActive: new Date(),
        };
      }
      data.currentUserId = null;
      saveSeedData(data);
    }

    try {
      localStorage.removeItem(REMEMBER_KEY);
    } catch (e) {
      console.warn('Failed to remove remember role:', e);
    }

    return delay(undefined);
  },

  getCurrentUser(): User | null {
    const data = getSeedData();
    if (!data.currentUserId) return null;
    const user = data.users.find(u => u.id === data.currentUserId);
    return user || null;
  },

  getRememberedRole(): UserRole | null {
    try {
      return localStorage.getItem(REMEMBER_KEY) as UserRole | null;
    } catch (e) {
      return null;
    }
  },

  async listUsers(projectId?: string): Promise<User[]> {
    const data = getSeedData();
    let users = [...data.users];

    if (projectId) {
      const project = data.projects.find(p => p.id === projectId);
      if (project) {
        users = users.filter(u => project.memberIds.includes(u.id));
      }
    }

    return delay(users);
  },
};
