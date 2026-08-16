import '../styles/globals.css'

export const metadata = {
  title: 'OWS — Gestion de flotte',
  description: 'Gestion de flotte et suivi chauffeurs — OWS Premium Delivery',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  )
}
