import { email, z } from "zod";

export const loginSchema = z.object({
  email: z.email(),
  password: z.coerce
    .string()
    .trim()
    .min(6, "Password is required and must be valid"),
  remember: z.coerce.boolean().optional().default(true),
});

export const signupSchema = z.object({
  email: z.email(),
  password: z.coerce.string().trim().min(8, "Password must be 8 chars long"),
  name: z.coerce.string().trim().min(3, "name must be 3 chars long"),
  planId: z.coerce.number().int().gt(0).optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.coerce.string().min(8, "Password must be 8 chars long"),
  newPassword: z.coerce.string().min(8, "Password must be 8 chars long"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email("Enter a valid email"),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, "Reset token is required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export type SignupDto = z.infer<typeof signupSchema>;
export type ChangePassword = z.infer<typeof changePasswordSchema>;
export type ForgotPasswordDto = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordDto = z.infer<typeof resetPasswordSchema>;
