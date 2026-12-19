// Brings in a ready-made tool (from Supabase, our online database service) that lets this app connect to it
import { createClient } from '@supabase/supabase-js'

// The database address and its public access key, read from .env.local rather than written here.
// The key is safe to ship to the browser: the real security is the row-level security rules in the database.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// If either setting is missing, createClient would crash before anything appears on screen.
// Instead, describe the problem so main.jsx can show it.
const missing = [
  !supabaseUrl && 'VITE_SUPABASE_URL',
  !supabaseAnonKey && 'VITE_SUPABASE_ANON_KEY',
].filter(Boolean)

export const configError = missing.length
  ? `Missing ${missing.join(' and ')}. Copy .env.example to .env.local, fill it in, and restart the dev server.`
  : null

// One shared connection for logins and data. Null only when configError is set,
// in which case the app is never rendered.
export const supabase = configError
  ? null
  : createClient(supabaseUrl, supabaseAnonKey)
