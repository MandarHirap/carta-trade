export interface AuthUser {
  id: number;
  name: string;
  email: string;
  paperBalance: number;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}
