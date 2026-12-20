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

export const createBrowserClient = () => {
  return createSupaBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
