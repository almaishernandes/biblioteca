import { createClient } from '@supabase/supabase-js';

// Projeto Supabase "InstitutoHernandes" (próprio do Instituto, não compartilhado
// com o Biblioteca do Altar, que usa outra conta/projeto).
// A publishable key é pública por design (protegida por Row Level Security no banco).
const SUPABASE_URL = 'https://dqvxffywraxanejqzmig.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_Y1TEeBiWfevV2qs-OFgETQ_3Czhilae';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
