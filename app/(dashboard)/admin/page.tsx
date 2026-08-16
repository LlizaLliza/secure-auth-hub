'use client'

export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/client'
import { useEffect, useState } from 'react'

export default function AdminDashboard() {
	const [loading, setLoading] = useState(true)
	const supabase = createClient()

	useEffect(() => {
		const checkAdmin = async () => {
			const {
				data: { user },
			} = await supabase.auth.getUser()

			if (!user) {
				window.location.href = '/login'
				return
			}

			const { data: profile } = await supabase
				.from('profiles')
				.select('role')
				.eq('id', user.id)
				.single()

			if (profile?.role !== 'admin') {
				window.location.href = '/user'
			} else {
				setLoading(false) // Lolos verifikasi, tampilkan Dashboard Admin
			}
		}

		checkAdmin()
	}, [])

	const handleLogout = async () => {
		await supabase.auth.signOut()
		window.location.href = '/login'
	}

	if (loading) {
		return (
			<div className="flex min-h-screen items-center justify-center bg-gray-100 text-gray-600">
				Memverifikasi Hak Akses Admin...
			</div>
		)
	}

	return (
		<div className="min-h-screen bg-gray-100 p-6">
			<div className="mx-auto max-w-4xl rounded-xl border-t-4 border-red-600 bg-white p-8 shadow-md">
				<div className="mb-6 flex items-center justify-between">
					<h1 className="text-3xl font-bold text-gray-900">
						🔴 Dashboard Admin
					</h1>

					<button
						onClick={handleLogout}
						className="rounded-md bg-gray-800 px-4 py-2 text-sm text-white hover:bg-gray-900"
					>
						Keluar (Logout)
					</button>
				</div>

				<p className="text-gray-700">
					Selamat datang, <strong>Admin</strong>. Anda sukses menembus sistem
					dan memiliki akses penuh di sini.
				</p>
			</div>
		</div>
	)
}