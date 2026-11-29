import type { Role } from "../enums";

export interface LoginPayload {
  email: string;
  password: string;
  remember?: boolean;
}

export interface RegisterPayload {
  name: string;
  email: string;
  phone?: string;
  password: string;
  role?: Role;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  token: string;
  newPassword?: string;
  password?: string;
}

export interface UpdateProfilePayload {
  name?: string;
  phone?: string;
  image?: string;
}

export interface UpdatePasswordPayload {
  currentPassword: string;
  newPassword: string;
}
