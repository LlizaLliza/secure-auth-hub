# 🔐 SecureAuth Hub

Aplikasi web autentikasi dan otorisasi berbasis **role** (Role-Based Access Control) yang dibangun menggunakan Next.js dan Supabase Auth. Proyek ini mendemonstrasikan implementasi sistem keamanan multi-layer untuk proteksi halaman berdasarkan peran pengguna (user & admin).

🔗 **Live Demo**: [https://secure-auth-hub.vercel.app](https://secure-auth-hub.vercel.app)  
📦 **Repository**: [https://github.com/LlizaLliza/secure-auth-hub](https://github.com/LlizaLliza/secure-auth-hub)

---

## 📋 Daftar Isi

- [Fitur Utama](#-fitur-utama)
- [Tech Stack](#-tech-stack)
- [Arsitektur & Struktur Proyek](#-arsitektur--struktur-proyek)
- [Penjelasan Keamanan](#-penjelasan-keamanan)
- [Cara Menjalankan Lokal](#-cara-menjalankan-lokal)
- [Akun Demo](#-akun-demo)
- [Keputusan Teknis](#-keputusan-teknis)

---

## ✨ Fitur Utama

| Fitur | Deskripsi |
|-------|-----------|
| **Registrasi** | Pendaftaran dengan email & password, termasuk validasi kekuatan password |
| **Login** | Autentikasi menggunakan email & password via Supabase Auth |
| **Logout** | Menghapus session dan redirect ke halaman login |
| **Lupa Password** | Kirim email reset password ke alamat email terdaftar |
| **Reset Password** | Halaman update password baru setelah klik link dari email |
| **Role-Based Access** | Dua peran: `user` dan `admin`, dengan halaman dashboard terpisah |
| **Proteksi Route** | Middleware server-side + client-side guard untuk proteksi berlapis |
| **Validasi Input** | Validasi form menggunakan Zod schema + React Hook Form |

---

## 🛠 Tech Stack

| Teknologi | Kegunaan |
|-----------|----------|
| [Next.js 16](https://nextjs.org/) | Framework React full-stack (App Router) |
| [React 19](https://react.dev/) | Library UI |
| [TypeScript](https://www.typescriptlang.org/) | Type safety |
| [Supabase](https://supabase.com/) | Backend-as-a-Service (Auth + Database) |
| [@supabase/ssr](https://github.com/supabase/ssr) | Server-side Supabase client untuk Next.js |
| [Zod](https://zod.dev/) | Schema validation |
| [React Hook Form](https://react-hook-form.com/) | Form state management |
| [Tailwind CSS 4](https://tailwindcss.com/) | Utility-first CSS |
| [Vercel](https://vercel.com/) | Deployment & hosting |

---

## 📁 Arsitektur & Struktur Proyek

```
secure-auth-hub/
├── app/
│   ├── (auth)/                         # Route group — halaman autentikasi
│   │   ├── login/page.tsx              # Halaman login
│   │   ├── register/page.tsx           # Halaman registrasi
│   │   ├── forgot-password/page.tsx    # Halaman lupa password
│   │   └── update-password/page.tsx    # Halaman reset password baru
│   │
│   ├── (dashboard)/                    # Route group — halaman terproteksi
│   │   ├── admin/page.tsx              # Dashboard admin (role: admin)
│   │   └── user/page.tsx               # Dashboard user (role: user)
│   │
│   ├── auth/
│   │   └── callback/route.ts           # API route — PKCE code exchange
│   │
│   ├── layout.tsx                      # Root layout
│   ├── page.tsx                        # Landing page
│   └── globals.css                     # Global styles (Tailwind)
│
├── lib/
│   ├── supabase/
│   │   ├── client.ts                   # Supabase client (browser/client-side)
│   │   ├── server.ts                   # Supabase client (server-side)
│   │   └── middleware.ts               # Supabase client (middleware context)
│   │
│   └── validations/
│       └── auth.ts                     # Zod schemas untuk validasi form
│
├── middleware.ts                        # Next.js middleware — proteksi route server-side
├── next.config.ts                       # Konfigurasi Next.js
├── package.json
└── tsconfig.json
```

### Penjelasan Route Groups

- **`(auth)/`** — Mengelompokkan halaman yang berhubungan dengan autentikasi (login, register, forgot-password, update-password). Tanda kurung `()` membuat group ini tidak mempengaruhi URL path.
- **`(dashboard)/`** — Mengelompokkan halaman yang membutuhkan autentikasi (admin dashboard, user dashboard). Diproteksi oleh middleware dan client-side guard.

### Alur Autentikasi

```
User → Middleware (server-side check) → Page (client-side check) → Dashboard
                ↓ (jika belum login)
            Redirect ke /login
```

---

## 🔒 Penjelasan Keamanan

### 1. Proteksi Route Multi-Layer (Defense-in-Depth)

Proteksi halaman dilakukan dalam **dua lapisan**:

| Lapisan | Lokasi | Mekanisme | Keunggulan |
|---------|--------|-----------|------------|
| **Layer 1** | `middleware.ts` (Server) | Cek session + role **sebelum** halaman dikirim ke browser | Mencegah akses tanpa autentikasi di level server; tidak ada "flash of unauthorized content" |
| **Layer 2** | `page.tsx` (Client) | `useEffect` + `getUser()` + loading state | Fallback jika middleware di-bypass; memberikan UX loading yang baik |

### 2. Password Hashing

Password **tidak pernah disimpan dalam bentuk plain text**. Supabase Auth secara otomatis menggunakan **bcrypt** untuk hashing password sebelum menyimpannya ke database. Aplikasi tidak pernah menangani password mentah di sisi server.

### 3. Validasi Input (Client-Side)

Validasi form menggunakan **Zod** + **React Hook Form**:

- **Email**: Wajib format email yang valid
- **Password**:
  - Minimal 8 karakter
  - Wajib mengandung minimal 1 huruf kapital (A-Z)
  - Wajib mengandung minimal 1 angka (0-9)
- **Konfirmasi Password**: Harus cocok dengan field password

### 4. Pencegahan User Enumeration

- **Forgot Password**: Selalu menampilkan pesan sukses ("Jika email terdaftar, instruksi reset password telah dikirim") — terlepas apakah email benar-benar terdaftar atau tidak. Ini mencegah attacker mengetahui email mana yang terdaftar di sistem.
- **Login**: Pesan error menggunakan teks generik ("Email atau password salah") tanpa membedakan apakah email atau password yang salah.

### 5. Secure Session Management

- Menggunakan `getUser()` (bukan `getSession()`) untuk validasi — `getUser()` memverifikasi token ke Supabase Auth server, sedangkan `getSession()` hanya membaca JWT lokal yang berpotensi di-tamper.
- Session token di-refresh otomatis melalui middleware menggunakan `@supabase/ssr`.
- Cookie dikelola secara server-side melalui `request.cookies` dan `response.cookies`.

### 6. PKCE (Proof Key for Code Exchange)

Auth callback (`/auth/callback`) menggunakan PKCE flow untuk menukar authorization code menjadi session token secara aman, mencegah code interception attack.

### 7. Environment Variables

File `.env.local` berisi kredensial Supabase dan **tidak di-commit ke Git** (tercantum di `.gitignore`). Variabel yang digunakan:

```
NEXT_PUBLIC_SUPABASE_URL=<supabase-project-url>
NEXT_PUBLIC_SUPABASE_ANON_KEY=<supabase-anon-key>
```

### 8. Rate Limiting (Brute-Force Protection)

Proteksi brute-force diterapkan dalam **dua lapisan**:

**Lapisan 1 — Application-Level (middleware.ts + lib/rate-limit.ts)**

Rate limiter in-memory yang terintegrasi di Next.js middleware, diterapkan pada setiap request ke halaman autentikasi:

| Endpoint | Limit | Window | Tujuan |
|----------|-------|--------|--------|
| `/login` | 30 request | 1 menit | Mencegah brute-force password & bot abuse |
| `/register` | 20 request | 1 menit | Mencegah spam pembuatan akun |
| `/forgot-password` | 20 request | 1 menit | Mencegah email abuse |

Jika limit terlampaui, middleware mengembalikan response **HTTP 429 (Too Many Requests)** dengan header `Retry-After` yang menginformasikan kapan user bisa mencoba lagi.

> **Catatan:** Rate limiter ini menggunakan penyimpanan in-memory (Map). Pada deployment serverless seperti Vercel, setiap instance memiliki memori terpisah. Untuk production yang lebih robust, disarankan menggunakan solusi berbasis external store seperti [Upstash Redis](https://upstash.com/).

**Lapisan 2 — Supabase Built-in Rate Limiting**

Supabase Auth juga memiliki rate limiting internal pada level API mereka sebagai lapisan proteksi tambahan. Ini bekerja secara transparan tanpa konfigurasi tambahan.

---

## 🚀 Cara Menjalankan Lokal

### Prasyarat

- [Node.js](https://nodejs.org/) v18 atau lebih baru
- [npm](https://www.npmjs.com/) atau package manager lainnya
- Akun [Supabase](https://supabase.com/) (gratis)

### Langkah-langkah

1. **Clone repository**

   ```bash
   git clone https://github.com/LlizaLliza/secure-auth-hub.git
   cd secure-auth-hub
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Setup Supabase**

   - Buat project baru di [Supabase Dashboard](https://supabase.com/dashboard)
   - Buat tabel `profiles` di SQL Editor:
     ```sql
     CREATE TABLE profiles (
       id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
       role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
       created_at TIMESTAMPTZ DEFAULT NOW()
     );

     -- Enable RLS
     ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

     -- Policy: user bisa baca profil sendiri
     CREATE POLICY "Users can read own profile"
       ON profiles FOR SELECT
       USING (auth.uid() = id);
     ```
   - Salin **Project URL** dan **Anon Key** dari Settings → API

4. **Konfigurasi environment variables**

   Buat file `.env.local` di root project:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```

5. **Jalankan development server**

   ```bash
   npm run dev
   ```

6. **Buka di browser**

   Akses [http://localhost:3000](http://localhost:3000)

---

## 👤 Akun Demo

Untuk menguji aplikasi tanpa registrasi, gunakan akun demo berikut:

| Role | Email | Password |
|------|-------|----------|
| **Admin** | `admin331@demo.com` | `PasswordAdmin123` |
| **User** | `user331@demo.com` | `PasswordUser123` |

> **Catatan**: Akun demo tersedia di deployment live ([secure-auth-hub.vercel.app](https://secure-auth-hub.vercel.app)). Untuk menjalankan secara lokal, Anda perlu membuat akun sendiri melalui halaman register atau membuat akun demo di Supabase Dashboard Anda.

---

## 💡 Keputusan Teknis

### Mengapa Supabase Auth?

- **Managed service** — tidak perlu implement hashing, session management, email verification dari nol
- **Built-in bcrypt** untuk password hashing
- **PKCE flow** untuk keamanan auth callback
- **Rate limiting bawaan** pada endpoint autentikasi
- **Row Level Security (RLS)** untuk proteksi data di level database

### Mengapa `getUser()` dan bukan `getSession()`?

`getSession()` hanya membaca JWT yang tersimpan di cookie tanpa memvalidasi ke server. JWT ini bisa di-tamper oleh pengguna. `getUser()` mengirim request ke Supabase Auth server untuk memverifikasi keabsahan token, sehingga lebih aman digunakan di middleware dan halaman terproteksi.

### Mengapa Client Component untuk Dashboard?

Dashboard menggunakan `'use client'` karena membutuhkan interaktivitas (tombol logout, state management). Proteksi utama tetap ada di middleware (server-side), sementara client-side check berfungsi sebagai lapisan keamanan tambahan (defense-in-depth).

### Mengapa Route Groups `(auth)` dan `(dashboard)`?

Route groups memungkinkan pengelompokan logis tanpa mempengaruhi URL structure. Ini memudahkan:
- Penerapan layout yang berbeda per grup di masa depan
- Organisasi kode yang lebih rapi
- Identifikasi cepat mana route yang publik vs terproteksi

---

## 📄 Lisensi

Proyek ini dibuat untuk keperluan tugas/pembelajaran.
