import { createBrowserClient } from '@supabase/ssr'

// Ces deux valeurs viennent de votre projet Supabase (gratuit) :
// Réglages > API dans le tableau de bord Supabase.
// Elles sont publiques côté navigateur (c'est normal et sans danger),
// la sécurité réelle est assurée par les règles RLS définies dans schema.sql.
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
