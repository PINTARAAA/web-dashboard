import { z } from "zod"

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, "Email atau nomor telepon wajib diisi.")
    .max(255, "Email atau nomor telepon terlalu panjang."),
  password: z
    .string()
    .min(1, "Password wajib diisi.")
    .max(72, "Password maksimal 72 karakter."),
})

export const signupSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Nama minimal 2 karakter.")
      .max(120, "Nama maksimal 120 karakter."),
    email: z
      .string()
      .trim()
      .min(1, "Email wajib diisi.")
      .max(255, "Email terlalu panjang.")
      .refine(
        (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
        "Format email tidak valid."
      ),
    phone: z
      .string()
      .trim()
      .min(1, "Nomor telepon wajib diisi.")
      .refine(
        (value) => /^\+?[0-9]{8,15}$/.test(value),
        "Nomor telepon harus 8-15 digit angka."
      ),
    password: z
      .string()
      .min(8, "Password minimal 8 karakter.")
      .max(72, "Password maksimal 72 karakter."),
    confirmPassword: z.string().min(1, "Konfirmasi password wajib diisi."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Password tidak sama.",
    path: ["confirmPassword"],
  })

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email wajib diisi.")
    .max(255, "Email terlalu panjang.")
    .refine(
      (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
      "Format email tidak valid."
    ),
})

export const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama minimal 2 karakter.")
    .max(120, "Nama maksimal 120 karakter."),
})

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Password saat ini wajib diisi."),
    newPassword: z
      .string()
      .min(8, "Password baru minimal 8 karakter.")
      .max(72, "Password baru maksimal 72 karakter."),
    confirmPassword: z.string().min(1, "Konfirmasi password wajib diisi."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Password tidak sama.",
    path: ["confirmPassword"],
  })

export const resetPasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(8, "Password minimal 8 karakter.")
      .max(72, "Password maksimal 72 karakter."),
    confirmPassword: z.string().min(1, "Konfirmasi password wajib diisi."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Password tidak sama.",
    path: ["confirmPassword"],
  })

export type ProfileValues = z.input<typeof profileSchema>
export type ChangePasswordValues = z.input<typeof changePasswordSchema>
export type ResetPasswordValues = z.input<typeof resetPasswordSchema>

export type LoginValues = z.input<typeof loginSchema>
export type SignupValues = z.input<typeof signupSchema>

export function mapZodErrors(error: z.ZodError) {
  const fieldErrors: Record<string, string> = {}

  for (const issue of error.issues) {
    const key = issue.path.map(String).join(".") || "form"
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message
    }
  }

  return fieldErrors
}
