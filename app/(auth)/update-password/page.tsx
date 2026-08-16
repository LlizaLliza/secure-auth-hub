'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { createClient } from '@/lib/supabase/client'
import { useState, useEffect } from 'react'
import * as z from 'zod'

const updatePasswordSchema = z.object({
	password: z.string()
		.min(8, { message: 'Password minimal 8 karakter' })
		.regex(/[A-Z]/, { message: 'Wajib ada satu huruf kapital' })
		.regex(/[0-9]/, { message: 'Wajib ada satu angka' }),
	confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
	message: 'Password tidak cocok',
	path: ['confirmPassword'],
})

export default function UpdatePasswordPage() {
	const [loading, setLoading] = useState(false)
	const [message, setMessage] = useState<{
		type: 'success' | 'error'
		text: string
	} | null>(null)

	const supabase = createClient()

	const {
		register,
		handleSubmit,
		formState: { errors },
	} = useForm({
		resolver: zodResolver(updatePasswordSchema),
	})

	const onSubmit = async (data: any) => {
		setLoading(true)
		setMessage(null)

		try {
			// 1. Update password di Supabase
			const { error } = await supabase.auth.updateUser({
				password: data.password,
			})

			if (error) {
				setMessage({
					type: 'error',
					text: 'Gagal memperbarui password. Link mungkin kedaluwarsa.',
				})
			} else {
				setMessage({
					type: 'success',
					text: 'Password berhasil diperbarui! Mengalihkan ke halaman login...',
				})

				// 2. Logout paksa untuk menghapus sesi aktif
				// agar Middleware tidak mengarahkan user kembali ke dashboard
				await supabase.auth.signOut()

				// 3. Alihkan ke halaman login setelah 3 detik
				setTimeout(() => {
					window.location.href = '/login'
				}, 3000)
			}
		} catch (err) {
			setMessage({
				type: 'error',
				text: 'Terjadi kesalahan internal.',
			})
		} finally {
			setLoading(false)
		}
	}

	return (
		<div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
			<div className="w-full max-w-md space-y-6 rounded-xl border border-gray-100 bg-white p-8 shadow-lg">
				<div className="text-center">
					<h2 className="text-3xl font-extrabold text-gray-900">
						Ubah Password Baru
					</h2>

					<p className="mt-2 text-sm text-gray-600">
						Silakan masukkan password baru Anda yang aman
					</p>
				</div>

				{message && (
					<div
						className={`rounded-lg p-3 text-sm font-medium ${
							message.type === 'success'
								? 'border border-green-200 bg-green-50 text-green-800'
								: 'border border-red-200 bg-red-50 text-red-800'
						}`}
					>
						{message.text}
					</div>
				)}

				<form
					onSubmit={handleSubmit(onSubmit)}
					className="space-y-4"
				>
					<div>
						<label className="block text-sm font-medium text-gray-700">
							Password Baru
						</label>

						<input
							type="password"
							{...register('password')}
							className="mt-1 w-full rounded-md border border-gray-300 p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
							placeholder="••••••••"
						/>

						{errors.password && (
							<p className="mt-1 text-xs font-medium text-red-500">
								{errors.password.message as string}
							</p>
						)}
					</div>

					<div>
						<label className="block text-sm font-medium text-gray-700">
							Konfirmasi Password Baru
						</label>

						<input
							type="password"
							{...register('confirmPassword')}
							className="mt-1 w-full rounded-md border border-gray-300 p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
							placeholder="••••••••"
						/>

						{errors.confirmPassword && (
							<p className="mt-1 text-xs font-medium text-red-500">
								{errors.confirmPassword.message as string}
							</p>
						)}
					</div>

					<button
						type="submit"
						disabled={loading}
						className="w-full rounded-md bg-blue-600 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
					>
						{loading ? 'Menyimpan...' : 'Perbarui Password'}
					</button>
				</form>
			</div>
		</div>
	)
}