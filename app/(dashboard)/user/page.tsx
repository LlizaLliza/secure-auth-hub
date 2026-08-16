'use client'

import { createClient } from '@/lib/supabase/client'

export default function UserDashboard() {
    const supabase = createClient()

    const handleLogout = async () => {
        await supabase.auth.signOut()
        window.location.href = '/login'
    }

    return (
        <div className="min-h-screen bg-gray-100 p-6">
            <div className="max-w-4xl mx-auto bg-white rounded-xl p-8 shadow-md border-t-4 border-blue-600">
                <div className="flex justify-between items-center mb-6">
                    <h1 className="text-3xl font-bold text-gray-900">🔵 Dashboard Pengguna</h1>
                    <button 
                        onClick={handleLogout}
                        className="px-4 py-2 bg-gray-800 text-white rounded-md text-sm hover:bg-gray-900"
                    >
                        Keluar (Logout)
                    </button>
                </div>
                <p className="text-gray-700">Selamat datang di SecureHub. Ini adalah halaman dashboard standard untuk user umum.</p>
            </div>
        </div>
    )
}
