import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/middleware'

/**
 * Middleware untuk proteksi route berbasis autentikasi dan role.
 * 
 * Alur kerja:
 * 1. Refresh session Supabase (agar token tidak expired)
 * 2. Cek status autentikasi user
 * 3. Redirect user yang belum login menjauh dari halaman terproteksi
 * 4. Redirect user yang sudah login menjauh dari halaman auth (login/register)
 * 5. Cek role dari tabel `profiles` untuk halaman admin
 * 
 * Keamanan:
 * - Proteksi terjadi di SERVER sebelum halaman dikirim ke browser
 * - Tidak ada "flash of unauthorized content" karena redirect terjadi sebelum render
 * - Session token di-refresh otomatis untuk mencegah expired token
 */
export async function middleware(request: NextRequest) {
    const { supabase, response } = await createClient(request)
    const { pathname } = request.nextUrl

    // ------------------------------------------------------------------
    // 1. Ambil data user dari session (sekaligus me-refresh token jika perlu)
    //    Menggunakan getUser() bukan getSession() karena getUser() melakukan
    //    validasi ke Supabase Auth server, sedangkan getSession() hanya
    //    membaca JWT lokal yang bisa di-tamper.
    // ------------------------------------------------------------------
    const {
        data: { user },
    } = await supabase.auth.getUser()

    // ------------------------------------------------------------------
    // 2. Proteksi halaman terproteksi: redirect ke /login jika belum login
    // ------------------------------------------------------------------
    const isProtectedRoute =
        pathname.startsWith('/admin') || pathname.startsWith('/user')

    if (!user && isProtectedRoute) {
        const url = request.nextUrl.clone()
        url.pathname = '/login'
        return NextResponse.redirect(url)
    }

    // ------------------------------------------------------------------
    // 3. Redirect user yang sudah login menjauh dari halaman auth
    //    Mencegah user yang sudah login mengakses /login atau /register
    // ------------------------------------------------------------------
    const isAuthRoute =
        pathname === '/login' ||
        pathname === '/register' ||
        pathname === '/forgot-password'

    if (user && isAuthRoute) {
        // Ambil role untuk menentukan kemana harus redirect
        const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .single()

        const url = request.nextUrl.clone()
        url.pathname = profile?.role === 'admin' ? '/admin' : '/user'
        return NextResponse.redirect(url)
    }

    // ------------------------------------------------------------------
    // 4. Proteksi role-based: hanya admin yang boleh akses /admin
    //    Ini adalah pertahanan SERVER-SIDE yang tidak bisa di-bypass
    //    dari browser/DevTools, berbeda dengan cek di useEffect.
    // ------------------------------------------------------------------
    if (user && pathname.startsWith('/admin')) {
        const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .single()

        if (profile?.role !== 'admin') {
            const url = request.nextUrl.clone()
            url.pathname = '/user'
            return NextResponse.redirect(url)
        }
    }

    // ------------------------------------------------------------------
    // 5. Lanjutkan request jika semua pengecekan lolos
    //    Response yang dikembalikan sudah berisi cookies yang di-refresh
    // ------------------------------------------------------------------
    return response
}

// --------------------------------------------------------------------------
// Matcher: mendefinisikan route mana saja yang harus melewati middleware.
// --------------------------------------------------------------------------
export const config = {
    matcher: [
        '/admin/:path*',
        '/user/:path*',
        '/login',
        '/register',
        '/forgot-password',
        '/update-password',
    ],
}
