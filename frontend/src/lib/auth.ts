export type AuthUser = {
  id: number;
  name: string;
  email: string;
  createdAt: string;
};

export type AuthResponse = {
  expiresIn: number;
  user: AuthUser;
};

export type Credentials = {
  email: string;
  password: string;
};

export type RegistrationData = Credentials & {
  name: string;
};
