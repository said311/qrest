import { createClient } from "@supabase/supabase-js";

// Project URL — без "/rest/v1/" на конце, supabase-js сам достраивает нужные пути.
const SUPABASE_URL = "https://wjxbwttoaghktxlzpvch.supabase.co";

// Publishable (anon) ключ — безопасен для клиентского кода, ограничен RLS-политиками.
const SUPABASE_ANON_KEY = "sb_publishable_kzhrKYjz6QMi2Q3INZ4RCg_0JD63Jhb";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
