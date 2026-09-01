import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://mbsyxwvzczawkpjbyqtf.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_RKMV_hvxpM34xIRaF2blIQ_zXq-3rBh';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
