import { z } from "zod"

const userRoleSchema = z.enum(["ADMIN", "TUTOR", "PARENT"])

export const createUserSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Nama minimal 2 karakter.")
      .max(120, "Nama maksimal 120 karakter."),
    email: z
      .string()
      .trim()
      .max(255, "Email terlalu panjang.")
      .refine(
        (value) => value === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
        "Format email tidak valid."
      ),
    phone: z
      .string()
      .trim()
      .refine(
        (value) => value === "" || /^\+?[0-9]{8,15}$/.test(value),
        "Nomor telepon harus 8-15 digit angka."
      ),
    password: z
      .string()
      .min(8, "Password minimal 8 karakter.")
      .max(72, "Password maksimal 72 karakter."),
    role: userRoleSchema,
  })
  .refine((data) => data.email !== "" || data.phone !== "", {
    message: "Email atau nomor telepon wajib diisi.",
    path: ["email"],
  })

export const resetUserPasswordSchema = z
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

export type CreateUserValues = z.input<typeof createUserSchema>
export type ResetUserPasswordValues = z.input<typeof resetUserPasswordSchema>

export const updateUserSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Nama minimal 2 karakter.")
      .max(120, "Nama maksimal 120 karakter."),
    email: z
      .string()
      .trim()
      .max(255, "Email terlalu panjang.")
      .refine(
        (value) => value === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
        "Format email tidak valid."
      ),
    phone: z
      .string()
      .trim()
      .refine(
        (value) => value === "" || /^\+?[0-9]{8,15}$/.test(value),
        "Nomor telepon harus 8-15 digit angka."
      ),
  })
  .refine((data) => data.email !== "" || data.phone !== "", {
    message: "Email atau nomor telepon wajib diisi.",
    path: ["email"],
  })

export type UpdateUserValues = z.input<typeof updateUserSchema>
