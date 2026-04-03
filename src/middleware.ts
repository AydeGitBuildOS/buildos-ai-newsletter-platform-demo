import { NextRequest, NextResponse } from 'next/server'
import { createServerClient, type CookieOptions } from '@supabase/ssr'

/**
 * Route classification
 * - PUBLIC_ROUTES: always accessible, no auth required
 * - AUTH_ROUTES: login/signup pages — redirect to /app/dashboard if already authed
 * - PROTECTED_PREFIX: any route under this prefix requires a valid session
 */
const PUBLIC_ROUTES: string[] = [
  '/',
  '/about',
  '/pricing',
  '/terms',
  '/privacy',
]

const AUTH_ROUTES: string[] = [
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
]

const PROTECTED_PREFIXES: string[] = [
  '/app',
  '/dashboard',
  '/settings',
  '/api/protected',
]

// API routes that require auth but should return JSON 401 instead of redirect
const PROTECTED_API_PREFIXES: string[] = [
  '/api/protected',
]

function isPublicRoute(pathname: string): boolean {
  return PUBLIC_ROUTES.some((route) => pathname === route)
}

function isAuthRoute(pathname: string): boolean {
  return AUTH_ROUTES.some((route) => pathname.startsWith(route))
}

function isProtectedRoute(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix))
}

function isProtectedApiRoute(pathname: string): boolean {
  return PROTECTED_API_PREFIXES.some((prefix) => pathname.startsWith(prefix))
}

export async function middleware(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl

  // ── 1. Build a mutable response so we can forward refreshed cookies ──────
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

  // ── 2. Instantiate Supabase SSR client (reads + writes cookies) ───────────
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value
        },
        set(name: string, value: string, options: CookieOptions) {
          // Write to both the request (for downstream handlers) and response
          request.cookies.set({ name, value, ...options })
          response = NextResponse.next({
            request: { headers: request.headers },
          })
          response.cookies.set({ name, value, ...options })
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({ name, value: '', ...options })
          response = NextResponse.next({
            request: { headers: request.headers },
          })
          response.cookies.set({ name, value: '', ...options })
        },
      },
    }
  )

  // ── 3. Refresh session — this silently rotates tokens when needed ─────────
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession()

  const isAuthenticated = !sessionError && session !== null

  // ── 4. Static assets / Next.js internals — always pass through ────────────
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon') ||
    pathname.match(/\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|woff2?)$/)
  ) {
    return response
  }

  // ── 5. Protected API routes → 401 JSON (no redirect) ─────────────────────
  if (isProtectedApiRoute(pathname)) {
    if (!isAuthenticated) {
      return NextResponse.json(
        {
          error: 'Unauthorized. A valid session is required to access this resource.',
        },
        { status: 401 }
      )
    }
    // Attach user id header for downstream route handlers
    response.headers.set('x-user-id', session!.user.id)
    return response
  }

  // ── 6. Protected page routes → redirect to /login ────────────────────────
  if (isProtectedRoute(pathname) && !isAuthenticated) {
    const loginUrl = new URL('/login', request.url)
    // Preserve the intended destination so we can redirect back after login
    loginUrl.searchParams.set('returnTo', pathname)
    return NextResponse.redirect(loginUrl)
  }

  // ── 7. Auth routes (login/signup) → redirect authed users to dashboard ────
  if (isAuthRoute(pathname) && isAuthenticated) {
    const returnTo = request.nextUrl.searchParams.get('returnTo')
    const destination =
      returnTo && returnTo.startsWith('/') ? returnTo : '/app/dashboard'
    return NextResponse.redirect(new URL(destination, request.url))
  }

  // ── 8. All other routes — pass through with refreshed session cookies ─────
  if (isAuthenticated) {
    response.headers.set('x-user-id', session!.user.id)
  }

  return response
}

export const config = {
  /*
   * Match every route EXCEPT:
   * - Next.js internals (_next/static, _next/image)
   * - Static files with common extensions
   *
   * Using a negative lookahead keeps the matcher lean and avoids running
   * the middleware on assets that never need auth checks.
   */
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
}
