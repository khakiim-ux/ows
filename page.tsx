'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabaseClient'

type Tournee = { id: string; nom: string }
type Vehicle = { id: string; plate: string; model: string }
type Task = { id: string; label: string; done: boolean }

export default function ChauffeurApp() {
  const [userId, setUserId] = useState('')
  const [userName, setUserName] = useState('')
  const [step, setStep] = useState<'loading' | 'setup' | 'home'>('loading')
  const [tab, setTab] = useState<'jour' | 'chat' | 'conges' | 'signaler'>('jour')
  const [tournees, setTournees] = useState<Tournee[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [tourneeId, setTourneeId] = useState('')
  const [vehicleId, setVehicleId] = useState('')
  const [tasks, setTasks] = useState<Task[]>([])
  const [signalCat, setSignalCat] = useState('vehicule')
  const [signalText, setSignalText] = useState('')
  const [adminId, setAdminId] = useState('')
  const [chatMessages, setChatMessages] = useState<any[]>([])
  const [chatText, setChatText] = useState('')
  const [congeDebut, setCongeDebut] = useState('')
  const [congeFin, setCongeFin] = useState('')
  const [congeMotif, setCongeMotif] = useState('')
  const [mesConges, setMesConges] = useState<any[]>([])
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    async function init() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/login'); return }
      setUserId(session.user.id)

      const { data: profile } = await supabase.from('profiles').select('full_name, role').eq('id', session.user.id).single()
      if (!profile) { router.push('/login'); return }
      setUserName(profile.full_name)

      const [{ data: t }, { data: v }] = await Promise.all([
        supabase.from('tournees').select('id, nom').eq('active', true),
        supabase.from('vehicles').select('id, plate, model').eq('status', 'dispo'),
      ])
      setTournees(t || [])
      setVehicles(v || [])
      setStep('setup')

      // On récupère un admin pour le fil de discussion (première trouvée)
      const { data: admin } = await supabase.from('profiles').select('id').eq('role', 'admin').limit(1).single()
      if (admin) setAdminId(admin.id)
    }
    init()
  }, [])

  async function loadConges() {
    const { data } = await supabase.from('conges').select('*').eq('driver_id', userId).order('created_at', { ascending: false })
    setMesConges(data || [])
  }

  async function loadChat() {
    if (!adminId || !userId) return
    const { data } = await supabase
      .from('chat_messages')
      .select('*')
      .or(`and(sender_id.eq.${userId},receiver_id.eq.${adminId}),and(sender_id.eq.${adminId},receiver_id.eq.${userId})`)
      .order('created_at')
    setChatMessages(data || [])
  }

  useEffect(() => {
    if (step === 'home' && tab === 'chat') loadChat()
    if (step === 'home' && tab === 'conges') loadConges()
  }, [tab, step, adminId])

  async function sendChat() {
    if (!chatText.trim() || !adminId) return
    await supabase.from('chat_messages').insert({ sender_id: userId, receiver_id: adminId, texte: chatText.trim() })
    setChatText('')
    loadChat()
  }

  async function sendConge() {
    if (!congeDebut || !congeFin) return
    await supabase.from('conges').insert({ driver_id: userId, date_debut: congeDebut, date_fin: congeFin, motif: congeMotif })
    setCongeDebut(''); setCongeFin(''); setCongeMotif('')
    loadConges()
  }

  async function loadTasks() {
    const { data } = await supabase.from('tasks').select('id, label, done').eq('assigned_driver_id', userId).eq('done', false)
    setTasks(data || [])
  }

  async function confirmSetup() {
    if (!tourneeId || !vehicleId) return
    await supabase.from('daily_assignments').insert({
      driver_id: userId, tournee_id: tourneeId, vehicle_id: vehicleId,
      date: new Date().toISOString().slice(0, 10),
      heure_debut: new Date().toTimeString().slice(0, 5),
    })
    await loadTasks()
    setStep('home')
  }

  async function toggleTask(t: Task) {
    await supabase.from('tasks').update({ done: true }).eq('id', t.id)
    loadTasks()
  }

  async function sendSignalement() {
    if (!signalText.trim()) return
    await supabase.from('signalements').insert({ driver_id: userId, categorie: signalCat, texte: signalText.trim() })
    setSignalText('')
    alert('Signalement envoyé à l\u2019administrateur ✓')
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  if (step === 'loading') return <div className="min-h-screen flex items-center justify-center text-sm text-gray-400">Chargement...</div>

  if (step === 'setup') {
    return (
      <div className="min-h-screen max-w-md mx-auto bg-white p-6">
        <h1 className="text-xl font-bold uppercase">Bonjour {userName.split(' ')[0]}</h1>
        <p className="text-xs text-gray-400 mb-6">{new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>

        <label className="text-xs font-bold uppercase text-gray-500">1 · Tournée</label>
        <select value={tourneeId} onChange={(e) => setTourneeId(e.target.value)} className="w-full border border-ows-line rounded-lg px-3 py-3 text-sm mt-1 mb-4">
          <option value="">Sélectionner...</option>
          {tournees.map((t) => <option key={t.id} value={t.id}>{t.nom}</option>)}
        </select>

        <label className="text-xs font-bold uppercase text-gray-500">2 · Véhicule</label>
        <div className="space-y-2 mt-1 mb-4">
          {vehicles.map((v) => (
            <div key={v.id} onClick={() => setVehicleId(v.id)}
              className={`border rounded-lg p-3 cursor-pointer ${vehicleId === v.id ? 'border-ows-ink bg-ows-paperdim' : 'border-ows-line'}`}>
              <div className="font-mono font-semibold text-sm">{v.plate}</div>
              <div className="text-xs text-gray-500">{v.model}</div>
            </div>
          ))}
        </div>

        <button disabled={!tourneeId || !vehicleId} onClick={confirmSetup}
          className="w-full bg-ows-ink text-white py-3 rounded-lg text-sm font-semibold disabled:opacity-40">
          Confirmer le départ
        </button>
      </div>
    )
  }

  return (
    <div className="min-h-screen max-w-md mx-auto bg-white flex flex-col">
      <div className="bg-ows-ink text-white p-5">
        <div className="flex justify-between items-center">
          <div className="text-sm font-semibold">{userName}</div>
          <button onClick={handleLogout} className="text-xs text-white/60">Déconnexion</button>
        </div>
      </div>
      <div className="flex-1 p-5">
        {tab === 'jour' && (
          <div>
            <div className="text-xs font-bold uppercase text-gray-500 mb-3">Mes tâches</div>
            {tasks.map((t) => (
              <div key={t.id} className="flex items-center gap-3 py-2 border-b border-ows-paperdim">
                <input type="checkbox" onChange={() => toggleTask(t)} className="w-4 h-4" />
                <span className="text-sm">{t.label}</span>
              </div>
            ))}
            {tasks.length === 0 && <p className="text-sm text-gray-400">Aucune tâche en attente.</p>}
            <a href="https://mobilic.beta.gouv.fr/login" target="_blank" rel="noreferrer"
              className="block mt-6 text-center border border-ows-line rounded-lg py-3 text-sm font-semibold">
              🕒 Pointer mon temps sur Mobilic
            </a>
          </div>
        )}
        {tab === 'chat' && (
          <div className="flex flex-col h-[70vh]">
            <div className="text-xs font-bold uppercase text-gray-500 mb-3">Chat avec le dispatcher</div>
            <div className="flex-1 overflow-y-auto space-y-2">
              {chatMessages.map((m) => (
                <div key={m.id} className={`max-w-[75%] px-3 py-2 rounded-xl text-sm ${m.sender_id === userId ? 'bg-ows-ink text-white ml-auto' : 'bg-ows-paperdim'}`}>
                  {m.texte}
                </div>
              ))}
              {chatMessages.length === 0 && <p className="text-sm text-gray-400">Aucun message pour l'instant.</p>}
            </div>
            <div className="flex gap-2 pt-3 border-t border-ows-line mt-2">
              <input value={chatText} onChange={(e) => setChatText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && sendChat()}
                placeholder="Écrire au dispatcher..." className="flex-1 border border-ows-line rounded-full px-4 py-2 text-sm" />
              <button onClick={sendChat} className="bg-ows-ink text-white px-4 py-2 rounded-full text-sm font-semibold">➤</button>
            </div>
          </div>
        )}
        {tab === 'conges' && (
          <div>
            <div className="text-xs font-bold uppercase text-gray-500 mb-3">Demander un congé</div>
            <div className="flex gap-2 mb-2">
              <input type="date" value={congeDebut} onChange={(e) => setCongeDebut(e.target.value)} className="flex-1 border border-ows-line rounded-lg px-3 py-2 text-sm" />
              <input type="date" value={congeFin} onChange={(e) => setCongeFin(e.target.value)} className="flex-1 border border-ows-line rounded-lg px-3 py-2 text-sm" />
            </div>
            <input value={congeMotif} onChange={(e) => setCongeMotif(e.target.value)} placeholder="Motif (optionnel)"
              className="w-full border border-ows-line rounded-lg px-3 py-2 text-sm mb-3" />
            <button onClick={sendConge} className="w-full border border-ows-line py-2.5 rounded-lg text-sm font-semibold mb-6">
              Envoyer la demande
            </button>
            <div className="text-xs font-bold uppercase text-gray-500 mb-2">Mes demandes</div>
            {mesConges.map((c) => (
              <div key={c.id} className="flex justify-between py-2 border-b border-ows-paperdim text-sm">
                <span>{c.date_debut} → {c.date_fin}</span>
                <span className="text-xs uppercase font-semibold px-2 py-1 bg-ows-paperdim rounded-full">{c.statut}</span>
              </div>
            ))}
            {mesConges.length === 0 && <p className="text-sm text-gray-400">Aucune demande envoyée.</p>}
          </div>
        )}
        {tab === 'signaler' && (
          <div>
            <div className="text-xs font-bold uppercase text-gray-500 mb-3">Signaler un événement</div>
            <div className="flex gap-2 mb-3 flex-wrap">
              {['vehicule', 'tournee', 'client', 'autre'].map((c) => (
                <button key={c} onClick={() => setSignalCat(c)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${signalCat === c ? 'bg-ows-ink text-white border-ows-ink' : 'border-ows-line text-gray-500'}`}>
                  {c.charAt(0).toUpperCase() + c.slice(1)}
                </button>
              ))}
            </div>
            <textarea value={signalText} onChange={(e) => setSignalText(e.target.value)} placeholder="Décrivez ce qui s'est passé..."
              className="w-full border border-ows-line rounded-lg p-3 text-sm min-h-[100px] mb-3" />
            <button onClick={sendSignalement} className="w-full bg-ows-ink text-white py-3 rounded-lg text-sm font-semibold">
              Envoyer à l'administrateur
            </button>
          </div>
        )}
      </div>
      <div className="flex border-t border-ows-line">
        <button onClick={() => setTab('jour')} className={`flex-1 py-3 text-[11px] font-semibold ${tab === 'jour' ? 'text-ows-red' : 'text-gray-400'}`}>Aujourd'hui</button>
        <button onClick={() => setTab('chat')} className={`flex-1 py-3 text-[11px] font-semibold ${tab === 'chat' ? 'text-ows-red' : 'text-gray-400'}`}>Chat</button>
        <button onClick={() => setTab('conges')} className={`flex-1 py-3 text-[11px] font-semibold ${tab === 'conges' ? 'text-ows-red' : 'text-gray-400'}`}>Congés</button>
        <button onClick={() => setTab('signaler')} className={`flex-1 py-3 text-[11px] font-semibold ${tab === 'signaler' ? 'text-ows-red' : 'text-gray-400'}`}>Signaler</button>
        <a href="https://mobilic.beta.gouv.fr/login" target="_blank" rel="noreferrer" className="flex-1 py-3 text-[11px] font-semibold text-gray-400 text-center">Mobilic ↗</a>
      </div>
    </div>
  )
}
