/**
 * Rate Limiter sederhana berbasis in-memory untuk proteksi brute-force.
 *
 * Cara kerja:
 * - Setiap IP address yang mengakses endpoint yang dilindungi dicatat
 *   jumlah request-nya dalam jendela waktu tertentu (window).
 * - Jika jumlah request melebihi batas (limit), request selanjutnya
 *   akan ditolak dengan status 429 (Too Many Requests).
 * - Setelah jendela waktu habis, counter di-reset otomatis.
 *
 * Supabase Auth juga memiliki built-in rate limiting di
 * level API mereka sebagai lapisan proteksi tambahan.
 */

interface RateLimitEntry {
    count: number
    resetTime: number
}

// Penyimpanan in-memory untuk tracking request per IP
const rateLimitMap = new Map<string, RateLimitEntry>()

// Bersihkan entry yang sudah expired setiap 60 detik
// untuk mencegah memory leak pada long-running instances
const CLEANUP_INTERVAL = 60 * 1000 // 60 detik

let lastCleanup = Date.now()

function cleanupExpiredEntries() {
    const now = Date.now()

    // Hanya jalankan cleanup jika sudah lewat interval
    if (now - lastCleanup < CLEANUP_INTERVAL) return
    lastCleanup = now

    for (const [key, entry] of rateLimitMap.entries()) {
        if (now > entry.resetTime) {
            rateLimitMap.delete(key)
        }
    }
}

/**
 * Cek apakah request dari IP tertentu masih dalam batas rate limit.
 *
 * @param identifier - Identifikasi unik (biasanya IP address + route)
 * @param limit      - Jumlah maksimum request yang diizinkan dalam window
 * @param windowMs   - Durasi window dalam milidetik
 *
 * @returns Object berisi:
 *   - success: true jika request diizinkan, false jika sudah melebihi limit
 *   - remaining: sisa jumlah request yang diizinkan
 *   - resetIn: waktu (dalam detik) hingga counter di-reset
 */
export function rateLimit(
    identifier: string,
    limit: number,
    windowMs: number
): { success: boolean; remaining: number; resetIn: number } {
    // Bersihkan entry expired secara periodik
    cleanupExpiredEntries()

    const now = Date.now()
    const entry = rateLimitMap.get(identifier)

    // Jika belum ada entry atau sudah expired, buat entry baru
    if (!entry || now > entry.resetTime) {
        rateLimitMap.set(identifier, {
            count: 1,
            resetTime: now + windowMs,
        })
        return {
            success: true,
            remaining: limit - 1,
            resetIn: Math.ceil(windowMs / 1000),
        }
    }

    // Increment counter
    entry.count++

    // Cek apakah sudah melebihi limit
    if (entry.count > limit) {
        return {
            success: false,
            remaining: 0,
            resetIn: Math.ceil((entry.resetTime - now) / 1000),
        }
    }

    return {
        success: true,
        remaining: limit - entry.count,
        resetIn: Math.ceil((entry.resetTime - now) / 1000),
    }
}

// --------------------------------------------------------------------------
// Konfigurasi rate limit per endpoint
//
// Endpoint login dan forgot-password memiliki limit yang lebih ketat
// karena paling rentan terhadap brute-force attack.
// --------------------------------------------------------------------------
export const RATE_LIMIT_CONFIG = {
    // Login: 5 percobaan per 15 menit per IP
    // Limit ketat karena ini target utama brute-force
    login: { limit: 5, windowMs: 15 * 60 * 1000 },

    // Register: 3 percobaan per 15 menit per IP
    // Limit ketat untuk mencegah spam pembuatan akun
    register: { limit: 3, windowMs: 15 * 60 * 1000 },

    // Forgot password: 3 percobaan per 15 menit per IP
    // Limit ketat untuk mencegah email spam/abuse
    'forgot-password': { limit: 3, windowMs: 15 * 60 * 1000 },
} as const

export type RateLimitedRoute = keyof typeof RATE_LIMIT_CONFIG
