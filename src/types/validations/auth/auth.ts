import { z } from "zod";

export const loginSchema = z.object({
  email: z.email("Please enter a valid email address."),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters."),
  remember: z.boolean(),
});

export type LoginSchema = z.infer<typeof loginSchema>;

export const forgotPasswordSchema = z.object({
  email: z.string().email("Please enter a valid email address."),
});

export type ForgotPasswordSchema = z.infer<typeof forgotPasswordSchema>;

export const updateProfileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .refine((v) => v === "" || v.length >= 2, {
        message: "Name must be at least 2 characters.",
      }),
    phone: z
      .string()
      .trim()
      .refine((v) => v === "" || v.length >= 6, {
        message: "Phone must be at least 6 characters.",
      }),
    image: z
      .string()
      .trim()
      .refine((v) => v === "" || z.url().safeParse(v).success, {
        message: "Image must be a valid URL.",
      }),
  })
  .refine((data) => Boolean(data.name || data.phone || data.image), {
    message: "Provide at least one field to update.",
    path: ["name"],
  });

export type UpdateProfileSchema = z.infer<typeof updateProfileSchema>;

export const updatePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(6, "Current password must be at least 6 characters."),
    newPassword: z
      .string()
      .min(6, "New password must be at least 6 characters."),
    confirmPassword: z
      .string()
      .min(6, "Please confirm your new password."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: "New password must be different from current password.",
    path: ["newPassword"],
  });

export type UpdatePasswordSchema = z.infer<typeof updatePasswordSchema>;
