import { createBrowserClient } from '@supabase/ssr'

/**
 * Supabase client for use in Client Components (the browser).
 * Safe to call repeatedly - each call returns a lightweight client
 * bound to the same browser session.
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
  )
}
