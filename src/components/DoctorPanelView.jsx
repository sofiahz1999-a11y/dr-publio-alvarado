import { useMemo, useState } from 'react'
import {
  BellRing,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Gift,
  ImagePlus,
  Lock,
  Megaphone,
  MessageCircle,
  Phone,
  Search,
  Send,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react'
import { MESSAGE_TEMPLATES } from '../data/clinicContent'
import {
  buildWhatsAppLink,
  formatISODate,
  formatSpanishDate,
  getBirthdayStatus,
} from '../lib/cycleMath'

export default function DoctorPanelView({
  doctorUnlocked,
  onUnlockDoctor,
  patients,
  appointments,
  campaigns,
  mediaGallery,
  onCreateCampaign,
  onMarkCampaignWhatsAppSent,
  onUpdateAppointment,
  onRegisterPatient,
  onAddMedia,
  onDeleteMedia,
  onShowToast,
}) {
  const [pinInput, setPinInput] = useState('')
  const [pinError, setPinError] = useState('')
  const [subTab, setSubTab] = useState('broadcast') // broadcast | appointments | patients | media

  // Broadcast composer state
  const [audienceType, setAudienceType] = useState('all') // all | birthdays | upcoming | custom
  const [customSelectedIds, setCustomSelectedIds] = useState([])
  const [campCategory, setCampCategory] = useState(MESSAGE_TEMPLATES[0].category)
  const [campTitle, setCampTitle] = useState(MESSAGE_TEMPLATES[0].title)
  const [campMessage, setCampMessage] = useState(MESSAGE_TEMPLATES[0].body)
  const [sendingCamp, setSendingCamp] = useState(false)
  const [activeQueue, setActiveQueue] = useState(null) // { campaignId, title, items: [...] }

  // Appointments filter
  const [aptFilter, setAptFilter] = useState('all')

  // Patients directory state
  const [patientSearch, setPatientSearch] = useState('')
  const [showAddPatient, setShowAddPatient] = useState(false)
  const [newPatientForm, setNewPatientForm] = useState({
    fullName: '',
    phone: '',
    birthDate: '',
    notes: '',
  })

  // Media add form
  const [mediaForm, setMediaForm] = useState({
    title: '',
    caption: '',
    category: 'Educación',
    url: '',
    videoUrl: '',
  })

  const todayISO = formatISODate(new Date())

  const birthdayPatients = useMemo(() => {
    return patients.filter((p) => {
      const b = getBirthdayStatus(p.birthDate)
      return b.isToday || b.isThisMonth
    })
  }, [patients])

  const birthdayTodayCount = useMemo(
    () => patients.filter((p) => getBirthdayStatus(p.birthDate).isToday).length,
    [patients]
  )

  const upcomingAptPatientIds = useMemo(() => {
    return new Set(
      appointments
        .filter((a) => a.status !== 'cancelled' && a.status !== 'completed' && a.date >= todayISO)
        .map((a) => a.patientId)
    )
  }, [appointments, todayISO])

  const targetPatients = useMemo(() => {
    const eligible = patients.filter((p) => p.receiveMessages !== false)
    if (audienceType === 'all') return eligible
    if (audienceType === 'birthdays') {
      return eligible.filter((p) => {
        const b = getBirthdayStatus(p.birthDate)
        return b.isToday || b.isThisMonth
      })
    }
    if (audienceType === 'upcoming') {
      return eligible.filter((p) => upcomingAptPatientIds.has(p.id))
    }
    return eligible.filter((p) => customSelectedIds.includes(p.id))
  }, [patients, audienceType, upcomingAptPatientIds, customSelectedIds])

  const previewPatient = targetPatients[0] || patients[0]
  const previewMessage = useMemo(() => {
    const first = (previewPatient?.fullName || 'María').split(' ')[0]
    return campMessage
      .replaceAll('{nombre}', first)
      .replaceAll('{nombre_completo}', previewPatient?.fullName || 'María Gabriela')
  }, [campMessage, previewPatient])

  const filteredAppointments = useMemo(() => {
    return appointments
      .filter((a) => aptFilter === 'all' || a.status === aptFilter)
      .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
  }, [appointments, aptFilter])

  const filteredPatients = useMemo(() => {
    const q = patientSearch.trim().toLowerCase()
    if (!q) return patients
    return patients.filter(
      (p) =>
        p.fullName.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q) ||
        (p.notes || '').toLowerCase().includes(q)
    )
  }, [patients, patientSearch])

  async function handlePinSubmit(e) {
    e.preventDefault()
    setPinError('')
    try {
      await onUnlockDoctor(pinInput)
    } catch (err) {
      setPinError(err.message || 'PIN incorrecto.')
    }
  }

  function applyTemplate(tpl) {
    setCampCategory(tpl.category)
    setCampTitle(tpl.title)
    setCampMessage(tpl.body)
    if (tpl.category === 'birthday') {
      setAudienceType('birthdays')
    } else if (tpl.category === 'reminder') {
      setAudienceType('upcoming')
    } else {
      setAudienceType('all')
    }
  }

  function toggleCustomPatient(id) {
    setCustomSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  async function handleSendCampaign(e) {
    e.preventDefault()
    if (targetPatients.length === 0) {
      onShowToast('No hay pacientes seleccionadas para este envío.')
      return
    }
    setSendingCamp(true)
    try {
      const res = await onCreateCampaign({
        title: campTitle,
        category: campCategory,
        messageTemplate: campMessage,
        audienceType,
        recipientIds: targetPatients.map((p) => p.id),
      })
      setActiveQueue({
        campaignId: res.campaign.id,
        title: res.campaign.title,
        items: res.deliveryQueue,
      })
    } finally {
      setSendingCamp(false)
    }
  }

  function reopenQueueFromCampaign(camp) {
    const items = camp.recipientIds
      .map((pid) => patients.find((p) => p.id === pid))
      .filter(Boolean)
      .map((pat) => {
        const first = pat.fullName.split(' ')[0]
        const text = camp.messageTemplate
          .replaceAll('{nombre}', first)
          .replaceAll('{nombre_completo}', pat.fullName)
        return {
          patientId: pat.id,
          fullName: pat.fullName,
          phone: pat.phone,
          personalizedMessage: text,
          whatsappUrl: buildWhatsAppLink(pat.phone, text),
        }
      })
    setActiveQueue({ campaignId: camp.id, title: camp.title, items })
  }

  function copyPhoneNumbers(list) {
    const text = list.map((p) => `${p.fullName}: ${p.phone}`).join('\n')
    navigator.clipboard?.writeText(text)
    onShowToast(`Se copiaron ${list.length} números telefónicos.`)
  }

  function exportPatientsCsv() {
    const header = 'Nombre,Telefono,Cumpleanos,RecibeMensajes,Notas\n'
    const rows = patients
      .map(
        (p) =>
          `"${(p.fullName || '').replace(/"/g, '""')}","${p.phone || ''}","${p.birthDate || ''}","${
            p.receiveMessages ? 'Si' : 'No'
          }","${(p.notes || '').replace(/"/g, '""')}"`
      )
      .join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'pacientes-dr-publio-alvarado.csv'
    a.click()
    URL.revokeObjectURL(url)
    onShowToast('Lista de pacientes exportada en CSV.')
  }

  async function handleQuickAddPatient(e) {
    e.preventDefault()
    await onRegisterPatient({
      ...newPatientForm,
      receiveMessages: true,
    })
    setNewPatientForm({ fullName: '', phone: '', birthDate: '', notes: '' })
    setShowAddPatient(false)
  }

  async function handleAddMediaSubmit(e) {
    e.preventDefault()
    await onAddMedia(mediaForm)
    setMediaForm({ title: '', caption: '', category: 'Educación', url: '', videoUrl: '' })
  }

  // PIN Lock Gate
  if (!doctorUnlocked) {
    return (
      <section style={{ maxWidth: 460, margin: '32px auto' }}>
        <div className="card" style={{ textAlign: 'center' }}>
          <img
            src="./media/logo-dr-publio.png"
            alt="Logo Dr. Publio Alvarado"
            style={{ width: 68, height: 68, borderRadius: '50%', margin: '0 auto 14px' }}
          />
          <h1 style={{ fontSize: '1.55rem' }}>Panel del Dr. Publio Alvarado</h1>
          <p style={{ fontSize: '0.9rem', color: 'var(--navy-500)', marginTop: 6 }}>
            Acceso exclusivo para gestionar agenda de citas, directorio de pacientes registradas y
            envío de mensajes masivos.
          </p>

          <form
            onSubmit={handlePinSubmit}
            style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 20 }}
          >
            <div className="field" style={{ textAlign: 'left' }}>
              <label htmlFor="doctor-pin-input">PIN del consultorio</label>
              <input
                id="doctor-pin-input"
                type="password"
                className="input"
                placeholder="Ingresa el PIN (demo: 2026)"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                autoFocus
              />
            </div>
            {pinError && (
              <div style={{ color: 'var(--rose-700)', fontSize: '0.84rem', fontWeight: 600 }}>
                {pinError}
              </div>
            )}
            <button id="btn-unlock-doctor" type="submit" className="btn btn-navy">
              <Lock size={16} /> Ingresar al panel
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onUnlockDoctor('2026')}
            >
              Entrar rápido con PIN de prueba (2026)
            </button>
          </form>
        </div>
      </section>
    )
  }

  const activeCampObj = activeQueue
    ? campaigns.find((c) => c.id === activeQueue.campaignId)
    : null

  return (
    <section aria-labelledby="doctor-panel-heading">
      {/* Dark Navy Doctor Header */}
      <div className="doctor-banner">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <img
            src="./media/dr-publio-avatar.jpg"
            alt="Dr. Publio Alvarado"
            style={{
              width: 60,
              height: 60,
              borderRadius: '50%',
              objectFit: 'cover',
              border: '2px solid rgba(255,255,255,0.35)',
            }}
          />
          <div>
            <p style={{ fontSize: '0.76rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#9ee0e4', fontWeight: 700 }}>
              Panel Administrativo · Consultorio
            </p>
            <h1 id="doctor-panel-heading">Dr. Publio Alvarado</h1>
            <p style={{ fontSize: '0.86rem', color: 'rgba(255,255,255,0.78)' }}>
              Centro Profesional Arca, 2do Piso · Lunes, Miércoles y Viernes desde las 3:00 PM
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-hero-outline btn-sm"
            onClick={() => copyPhoneNumbers(patients)}
          >
            <Copy size={15} /> Copiar números ({patients.length})
          </button>
          <button
            type="button"
            className="btn btn-hero-light btn-sm"
            onClick={exportPatientsCsv}
          >
            <Download size={15} /> Exportar CSV
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="doctor-kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Pacientes registradas</div>
          <div className="kpi-num">{patients.length}</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--teal-700)', fontWeight: 600 }}>
            Con teléfono para difusión
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Citas próximas</div>
          <div className="kpi-num">
            {
              appointments.filter(
                (a) => a.status !== 'cancelled' && a.status !== 'completed' && a.date >= todayISO
              ).length
            }
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--navy-500)' }}>
            {appointments.filter((a) => a.status === 'pending').length} por confirmar
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Cumpleañeras del mes</div>
          <div className="kpi-num">{birthdayPatients.length}</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--rose-700)', fontWeight: 600 }}>
            {birthdayTodayCount > 0
              ? `🎂 ¡${birthdayTodayCount} cumple años HOY!`
              : 'Listas para felicitar'}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Campañas enviadas</div>
          <div className="kpi-num">{campaigns.length}</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--navy-500)' }}>
            Avisos en app + WhatsApp
          </div>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="doctor-tabs" role="tablist">
        <button
          id="doc-tab-broadcast"
          type="button"
          className={`choice-chip ${subTab === 'broadcast' ? 'selected-teal' : ''}`}
          onClick={() => setSubTab('broadcast')}
        >
          <Megaphone size={15} /> Mensajes y Difusión
        </button>
        <button
          id="doc-tab-appointments"
          type="button"
          className={`choice-chip ${subTab === 'appointments' ? 'selected-teal' : ''}`}
          onClick={() => setSubTab('appointments')}
        >
          <Calendar size={15} /> Agenda de Citas ({appointments.length})
        </button>
        <button
          id="doc-tab-patients"
          type="button"
          className={`choice-chip ${subTab === 'patients' ? 'selected-teal' : ''}`}
          onClick={() => setSubTab('patients')}
        >
          <Users size={15} /> Pacientes Registradas ({patients.length})
        </button>
        <button
          id="doc-tab-media"
          type="button"
          className={`choice-chip ${subTab === 'media' ? 'selected-teal' : ''}`}
          onClick={() => setSubTab('media')}
        >
          <ImagePlus size={15} /> Fotos y Videos ({mediaGallery.length})
        </button>
      </div>

      {/* TAB 1: BROADCAST & MESSAGING CENTER */}
      {subTab === 'broadcast' && (
        <div className="broadcast-grid">
          <form className="card" onSubmit={handleSendCampaign} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div>
              <p className="section-kicker">Difusión masiva personalizada</p>
              <h2 style={{ fontSize: '1.3rem' }}>
                Enviar mensaje a tus pacientes registradas
              </h2>
              <p style={{ fontSize: '0.86rem', color: 'var(--navy-500)', marginTop: 4 }}>
                Envía saludos de Año Nuevo, cumpleaños, promociones o recordatorios de cita. Cada
                paciente lo recibe al instante en su app y obtienes los enlaces listos de WhatsApp.
              </p>
            </div>

            {/* Quick Templates */}
            <div>
              <div className="inspector-label">
                <Sparkles size={14} color="var(--teal-700)" /> Plantillas rápidas
              </div>
              <div className="option-row">
                {MESSAGE_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    className={`choice-chip ${campCategory === tpl.category ? 'selected-teal' : ''}`}
                    onClick={() => applyTemplate(tpl)}
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Audience Selector */}
            <div>
              <div className="inspector-label">
                <Users size={14} color="var(--teal-700)" /> Destinatarias ({targetPatients.length})
              </div>
              <div className="option-row">
                <button
                  type="button"
                  className={`choice-chip ${audienceType === 'all' ? 'selected-teal' : ''}`}
                  onClick={() => setAudienceType('all')}
                >
                  Todas las registradas ({patients.filter((p) => p.receiveMessages !== false).length})
                </button>
                <button
                  type="button"
                  className={`choice-chip ${audienceType === 'birthdays' ? 'selected-rose' : ''}`}
                  onClick={() => setAudienceType('birthdays')}
                >
                  <Gift size={14} /> Cumpleañeras del mes ({birthdayPatients.length})
                </button>
                <button
                  type="button"
                  className={`choice-chip ${audienceType === 'upcoming' ? 'selected-teal' : ''}`}
                  onClick={() => setAudienceType('upcoming')}
                >
                  Con cita próxima ({upcomingAptPatientIds.size})
                </button>
                <button
                  type="button"
                  className={`choice-chip ${audienceType === 'custom' ? 'selected-teal' : ''}`}
                  onClick={() => setAudienceType('custom')}
                >
                  Elegir manualmente
                </button>
              </div>

              {audienceType === 'custom' && (
                <div
                  style={{
                    marginTop: 10,
                    padding: 12,
                    borderRadius: 12,
                    background: 'var(--bg-muted)',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                    gap: 8,
                  }}
                >
                  {patients.map((p) => (
                    <label
                      key={p.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        fontSize: '0.84rem',
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={customSelectedIds.includes(p.id)}
                        onChange={() => toggleCustomPatient(p.id)}
                      />
                      <span>
                        <strong>{p.fullName.split(' ').slice(0, 2).join(' ')}</strong> ({p.phone})
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div className="field">
              <label htmlFor="camp-title">Título del aviso</label>
              <input
                id="camp-title"
                className="input"
                required
                value={campTitle}
                onChange={(e) => setCampTitle(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="camp-msg">
                Mensaje (usa <code>{'{nombre}'}</code> para personalizar con el nombre de cada paciente)
              </label>
              <textarea
                id="camp-msg"
                className="textarea"
                style={{ minHeight: 125 }}
                required
                value={campMessage}
                onChange={(e) => setCampMessage(e.target.value)}
              />
            </div>

            <button
              id="btn-send-broadcast"
              type="submit"
              className="btn btn-primary"
              disabled={sendingCamp || targetPatients.length === 0}
            >
              <Send size={17} />{' '}
              {sendingCamp
                ? 'Enviando campaña...'
                : `Enviar a ${targetPatients.length} ${
                    targetPatients.length === 1 ? 'paciente' : 'pacientes'
                  } (App + Cola WhatsApp)`}
            </button>
          </form>

          {/* Right column: Preview + Active WhatsApp Send Queue + History */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="card card-compact">
              <p className="section-kicker">Vista previa personalizada</p>
              <p style={{ fontSize: '0.8rem', color: 'var(--navy-500)', marginBottom: 10 }}>
                Así lo verá{' '}
                <strong>{previewPatient?.fullName || 'tu paciente'}</strong>:
              </p>
              <div className="preview-bubble">{previewMessage}</div>
            </div>

            {activeQueue && (
              <div
                className="card card-compact"
                style={{ borderColor: 'rgba(28, 140, 79, 0.35)', background: '#fbfefb' }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    marginBottom: 10,
                  }}
                >
                  <div>
                    <span className="pill-tag tag-wa">
                      <CheckCircle2 size={12} /> Enviado en la App
                    </span>
                    <h3 style={{ fontSize: '1.05rem', marginTop: 6 }}>
                      Cola de envío por WhatsApp ({activeQueue.items.length})
                    </h3>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => copyPhoneNumbers(activeQueue.items)}
                  >
                    <Copy size={13} /> Copiar lista
                  </button>
                </div>

                <div className="queue-list">
                  {activeQueue.items.map((item) => {
                    const isSent = activeCampObj?.sentViaWhatsAppIds?.includes(item.patientId)
                    return (
                      <div key={item.patientId} className={`queue-item ${isSent ? 'sent' : ''}`}>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{item.fullName}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--navy-500)' }}>
                            {item.phone}
                          </div>
                        </div>
                        <a
                          href={item.whatsappUrl}
                          target="_blank"
                          rel="noreferrer"
                          className={`btn btn-sm ${isSent ? 'btn-secondary' : 'btn-whatsapp'}`}
                          onClick={() =>
                            onMarkCampaignWhatsAppSent(activeQueue.campaignId, item.patientId)
                          }
                        >
                          {isSent ? <Check size={14} /> : <MessageCircle size={14} />}
                          {isSent ? 'Enviado' : 'WhatsApp'}
                        </a>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            <div className="card card-compact">
              <h3 style={{ fontSize: '1.1rem', marginBottom: 12 }}>
                Historial de campañas ({campaigns.length})
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {campaigns.slice(0, 6).map((c) => (
                  <div key={c.id} className="apt-card">
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <strong style={{ fontSize: '0.88rem' }}>{c.title}</strong>
                      <span className="pill-tag tag-teal">
                        {c.recipientIds.length} pac.
                      </span>
                    </div>
                    <p style={{ fontSize: '0.8rem', color: 'var(--navy-500)' }}>
                      {c.messageTemplate.slice(0, 110)}
                      {c.messageTemplate.length > 110 ? '…' : ''}
                    </p>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '0.76rem',
                        color: 'var(--navy-400)',
                      }}
                    >
                      <span>
                        WhatsApp enviados: {c.sentViaWhatsAppIds.length}/{c.recipientIds.length}
                      </span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => reopenQueueFromCampaign(c)}
                      >
                        Abrir cola WhatsApp
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: APPOINTMENTS AGENDA */}
      {subTab === 'appointments' && (
        <div className="card">
          <div className="section-header" style={{ marginBottom: 16 }}>
            <div>
              <h2 style={{ fontSize: '1.3rem' }}>Agenda de Consultas</h2>
              <p style={{ fontSize: '0.86rem', color: 'var(--navy-500)' }}>
                Confirma citas y envía recordatorios automáticos a la app y WhatsApp de cada paciente.
              </p>
            </div>
            <div className="option-row">
              {[
                { id: 'all', label: 'Todas' },
                { id: 'pending', label: 'Pendientes' },
                { id: 'confirmed', label: 'Confirmadas' },
                { id: 'completed', label: 'Completadas' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`choice-chip ${aptFilter === f.id ? 'selected-teal' : ''}`}
                  onClick={() => setAptFilter(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Fecha y hora</th>
                  <th>Paciente</th>
                  <th>Servicio</th>
                  <th>Estado</th>
                  <th>Acciones y recordatorio</th>
                </tr>
              </thead>
              <tbody>
                {filteredAppointments.map((apt) => (
                  <tr key={apt.id}>
                    <td>
                      <div style={{ fontWeight: 700, textTransform: 'capitalize' }}>
                        {formatSpanishDate(apt.date, { weekday: 'short', month: 'short' })}
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--teal-700)', fontWeight: 700 }}>
                        {apt.time}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{apt.patientName}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--navy-500)' }}>
                        {apt.patientPhone}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{apt.serviceName}</div>
                      {apt.notes && (
                        <div style={{ fontSize: '0.78rem', color: 'var(--navy-500)', maxWidth: 230 }}>
                          {apt.notes}
                        </div>
                      )}
                    </td>
                    <td>
                      <span
                        className={`pill-tag ${
                          apt.status === 'confirmed'
                            ? 'tag-wa'
                            : apt.status === 'cancelled'
                            ? 'tag-rose'
                            : apt.status === 'completed'
                            ? 'tag-navy'
                            : 'tag-gold'
                        }`}
                      >
                        {apt.status === 'confirmed'
                          ? 'Confirmada'
                          : apt.status === 'cancelled'
                          ? 'Cancelada'
                          : apt.status === 'completed'
                          ? 'Completada'
                          : 'Pendiente'}
                      </span>
                      {apt.reminderSentAt && (
                        <div style={{ fontSize: '0.72rem', color: 'var(--teal-700)', marginTop: 4 }}>
                          ✓ Recordatorio enviado
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {apt.status === 'pending' && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => onUpdateAppointment(apt.id, { status: 'confirmed' })}
                          >
                            <Check size={14} /> Confirmar
                          </button>
                        )}
                        {apt.status !== 'cancelled' && apt.status !== 'completed' && (
                          <>
                            <button
                              type="button"
                              className="btn btn-whatsapp btn-sm"
                              onClick={async () => {
                                const res = await onUpdateAppointment(apt.id, {
                                  sendReminder: true,
                                })
                                if (res?.whatsappUrl) {
                                  window.open(res.whatsappUrl, '_blank', 'noopener,noreferrer')
                                }
                              }}
                            >
                              <BellRing size={14} /> Recordatorio
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => onUpdateAppointment(apt.id, { status: 'completed' })}
                            >
                              Completada
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              style={{ color: 'var(--rose-700)' }}
                              onClick={() => onUpdateAppointment(apt.id, { status: 'cancelled' })}
                            >
                              <XCircle size={14} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: PATIENTS DIRECTORY */}
      {subTab === 'patients' && (
        <div className="card">
          <div className="section-header" style={{ marginBottom: 16 }}>
            <div>
              <h2 style={{ fontSize: '1.3rem' }}>Directorio de Pacientes Registradas</h2>
              <p style={{ fontSize: '0.86rem', color: 'var(--navy-500)' }}>
                Todos los números registrados para felicitaciones de cumpleaños, Año Nuevo,
                promociones y recordatorios.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ position: 'relative' }}>
                <Search
                  size={15}
                  color="var(--navy-400)"
                  style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)' }}
                />
                <input
                  type="search"
                  className="input"
                  style={{ paddingLeft: 34, width: 220 }}
                  placeholder="Buscar nombre o teléfono"
                  value={patientSearch}
                  onChange={(e) => setPatientSearch(e.target.value)}
                />
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setShowAddPatient((v) => !v)}
              >
                <UserPlus size={15} /> Agregar paciente
              </button>
            </div>
          </div>

          {showAddPatient && (
            <form
              onSubmit={handleQuickAddPatient}
              style={{
                padding: 16,
                borderRadius: 14,
                background: 'var(--teal-50)',
                marginBottom: 18,
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: 12,
                alignItems: 'end',
              }}
            >
              <div className="field">
                <label htmlFor="doc-add-name">Nombre completo *</label>
                <input
                  id="doc-add-name"
                  className="input"
                  required
                  value={newPatientForm.fullName}
                  onChange={(e) => setNewPatientForm((f) => ({ ...f, fullName: e.target.value }))}
                />
              </div>
              <div className="field">
                <label htmlFor="doc-add-phone">Teléfono / WhatsApp *</label>
                <input
                  id="doc-add-phone"
                  className="input"
                  required
                  placeholder="0424-0000000"
                  value={newPatientForm.phone}
                  onChange={(e) => setNewPatientForm((f) => ({ ...f, phone: e.target.value }))}
                />
              </div>
              <div className="field">
                <label htmlFor="doc-add-bday">Fecha de nacimiento</label>
                <input
                  id="doc-add-bday"
                  type="date"
                  className="input"
                  value={newPatientForm.birthDate}
                  onChange={(e) => setNewPatientForm((f) => ({ ...f, birthDate: e.target.value }))}
                />
              </div>
              <div className="field">
                <label htmlFor="doc-add-notes">Nota clínica breve</label>
                <input
                  id="doc-add-notes"
                  className="input"
                  placeholder="Ej. Control prenatal"
                  value={newPatientForm.notes}
                  onChange={(e) => setNewPatientForm((f) => ({ ...f, notes: e.target.value }))}
                />
              </div>
              <button type="submit" className="btn btn-primary">
                Guardar paciente
              </button>
            </form>
          )}

          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Paciente</th>
                  <th>Teléfono / WhatsApp</th>
                  <th>Cumpleaños</th>
                  <th>Control</th>
                  <th>Contacto rápido</th>
                </tr>
              </thead>
              <tbody>
                {filteredPatients.map((p) => {
                  const bday = getBirthdayStatus(p.birthDate)
                  const first = p.fullName.split(' ')[0]
                  const bdayMsg = `¡Feliz cumpleaños, ${first}! 🎂💐 De parte del Dr. Publio Alvarado te deseamos un día maravilloso lleno de salud y alegrías.`
                  const directMsg = `Hola ${first} 👋 Te saludamos del consultorio del Dr. Publio Alvarado (Centro Profesional Arca, 2do Piso).`
                  return (
                    <tr key={p.id}>
                      <td>
                        <div style={{ fontWeight: 700 }}>{p.fullName}</div>
                        {p.notes && (
                          <div style={{ fontSize: '0.78rem', color: 'var(--navy-500)' }}>{p.notes}</div>
                        )}
                      </td>
                      <td>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                          <Phone size={13} color="var(--teal-700)" /> {p.phone}
                        </span>
                      </td>
                      <td>
                        {bday.isToday ? (
                          <span className="pill-tag tag-rose">🎂 ¡Cumple HOY!</span>
                        ) : bday.isThisMonth ? (
                          <span className="pill-tag tag-gold">🎈 {bday.label} (este mes)</span>
                        ) : (
                          <span style={{ color: 'var(--navy-500)' }}>{bday.label || '—'}</span>
                        )}
                      </td>
                      <td>
                        {p.usesPill ? (
                          <span className="pill-tag tag-gold">Pastilla {p.pillPackType}d</span>
                        ) : (
                          <span className="pill-tag tag-navy">Ciclo natural</span>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {(bday.isToday || bday.isThisMonth) && (
                            <a
                              href={buildWhatsAppLink(p.phone, bdayMsg)}
                              target="_blank"
                              rel="noreferrer"
                              className="btn btn-rose btn-sm"
                            >
                              <Gift size={13} /> Felicitar
                            </a>
                          )}
                          <a
                            href={buildWhatsAppLink(p.phone, directMsg)}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-whatsapp btn-sm"
                          >
                            <MessageCircle size={13} /> WhatsApp
                          </a>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: GALLERY / VIDEOS MANAGER */}
      {subTab === 'media' && (
        <div className="broadcast-grid">
          <form className="card" onSubmit={handleAddMediaSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ fontSize: '1.25rem' }}>Agregar Foto, Reel o Video al Consultorio</h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--navy-500)' }}>
              Publica nuevo contenido educativo o enlaza videos/reels de{' '}
              <strong>@dr.publioalvarado</strong> para que aparezcan en la galería de tus pacientes.
            </p>
            <div className="field">
              <label htmlFor="media-title">Título *</label>
              <input
                id="media-title"
                className="input"
                required
                placeholder="Ej. Importancia del ácido fólico en el embarazo"
                value={mediaForm.title}
                onChange={(e) => setMediaForm((f) => ({ ...f, title: e.target.value }))}
              />
            </div>
            <div className="field">
              <label htmlFor="media-cat">Categoría</label>
              <select
                id="media-cat"
                className="select"
                value={mediaForm.category}
                onChange={(e) => setMediaForm((f) => ({ ...f, category: e.target.value }))}
              >
                <option value="Educación">Educación</option>
                <option value="Servicios">Servicios</option>
                <option value="Horarios">Horarios</option>
                <option value="Promociones">Promociones</option>
                <option value="Video / Reel">Video / Reel</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="media-img">URL de imagen o miniatura (opcional si agregas video)</label>
              <input
                id="media-img"
                className="input"
                placeholder="https://... o /media/post-conoce-doctor.jpg"
                value={mediaForm.url}
                onChange={(e) => setMediaForm((f) => ({ ...f, url: e.target.value }))}
              />
            </div>
            <div className="field">
              <label htmlFor="media-video">Enlace de Video / Instagram Reel / YouTube (opcional)</label>
              <input
                id="media-video"
                className="input"
                placeholder="https://www.instagram.com/reel/..."
                value={mediaForm.videoUrl}
                onChange={(e) => setMediaForm((f) => ({ ...f, videoUrl: e.target.value }))}
              />
            </div>
            <div className="field">
              <label htmlFor="media-caption">Descripción</label>
              <textarea
                id="media-caption"
                className="textarea"
                style={{ minHeight: 80 }}
                value={mediaForm.caption}
                onChange={(e) => setMediaForm((f) => ({ ...f, caption: e.target.value }))}
              />
            </div>
            <button type="submit" className="btn btn-primary">
              <ImagePlus size={17} /> Publicar en la galería
            </button>
          </form>

          <div className="card">
            <h2 style={{ fontSize: '1.2rem', marginBottom: 14 }}>
              Publicaciones actuales ({mediaGallery.length})
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {mediaGallery.map((m) => (
                <div key={m.id} className="queue-item">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <img
                      src={m.url}
                      alt={m.title}
                      style={{ width: 54, height: 54, borderRadius: 10, objectFit: 'cover' }}
                    />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{m.title}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--navy-500)' }}>
                        {m.category} {m.videoUrl ? '· Incluye video' : ''}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {m.videoUrl && (
                      <a
                        href={m.videoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="icon-btn"
                        title="Abrir video"
                      >
                        <ExternalLink size={15} />
                      </a>
                    )}
                    <button
                      type="button"
                      className="icon-btn"
                      title="Eliminar publicación"
                      onClick={() => onDeleteMedia(m.id)}
                    >
                      <Trash2 size={15} color="var(--rose-700)" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
