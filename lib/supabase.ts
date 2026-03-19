import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://sabrkccgwfllfweslefu.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY || 'sb_publishable_4FiFUWlsgrEB-29C1rnS7A_T0WYJj0H';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
