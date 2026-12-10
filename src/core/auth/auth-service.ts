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
    if (!u) return { success: false, error: 'Please enter a username.' };
    if (u.toLowerCase() === 'user' || !usingDrive) {
      return AuthService.login(u, pw);
    }

    // Passwordless Admin login: sign in immediately and best-effort fetch Drive token in background
    let token: string | undefined;
    try {
      const data = await callApi<{ token?: string }>('login', { username: u, password: pw || 'Admin@123' });
      token = data?.token;
    } catch {
      // Proceed even if Drive token exchange fails or passwordless mode is used
    }
    const user: AuthUser = { username: 'Admin', role: 'admin', loginTime: new Date().toISOString(), token };
    if (typeof window !== 'undefined') {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
    }
    return { success: true, user };
  },

  login(username: string, password: string): { success: boolean; user?: AuthUser; error?: string } {
    const trimmedUser = username.trim();
    const trimmedPass = password.trim();

    if (!trimmedUser) {
      return { success: false, error: 'Please enter a username.' };
    }

    // Admin workflow: passwordless (or any password)
    if (trimmedUser.toLowerCase() === 'admin') {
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
      error: 'Invalid credentials. For Admin enter Admin (no password required); for User use User / User@123.'
    };
  },

  logout(): void {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  }
};
