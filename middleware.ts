import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'

export async function middleware(request: NextRequest) {
    let response = NextResponse.next({
        request: {
            headers: request.headers,
        },
    })

    // 1. Inisialisasi Supabase Server Client di level middleware
    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll() {
                    return request.cookies.getAll()
                },

                setAll(cookiesToSet) {
                    cookiesToSet.forEach(({ name, value }) => {
                        request.cookies.set(name, value)
                    })

                    response = NextResponse.next({
                        request,
                    })

                    cookiesToSet.forEach(({ name, value, options }) => {
                        response.cookies.set(name, value, options)
                    })
                },
            },
        }
    )

    // 2. Ambil data user yang sedang aktif melalu session cookie aman
    const {
        data: { user },
    } = await supabase.auth.getUser()

    const { pathname } = request.nextUrl

     // 3. Logika Proteksi Halaman Dashboard
    if (pathname.startsWith('/admin') || pathname.startsWith('/user')) {
        if (!user) {
            return NextResponse.redirect(new URL('/login', request.url))
        }

        // Ambil data role dari database tabel profiles (yang kita buat via SQL Editor kemarin)
        const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .single()

        const userRole = profile?.role || 'user'

        if (pathname.startsWith('/admin') && userRole !== 'admin') {
            return NextResponse.redirect(new URL('/user', request.url))
        }
    }

    // 4. Jika sudah login, tidak boleh buka halaman login/register lagi
    if (user && (pathname === '/login' || pathname === '/register')) {
        const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .single()

        const redirectPath = profile?.role === 'admin' ? '/admin' : '/user'

        return NextResponse.redirect(new URL(redirectPath, request.url))
    }

    return response
}

export const config = {
    matcher: [
        '/admin/:path*',
        '/user/:path*',
        '/login',
        '/register',
    ],
}