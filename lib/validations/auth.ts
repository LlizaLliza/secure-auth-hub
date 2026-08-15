import * as z from "zod";

export const registerSchema = z.object({
    email: z.string().email({ message: "Format email tidak valid" }),
    password: z
        .string()
        .min(8, { message: "Password minimal harus 8 karakter" })
        .regex(/[A-Z]/, { message: "Password harus mengandung minimal satu huruf kapital" })
        .regex(/[0-9]/, { message: "Password harus mengandung minimal satu angka" }),
    confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
    message: "Konfirmasi password tidak cocok dengan password",
    path: ["confirmPassword"],   
});

export const loginSchema = z.object({
    email: z.string().email({ message: "Format email tidak valid" }),
    password: z.string().min(1, { message: "Password wajib diisi" }),
});
