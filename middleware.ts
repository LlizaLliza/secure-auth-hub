import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/middleware'
import { rateLimit, RATE_LIMIT_CONFIG, type RateLimitedRoute } from '@/lib/rate-limit'

/**
 * Middleware untuk proteksi route berbasis autentikasi dan role.
 * 
 * Alur kerja:
 * 1. Rate limiting pada halaman auth (brute-force protection)
 * 2. Refresh session Supabase (agar token tidak expired)
 * 3. Cek status autentikasi user
 * 4. Redirect user yang belum login menjauh dari halaman terproteksi
 * 5. Redirect user yang sudah login menjauh dari halaman auth (login/register)
 * 6. Cek role dari tabel `profiles` untuk halaman admin
 * 
 * Keamanan:
 * - Rate limiting mencegah brute-force attack pada endpoint autentikasi
 * - Proteksi terjadi di SERVER sebelum halaman dikirim ke browser
 * - Tidak ada "flash of unauthorized content" karena redirect terjadi sebelum render
 * - Session token di-refresh otomatis untuk mencegah expired token
 */
export async function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl

    // ------------------------------------------------------------------
    // 1. Rate Limiting — Proteksi brute-force pada halaman autentikasi
    //
    //    Hanya diterapkan pada POST request (form submission) ke halaman
    //    auth. GET request (menampilkan halaman) tidak di-rate-limit
    //    agar user tetap bisa melihat form login/register.
    //
    //    Identifikasi menggunakan IP address dari header x-forwarded-for
    //    (standar di Vercel/reverse proxy) atau fallback ke 'anonymous'.
    // ------------------------------------------------------------------
    const routeName = pathname.replace('/', '') as RateLimitedRoute
    
    if (routeName in RATE_LIMIT_CONFIG) {
        const config = RATE_LIMIT_CONFIG[routeName]
        const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'anonymous'
        const identifier = `${routeName}:${ip}`

        const { success, remaining, resetIn } = rateLimit(
            identifier,
            config.limit,
            config.windowMs
        )

        if (!success) {
            // Kembalikan response 429 Too Many Requests
            // dengan informasi kapan user bisa mencoba lagi
            return new NextResponse(
                JSON.stringify({
                    error: 'Terlalu banyak percobaan. Silakan coba lagi nanti.',
                    retryAfter: resetIn,
                }),
                {
                    status: 429,
                    headers: {
                        'Content-Type': 'application/json',
                        'Retry-After': String(resetIn),
                        'X-RateLimit-Limit': String(config.limit),
                        'X-RateLimit-Remaining': '0',
                        'X-RateLimit-Reset': String(resetIn),
                    },
                }
            )
        }

        // Tambahkan header rate limit info ke response nanti
        // agar client bisa mengetahui sisa kuota
        request.headers.set('X-RateLimit-Remaining', String(remaining))
    }

    // ------------------------------------------------------------------
    // 2. Buat Supabase client dan ambil data user
    //    Menggunakan getUser() bukan getSession() karena getUser() melakukan
    //    validasi ke Supabase Auth server, sedangkan getSession() hanya
    //    membaca JWT lokal yang bisa di-tamper.
    // ------------------------------------------------------------------
    const { supabase, response } = await createClient(request)

    const {
        data: { user },
    } = await supabase.auth.getUser()

    // ------------------------------------------------------------------
    // 3. Proteksi halaman terproteksi: redirect ke /login jika belum login
    // ------------------------------------------------------------------
    const isProtectedRoute =
        pathname.startsWith('/admin') || pathname.startsWith('/user')

    if (!user && isProtectedRoute) {
        const url = request.nextUrl.clone()
        url.pathname = '/login'
        return NextResponse.redirect(url)
    }

    // ------------------------------------------------------------------
    // 4. Redirect user yang sudah login menjauh dari halaman auth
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
    // 5. Proteksi role-based: hanya admin yang boleh akses /admin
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
    // 6. Lanjutkan request jika semua pengecekan lolos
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
