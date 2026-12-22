import { createServerClient as createSupaServerClient, createBrowserClient as createSupaBrowserClient } from '@supabase/ssr'

type Database = any

const emptyCookies = { getAll: () => [], setAll: () => {} } as any

export const createServerClient = () => {
  return createSupaServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: emptyCookies }
  )
}

// Module-level singleton for browser client
let browserClient: ReturnType<typeof createSupaBrowserClient<Database>> | null = null

export const createBrowserClient = () => {
  if (!browserClient) {
    browserClient = createSupaBrowserClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
  }
  return browserClient
}
