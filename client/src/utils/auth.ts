interface User {
  id: string;
  username: string;
  name: string;
  role: string;
}

interface AuthData {
  token: string;
  user: User;
}

const TOKEN_KEY = 'pylon_token';
const USER_KEY = 'pylon_user';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function getUser(): User | null {
  const userStr = localStorage.getItem(USER_KEY);
  if (!userStr) return null;
  try {
    return JSON.parse(userStr);
  } catch {
    return null;
  }
}

export function setUser(user: User): void {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuth(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function isAuthenticated(): boolean {
  return !!getToken();
}

export function isSuperAdmin(): boolean {
  const user = getUser();
  return user?.role === 'super_admin';
}

export function saveAuth(data: AuthData): void {
  setToken(data.token);
  setUser(data.user);
}
