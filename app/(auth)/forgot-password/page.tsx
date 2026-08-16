'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { createClient } from '@/lib/supabase/client'
import { useState } from 'react'
import * as z from 'zod'

const forgotSchema = z.object({
	email: z.string().email({ message: 'Format email tidak valid' }),
})

export default function ForgotPasswordPage() {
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
		resolver: zodResolver(forgotSchema),
	})

	const onSubmit = async (data: any) => {
		setLoading(true)
		setMessage(null)

		try {
			const { error } = await supabase.auth.resetPasswordForEmail(data.email, {
				redirectTo: `${window.location.origin}/update-password`,
			})

			if (error) {
				// Masking Error: Tetap beri pesan sukses walaupun email salah demi keamanan
				// Mencegah hacker tahu email mana saja yang terdaftar (User Enumeration)
				setMessage({
					type: 'success',
					text: 'Jika email terdaftar, instruksi reset password telah dikirim.',
				})
			} else {
				setMessage({
					type: 'success',
					text: 'Instruksi reset password telah dikirim ke email Anda.',
				})
			}
		} catch (err) {
			setMessage({
				type: 'error',
				text: 'Terjadi kesalahan sistem internal.',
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
						Lupa Password
					</h2>

					<p className="mt-2 text-sm text-gray-600">
						Masukkan email Anda untuk menerima link pemulihan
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
							Alamat Email
						</label>

						<input
							type="email"
							{...register('email')}
							className="mt-1 w-full rounded-md border border-gray-300 p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
							placeholder="nama@email.com"
						/>

						{errors.email && (
							<p className="mt-1 text-xs font-medium text-red-500">
								{errors.email.message as string}
							</p>
						)}
					</div>

					<button
						type="submit"
						disabled={loading}
						className="w-full rounded-md bg-blue-600 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
					>
						{loading ? 'Mengirim...' : 'Kirim Link Reset'}
					</button>
				</form>
			</div>
		</div>
	)
}