import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  Heart,
  Home,
  Images,
  Phone,
  Stethoscope,
  UserCheck,
} from 'lucide-react'

function InstagramIcon({ size = 14 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  )
}
import AppointmentsView from './components/AppointmentsView'
import CycleTrackerView from './components/CycleTrackerView'
import DoctorPanelView from './components/DoctorPanelView'
import GalleryView from './components/GalleryView'
import GuidesView from './components/GuidesView'
import HomeView from './components/HomeView'
import InboxModal from './components/InboxModal'
import PatientModal from './components/PatientModal'
import { api } from './lib/api'

const NAV_ITEMS = [
  { id: 'home', label: 'Inicio', icon: Home },
  { id: 'cycle', label: 'Mi Ciclo', icon: Heart },
  { id: 'appointments', label: 'Citas', icon: Calendar },
  { id: 'guides', label: 'Guía', icon: BookOpen },
  { id: 'gallery', label: 'Dr. Publio', icon: Images },
]

export default function App() {
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('home') // home | cycle | appointments | guides | gallery | doctor
  const [doctorUnlocked, setDoctorUnlocked] = useState(false)

  const [doctorSettings, setDoctorSettings] = useState(null)
  const [patients, setPatients] = useState([])
  const [appointments, setAppointments] = useState([])
  const [campaigns, setCampaigns] = useState([])
  const [mediaGallery, setMediaGallery] = useState([])

  const [activePatientId, setActivePatientId] = useState(
    () => localStorage.getItem('dr_publio_active_patient') || ''
  )
  const [cycleLogs, setCycleLogs] = useState({})
  const [inbox, setInbox] = useState([])

  const [preselectedServiceId, setPreselectedServiceId] = useState('')
  const [highlightedGuideId, setHighlightedGuideId] = useState('')
  const [showPatientModal, setShowPatientModal] = useState(false)
  const [showInboxModal, setShowInboxModal] = useState(false)
  const [toast, setToast] = useState('')

  const showToast = useCallback((msg) => {
    setToast(msg)
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(''), 3400)
    return () => clearTimeout(timer)
  }, [toast])

  const loadBootstrap = useCallback(async () => {
    try {
      const data = await api.bootstrap()
      setDoctorSettings(data.doctorSettings)
      setPatients(data.patients)
      setAppointments(data.appointments)
      setCampaigns(data.campaigns)
      setMediaGallery(data.mediaGallery)

      setActivePatientId((current) => {
        if (current && data.patients.some((p) => p.id === current)) return current
        const firstId = data.patients[0]?.id || ''
        if (firstId) localStorage.setItem('dr_publio_active_patient', firstId)
        return firstId
      })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadBootstrap()
  }, [loadBootstrap])

  const activePatient = useMemo(
    () => patients.find((p) => p.id === activePatientId) || patients[0] || null,
    [patients, activePatientId]
  )

  const loadPatientData = useCallback(async (pid) => {
    if (!pid) return
    const [cycleRes, inboxRes] = await Promise.all([api.getCycle(pid), api.getInbox(pid)])
    setCycleLogs(cycleRes.logs || {})
    setInbox(inboxRes || [])
  }, [])

  useEffect(() => {
    if (activePatient?.id) {
      localStorage.setItem('dr_publio_active_patient', activePatient.id)
      loadPatientData(activePatient.id)
    }
  }, [activePatient?.id, loadPatientData])

  const unreadInboxCount = useMemo(() => inbox.filter((m) => !m.read).length, [inbox])

  function handleNavigate(tab) {
    setActiveTab(tab)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleSelectServiceForBooking(serviceId) {
    setPreselectedServiceId(serviceId)
    handleNavigate('appointments')
  }

  function handleOpenGuide(guideId) {
    setHighlightedGuideId(guideId)
    handleNavigate('guides')
  }

  async function handleSaveCycleDay(dateISO, partial) {
    if (!activePatient) return
    const res = await api.saveCycleDay(activePatient.id, dateISO, partial)
    setCycleLogs(res.logs || {})
    if (res.lastPeriodStart !== undefined) {
      setPatients((prev) =>
        prev.map((p) =>
          p.id === activePatient.id ? { ...p, lastPeriodStart: res.lastPeriodStart } : p
        )
      )
    }
    if ('intimacy' in partial) {
      showToast(partial.intimacy ? 'Corazoncito guardado en tu calendario ❤️' : 'Registro actualizado')
    } else if ('pillStatus' in partial) {
      showToast(
        partial.pillStatus === 'taken'
          ? 'Pastilla anticonceptiva marcada 💊'
          : 'Registro de pastilla actualizado'
      )
    } else if ('periodFlow' in partial) {
      showToast(partial.periodFlow ? 'Período registrado' : 'Día de período quitado')
    }
  }

  async function handleUpdatePatientSettings(partial) {
    if (!activePatient) return
    const updated = await api.updatePatient(activePatient.id, partial)
    setPatients((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
    showToast('Configuración de tu ciclo guardada')
  }

  async function handleRegisterPatient(payload) {
    const res = await api.createPatient(payload)
    await loadBootstrap()
    if (res.patient?.id) {
      setActivePatientId(res.patient.id)
      localStorage.setItem('dr_publio_active_patient', res.patient.id)
      await loadPatientData(res.patient.id)
    }
    showToast(
      res.existing
        ? `Bienvenida de vuelta, ${res.patient.fullName.split(' ')[0]}`
        : `¡Registro completado! Bienvenida, ${res.patient.fullName.split(' ')[0]}`
    )
    return res.patient
  }

  async function handleBookAppointment(payload) {
    const created = await api.createAppointment(payload)
    await loadBootstrap()
    showToast(`Cita solicitada para el ${created.date} a las ${created.time}`)
    return created
  }

  async function handleUpdateAppointment(id, payload) {
    const res = await api.updateAppointment(id, payload)
    await loadBootstrap()
    if (activePatient?.id) await loadPatientData(activePatient.id)
    if (payload.sendReminder) {
      showToast('Recordatorio enviado al buzón de la paciente y listo en WhatsApp')
    } else if (payload.status === 'confirmed') {
      showToast('Cita confirmada')
    } else if (payload.status === 'cancelled') {
      showToast('Cita cancelada')
    }
    return res
  }

  async function handleUnlockDoctor(pin) {
    await api.verifyDoctorPin(pin)
    setDoctorUnlocked(true)
    showToast('Bienvenido, Dr. Publio Alvarado')
  }

  async function handleCreateCampaign(payload) {
    const res = await api.createCampaign(payload)
    await loadBootstrap()
    if (activePatient?.id) await loadPatientData(activePatient.id)
    showToast(`Campaña enviada a ${res.deliveryQueue.length} pacientes registradas`)
    return res
  }

  async function handleMarkCampaignWhatsAppSent(campaignId, patientId) {
    const updated = await api.markCampaignWhatsAppSent(campaignId, patientId)
    setCampaigns((prev) => prev.map((c) => (c.id === updated.id ? updated : c)))
  }

  async function handleMarkMessageRead(id) {
    await api.markMessageRead(id)
    setInbox((prev) => prev.map((m) => (m.id === id ? { ...m, read: true } : m)))
  }

  async function handleMarkAllInboxRead() {
    if (!activePatient) return
    await api.markAllInboxRead(activePatient.id)
    setInbox((prev) => prev.map((m) => ({ ...m, read: true })))
  }

  async function handleAddMedia(payload) {
    const created = await api.addMedia(payload)
    setMediaGallery((prev) => [created, ...prev])
    showToast('Publicación agregada a la galería del consultorio')
  }

  async function handleDeleteMedia(id) {
    await api.deleteMedia(id)
    setMediaGallery((prev) => prev.filter((m) => m.id !== id))
    showToast('Publicación eliminada')
  }

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 14,
        }}
      >
        <img
          src="./media/logo-dr-publio.png"
          alt="Logo Dr. Publio Alvarado"
          style={{ width: 72, height: 72, borderRadius: '50%' }}
        />
        <p style={{ fontWeight: 600, color: 'var(--teal-700)' }}>
          Cargando consultorio del Dr. Publio Alvarado…
        </p>
      </div>
    )
  }

  const initials = activePatient?.fullName
    ? activePatient.fullName
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0])
        .join('')
        .toUpperCase()
    : 'P'

  return (
    <div className="app-shell">
      {/* Top Sticky Header */}
      <header className="topbar">
        <div className="topbar-inner">
          <button type="button" className="brand-btn" onClick={() => handleNavigate('home')}>
            <img
              src="./media/logo-dr-publio.png"
              alt="Logo Ginecobstetra Dr. Publio Alvarado"
              className="brand-logo"
            />
            <div>
              <div className="brand-title">Dr. Publio Alvarado</div>
              <div className="brand-sub">Ginecólogo Obstetra</div>
            </div>
          </button>

          {activeTab !== 'doctor' && (
            <nav className="desktop-nav" aria-label="Navegación principal">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon
                return (
                  <button
                    key={item.id}
                    id={`nav-${item.id}`}
                    type="button"
                    className={`nav-tab ${activeTab === item.id ? 'active' : ''}`}
                    onClick={() => handleNavigate(item.id)}
                  >
                    <Icon size={16} /> {item.label}
                  </button>
                )
              })}
            </nav>
          )}

          <div className="topbar-actions">
            {activeTab !== 'doctor' && (
              <>
                <button
                  id="btn-open-inbox"
                  type="button"
                  className="icon-btn"
                  aria-label="Avisos del doctor"
                  title="Avisos del Dr. Publio"
                  onClick={() => setShowInboxModal(true)}
                >
                  <Bell size={18} />
                  {unreadInboxCount > 0 && (
                    <span className="badge-count">{unreadInboxCount}</span>
                  )}
                </button>

                <button
                  id="btn-open-patient-modal"
                  type="button"
                  className="patient-chip"
                  onClick={() => setShowPatientModal(true)}
                  title="Registrar número o cambiar perfil"
                >
                  <span className="patient-avatar-dot">{initials}</span>
                  <span className="patient-chip-name">
                    {activePatient ? activePatient.fullName.split(' ')[0] : 'Registrarme'}
                  </span>
                </button>
              </>
            )}

            <button
              id="btn-mode-doctor"
              type="button"
              className={`mode-switch-btn ${activeTab === 'doctor' ? 'in-doctor' : ''}`}
              onClick={() => handleNavigate(activeTab === 'doctor' ? 'home' : 'doctor')}
            >
              {activeTab === 'doctor' ? (
                <>
                  <UserCheck size={15} /> Vista Paciente
                </>
              ) : (
                <>
                  <Stethoscope size={15} /> Modo Doctor
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Page Content */}
      <main className="main-content">
        {activeTab === 'home' && (
          <HomeView
            doctorSettings={doctorSettings}
            patient={activePatient}
            logs={cycleLogs}
            appointments={appointments}
            unreadInboxCount={unreadInboxCount}
            mediaGallery={mediaGallery}
            onNavigate={handleNavigate}
            onSelectServiceForBooking={handleSelectServiceForBooking}
            onOpenInbox={() => setShowInboxModal(true)}
            onOpenRegister={() => setShowPatientModal(true)}
          />
        )}

        {activeTab === 'cycle' && (
          <CycleTrackerView
            patient={activePatient}
            logs={cycleLogs}
            onSaveDay={handleSaveCycleDay}
            onUpdatePatientSettings={handleUpdatePatientSettings}
            onOpenGuide={handleOpenGuide}
            onOpenRegister={() => setShowPatientModal(true)}
            onNavigateBooking={handleSelectServiceForBooking}
          />
        )}

        {activeTab === 'appointments' && (
          <AppointmentsView
            doctorSettings={doctorSettings}
            patient={activePatient}
            appointments={appointments}
            preselectedServiceId={preselectedServiceId}
            onBookAppointment={handleBookAppointment}
            onCancelAppointment={(id) => handleUpdateAppointment(id, { status: 'cancelled' })}
          />
        )}

        {activeTab === 'guides' && (
          <GuidesView
            highlightedGuideId={highlightedGuideId}
            onSelectServiceForBooking={handleSelectServiceForBooking}
          />
        )}

        {activeTab === 'gallery' && (
          <GalleryView
            doctorSettings={doctorSettings}
            mediaGallery={mediaGallery}
            onNavigate={handleNavigate}
          />
        )}

        {activeTab === 'doctor' && (
          <DoctorPanelView
            doctorUnlocked={doctorUnlocked}
            onUnlockDoctor={handleUnlockDoctor}
            patients={patients}
            appointments={appointments}
            campaigns={campaigns}
            mediaGallery={mediaGallery}
            onCreateCampaign={handleCreateCampaign}
            onMarkCampaignWhatsAppSent={handleMarkCampaignWhatsAppSent}
            onUpdateAppointment={handleUpdateAppointment}
            onRegisterPatient={handleRegisterPatient}
            onAddMedia={handleAddMedia}
            onDeleteMedia={handleDeleteMedia}
            onShowToast={showToast}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="site-footer">
        <div className="footer-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img
              src="./media/logo-dr-publio.png"
              alt="Logo Dr. Publio Alvarado"
              style={{ width: 34, height: 34, borderRadius: '50%' }}
            />
            <div>
              <strong style={{ color: 'var(--navy-900)' }}>Dr. Publio Alvarado</strong> ·
              Ginecólogo Obstetra · Centro Profesional Arca, 2do Piso — Barquisimeto, Edo. Lara
            </div>
          </div>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
            <a
              href="tel:+584265530059"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                color: 'inherit',
                textDecoration: 'none',
                fontWeight: 600,
              }}
            >
              <Phone size={14} /> +58 426-5530059
            </a>
            <a
              href="https://www.instagram.com/dr.publioalvarado/"
              target="_blank"
              rel="noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                color: 'var(--teal-700)',
                fontWeight: 600,
                textDecoration: 'none',
              }}
            >
              <InstagramIcon size={14} /> @dr.publioalvarado
            </a>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar */}
      {activeTab !== 'doctor' && (
        <nav className="mobile-bottom-nav" aria-label="Navegación móvil">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                type="button"
                className={`mobile-tab ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => handleNavigate(item.id)}
              >
                <Icon size={20} />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>
      )}

      {/* Modals */}
      {showPatientModal && (
        <PatientModal
          patients={patients}
          activePatient={activePatient}
          onSelectPatient={(id) => {
            setActivePatientId(id)
            showToast('Perfil de paciente cambiado')
          }}
          onRegisterPatient={handleRegisterPatient}
          onClose={() => setShowPatientModal(false)}
        />
      )}

      {showInboxModal && (
        <InboxModal
          patient={activePatient}
          messages={inbox}
          onMarkRead={handleMarkMessageRead}
          onMarkAllRead={handleMarkAllInboxRead}
          onClose={() => setShowInboxModal(false)}
        />
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <CheckCircle2 size={17} color="#7ef0b2" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  )
}
