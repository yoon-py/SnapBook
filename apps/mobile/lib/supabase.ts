import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const storageBucket =
  process.env.EXPO_PUBLIC_SUPABASE_STORAGE_BUCKET ?? "shortbook-assets";

export const hasMobileSupabaseConfig = Boolean(
  supabaseUrl && supabaseAnonKey
);

export const mobileSupabase = hasMobileSupabaseConfig
  ? createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    })
  : null;

export const mobileStoragePublicBase =
  supabaseUrl && storageBucket
    ? `${supabaseUrl.replace(/\/+$/, "")}/storage/v1/object/public/${storageBucket}`
    : null;
