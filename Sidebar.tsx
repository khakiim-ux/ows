'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabaseClient'

const links = [
  { href: '/dashboard', label: 'Tableau de bord' },
  { href: '/dashboard/planning', label: 'Planning' },
  { href: '/dashboard/taches', label: 'Tâches' },
  { href: '/dashboard/vehicules', label: 'Véhicules' },
  { href: '/dashboard/entretien', label: 'Entretien' },
  { href: '/dashboard/chauffeurs', label: 'Chauffeurs' },
  { href: '/dashboard/tournees', label: 'Tournées' },
  { href: '/dashboard/conges', label: 'Congés' },
  { href: '/dashboard/communications', label: 'Communications' },
  { href: '/dashboard/bilans', label: 'Bilans' },
  { href: '/dashboard/signalements', label: 'Signalements' },
  { href: '/dashboard/chat', label: 'Messages' },
  { href: '/dashboard/societe', label: 'Société' },
]

const externalLinks = [
  { label: 'Mobilic', url: 'https://mobilic.beta.gouv.fr/login' },
  { label: 'WhatsApp', url: 'https://web.whatsapp.com' },
  { label: 'Chronopost', url: 'https://auth.chronopost.fr/?url=aHR0cDovL3BvcnRhaWxzZXJ2aWNlLmNocm9ub3Bvc3QuZnIvcG9ydGFpbFNlcnZpY2UvcG9ydGFpbD9yZWRpcmVjdGlvbkFwcGxpY2F0aW9uPXBvc3QmaWRBcHBsaWNhdGlvbj1DQVQrLStDb250ciVDMyVCNGxlK3RvdXJuJUMzJUE5ZXMrRGlzdHJpX0tIQURBUg==' },
  { label: 'Andco', url: 'https://app.andcotransport.com/login' },
  { label: 'Qonto', url: 'https://qonto.com/fr' },
  { label: 'Pennylane', url: 'https://app.pennylane.com/auth/login' },
  { label: 'Net Entreprises', url: 'https://www.net-entreprises.fr/' },
]

export default function Sidebar({ userName }: { userName?: string }) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <aside className="w-56 shrink-0 bg-ows-bordeaux text-white min-h-screen flex flex-col">
      <div className="px-5 py-5 border-b border-white/10">
        <div className="font-bold tracking-wide">OWS</div>
        <div className="text-[10px] text-white/60 uppercase">Gestion de flotte</div>
      </div>
      <nav className="flex-1 px-2 py-3 overflow-y-auto">
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`block px-3 py-2 rounded-md text-sm mb-1 ${
              pathname === l.href ? 'bg-ows-red font-semibold' : 'text-white/80 hover:bg-white/10'
            }`}
          >
            {l.label}
          </Link>
        ))}
        <div className="text-[10px] uppercase text-white/40 px-3 pt-4 pb-1">Outils externes</div>
        {externalLinks.map((l) => (
          <a key={l.label} href={l.url} target="_blank" rel="noreferrer"
            className="flex justify-between px-3 py-2 rounded-md text-sm mb-1 text-white/80 hover:bg-white/10">
            {l.label} <span className="text-white/40">↗</span>
          </a>
        ))}
      </nav>
      <div className="px-4 py-4 border-t border-white/10 text-sm">
        <div className="font-semibold">{userName || '...'}</div>
        <button onClick={handleLogout} className="text-white/60 text-xs mt-1">
          Déconnexion
        </button>
      </div>
    </aside>
  )
}
