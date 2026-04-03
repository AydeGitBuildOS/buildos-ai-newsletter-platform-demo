/**
 * Browser-side Supabase client — safe for client components.
 * Uses the public anon key only.
 */
'use client'

import { createBrowserClient } from '@supabase/ssr'
import type { Database } from '@/types/supabase'
import type { SupabaseClient } from '@supabase/supabase-js'

let browserClient: SupabaseClient<Database> | null = null

export function createClientSupabaseClient(): SupabaseClient<Database> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !anonKey) {
    throw new Error(
      'Missing required environment variables: NEXT_PUBLIC_SUPABASE_URL and/or NEXT_PUBLIC_SUPABASE_ANON_KEY'
    )
  }

  if (!browserClient) {
    browserClient = createBrowserClient<Database>(supabaseUrl, anonKey)
  }

  return browserClient
}

// Alias for backward compatibility
export { createClientSupabaseClient as createClient }
