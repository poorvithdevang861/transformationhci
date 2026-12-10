import { callApi, usingDrive } from '../storage/transport';

export type UserRole = 'admin' | 'user';

export interface AuthUser {
  username: string;
  role: UserRole;
  loginTime: string;
  token?: string;
}

const AUTH_STORAGE_KEY = 'ta_auth_user';

export const AuthService = {
  getCurrentUser(): AuthUser | null {
    if (typeof window === 'undefined') return null;
    try {
      const data = localStorage.getItem(AUTH_STORAGE_KEY);
      if (!data) return null;
      return JSON.parse(data) as AuthUser;
    } catch {
      return null;
    }
  },

  async loginAsync(username: string, password: string): Promise<{ success: boolean; user?: AuthUser; error?: string }> {
    const u = username.trim();
    const pw = password.trim();
    if (!u || !pw) return { success: false, error: 'Please enter both username and password.' };
    if (u.toLowerCase() === 'user' || !usingDrive) {
      return AuthService.login(u, pw);
    }

    try {
      const data = await callApi<{ token?: string }>('login', { username: u, password: pw });
      if (data?.token) {
        const user: AuthUser = { username: 'Admin', role: 'admin', loginTime: new Date().toISOString(), token: data.token };
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
        return { success: true, user };
      }
      return { success: false, error: 'Invalid credentials.' };
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (/invalid credentials/i.test(msg)) return { success: false, error: 'Invalid credentials.' };
      return { success: false, error: 'Cannot reach the storage backend. Check the Drive URL and try again.' };
    }
  },

  login(username: string, password: string): { success: boolean; user?: AuthUser; error?: string } {
    const trimmedUser = username.trim();
    const trimmedPass = password.trim();

    if (!trimmedUser || !trimmedPass) {
      return { success: false, error: 'Please enter both username and password.' };
    }

    // Admin workflow: Admin / Admin@123
    if (
      trimmedUser.toLowerCase() === 'admin' &&
      (trimmedPass === 'Admin@123' || trimmedPass === 'admin@123')
    ) {
      const user: AuthUser = {
        username: 'Admin',
        role: 'admin',
        loginTime: new Date().toISOString()
      };
      if (typeof window !== 'undefined') {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
      }
      return { success: true, user };
    }

    // User / Participant workflow: User / User@123
    if (
      trimmedUser.toLowerCase() === 'user' &&
      (trimmedPass === 'User@123' || trimmedPass === 'user@123')
    ) {
      const user: AuthUser = {
        username: 'User',
        role: 'user',
        loginTime: new Date().toISOString()
      };
      if (typeof window !== 'undefined') {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
      }
      return { success: true, user };
    }

    return {
      success: false,
      error: 'Invalid credentials. For Admin use Admin / Admin@123; for User use User / User@123.'
    };
  },

  logout(): void {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  }
};
