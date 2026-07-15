export const AUTH_STORAGE_KEY = "taskflow-auth";

export type AuthUser = {
  id: number;
  name: string;
  email: string;
  createdAt: string;
};

export type AuthResponse = {
  token: string;
  expiresIn: number;
  user: AuthUser;
};

export type StoredAuth = AuthResponse & {
  issuedAt: number;
};

export type Credentials = {
  email: string;
  password: string;
};

export type RegistrationData = Credentials & {
  name: string;
};

export function isStoredAuthValid(auth: StoredAuth | null): auth is StoredAuth {
  if (!auth?.token) {
    return false;
  }

  return Date.now() < auth.issuedAt + auth.expiresIn;
}
