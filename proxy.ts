import { type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/session'

// Next.js 16 renamed the "middleware.ts" file convention to "proxy.ts"
// (same mechanism, clearer name). See:
// https://nextjs.org/docs/app/api-reference/file-conventions/proxy
export async function proxy(request: NextRequest) {
  return await updateSession(request)
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
}
