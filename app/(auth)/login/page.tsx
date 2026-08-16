'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { loginSchema } from '@/lib/validations/auth'
import { createClient } from '@/lib/supabase/client'
import { useState } from 'react'

export default function LoginPage() {
    const [loading, setLoading] = useState(false)
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)
    
    const supabase = createClient()

    const { register, handleSubmit, formState: { errors } } = useForm({
        resolver: zodResolver(loginSchema)
    })

    const onSubmit = async (data: any) => {
        setLoading(true)
        setMessage(null)

        try {
        const { error, data: authData } = await supabase.auth.signInWithPassword({
            email: data.email,
            password: data.password,
        })
      
        if (error) {
            setMessage({ type: 'error', text: 'Email atau password salah. Silakan coba lagi.' })
        } else {
            setMessage({ type: 'success', text: 'Login berhasil! Mengalihkan...' })
            
            // Ambil data role secara real-time dari tabel profiles untuk pengalihan awal
            const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', authData.user?.id)
            .single()

            // Alihkan halaman berdasarkan role-nya
            if (profile?.role === 'admin') {
                window.location.href = '/admin'
            } else {
                window.location.href = '/user'
            }
        }
    } catch (err) {
        setMessage({ type: 'error', text: 'Terjadi kesalahan sistem internal.' })
    } finally {
        setLoading(false)
    }
  }

    return (
        <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
            <div className="w-full max-w-md space-y-6 rounded-xl bg-white p-8 shadow-lg border border-gray-100">
                <div className="text-center">
                    <h2 className="text-3xl font-extrabold text-gray-900">Selamat Datang</h2>
                    <p className="mt-2 text-sm text-gray-600">Silakan masuk ke akun SecureHub Anda</p>
                </div>

                {message && (
                    <div className={`p-3 rounded-lg text-sm font-medium ${
                        message.type === 'success' ? 'bg-green-50 text-green-800 border border-green-200' : 'bg-red-50 text-red-800 border border-red-200'
                    }`}>
                        {message.text}
                    </div>
                )}

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Alamat Email</label>
                        <input 
                            type="email"
                            {...register('email')} 
                            className={`mt-1 w-full rounded-md border p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                                errors.email ? 'border-red-400 focus:ring-red-500' : 'border-gray-300'
                            }`} 
                            placeholder="nama@email.com"
                        />
                        {errors.email && <p className="mt-1 text-xs text-red-500 font-medium">{errors.email.message as string}</p>}
                    </div>

                    <div>
                        <div className="flex items-center justify-between">
                            <label className="block text-sm font-medium text-gray-700">Password</label>
                            <a href="/forgot-password" className="text-xs font-medium text-blue-600 hover:underline">
                                Lupa password?
                            </a>
                        </div>
                        <input 
                            type="password" 
                            {...register('password')} 
                            className={`mt-1 w-full rounded-md border p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                                errors.password ? 'border-red-400 focus:ring-red-500' : 'border-gray-300'
                            }`}
                            placeholder="••••••••"
                        />
                        {errors.password && <p className="mt-1 text-xs text-red-500 font-medium">{errors.password.message as string}</p>}
                    </div>

                    <button 
                        type="submit"
                        disabled={loading} 
                        className="w-full rounded-md bg-blue-600 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-colors"
                    >
                        {loading ? 'Memverifikasi...' : 'Masuk'}
                    </button>
                </form>

                <div className="text-center text-sm text-gray-600">
                    Belum punya akun?{' '}
                    <a href="/register" className="font-medium text-blue-600 hover:underline">
                        Daftar di sini
                    </a>
                </div>
            </div>
        </div>
    )
}
