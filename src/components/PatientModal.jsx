import { useState } from 'react'
import { CheckCircle2, Phone, UserPlus, Users, X } from 'lucide-react'

export default function PatientModal({
  patients,
  activePatient,
  onSelectPatient,
  onRegisterPatient,
  onClose,
}) {
  const [mode, setMode] = useState(activePatient ? 'register' : 'register')
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    birthDate: '',
    email: '',
    usesPill: true,
    pillPackType: 28,
    pillReminderTime: '21:00',
    receiveMessages: true,
  })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await onRegisterPatient(form)
      onClose()
    } catch (err) {
      setError(err.message || 'No se pudo completar el registro.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="patient-modal-title">
      <div className="modal-card">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 16,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img
              src="./media/logo-dr-publio.png"
              alt="Logo Dr. Publio Alvarado"
              style={{ width: 40, height: 40, borderRadius: '50%' }}
            />
            <div>
              <h2 id="patient-modal-title" style={{ fontSize: '1.25rem' }}>
                Registro de Paciente
              </h2>
              <p style={{ fontSize: '0.8rem', color: 'var(--navy-500)' }}>
                Consultorio Dr. Publio Alvarado
              </p>
            </div>
          </div>
          <button type="button" className="icon-btn" aria-label="Cerrar" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="filter-bar" style={{ marginBottom: 16 }}>
          <button
            type="button"
            className={`choice-chip ${mode === 'register' ? 'selected-teal' : ''}`}
            onClick={() => setMode('register')}
          >
            <UserPlus size={14} /> Registrar mi número
          </button>
          <button
            type="button"
            className={`choice-chip ${mode === 'switch' ? 'selected-teal' : ''}`}
            onClick={() => setMode('switch')}
          >
            <Users size={14} /> Cambiar perfil ({patients.length})
          </button>
        </div>

        {mode === 'register' ? (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
            <div className="field">
              <label htmlFor="reg-fullname">Nombre y apellido *</label>
              <input
                id="reg-fullname"
                className="input"
                required
                placeholder="Ej. Ana Sofía Morales"
                value={form.fullName}
                onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="field">
                <label htmlFor="reg-phone">Teléfono / WhatsApp *</label>
                <input
                  id="reg-phone"
                  className="input"
                  required
                  placeholder="Ej. 0424-5551234"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                />
              </div>
              <div className="field">
                <label htmlFor="reg-birth">Fecha de nacimiento</label>
                <input
                  id="reg-birth"
                  type="date"
                  className="input"
                  value={form.birthDate}
                  onChange={(e) => setForm((f) => ({ ...f, birthDate: e.target.value }))}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="reg-email">Correo electrónico (opcional)</label>
              <input
                id="reg-email"
                type="email"
                className="input"
                placeholder="tu@correo.com"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="field">
                <label htmlFor="reg-pill">¿Tomas pastilla anticonceptiva?</label>
                <select
                  id="reg-pill"
                  className="select"
                  value={form.usesPill ? 'yes' : 'no'}
                  onChange={(e) => setForm((f) => ({ ...f, usesPill: e.target.value === 'yes' }))}
                >
                  <option value="yes">Sí, activar registro</option>
                  <option value="no">No por ahora</option>
                </select>
              </div>
              {form.usesPill && (
                <div className="field">
                  <label htmlFor="reg-pill-time">Hora de tu pastilla</label>
                  <input
                    id="reg-pill-time"
                    type="time"
                    className="input"
                    value={form.pillReminderTime}
                    onChange={(e) => setForm((f) => ({ ...f, pillReminderTime: e.target.value }))}
                  />
                </div>
              )}
            </div>

            <label
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 10,
                padding: '10px 12px',
                background: 'var(--teal-50)',
                borderRadius: 12,
                fontSize: '0.83rem',
                color: 'var(--navy-700)',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={form.receiveMessages}
                onChange={(e) => setForm((f) => ({ ...f, receiveMessages: e.target.checked }))}
                style={{ marginTop: 3 }}
              />
              <span>
                Deseo recibir recordatorios de cita, felicitaciones de cumpleaños/Año Nuevo y
                promociones del consultorio del Dr. Publio Alvarado.
              </span>
            </label>

            {error && (
              <div
                style={{
                  background: 'var(--rose-50)',
                  color: 'var(--rose-700)',
                  padding: '10px 12px',
                  borderRadius: 10,
                  fontSize: '0.85rem',
                  fontWeight: 600,
                }}
              >
                {error}
              </div>
            )}

            <button
              id="btn-submit-patient-register"
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              <CheckCircle2 size={18} /> {submitting ? 'Registrando...' : 'Guardar mi registro'}
            </button>
          </form>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <p style={{ fontSize: '0.85rem', color: 'var(--navy-500)', marginBottom: 4 }}>
              Selecciona una paciente registrada para ver su calendario, citas y avisos del doctor:
            </p>
            {patients.map((pat) => {
              const isCurrent = activePatient?.id === pat.id
              return (
                <button
                  key={pat.id}
                  type="button"
                  className="queue-item"
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    borderColor: isCurrent ? 'var(--teal-600)' : undefined,
                    background: isCurrent ? 'var(--teal-50)' : undefined,
                  }}
                  onClick={() => {
                    onSelectPatient(pat.id)
                    onClose()
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{pat.fullName}</div>
                    <div
                      style={{
                        fontSize: '0.8rem',
                        color: 'var(--navy-500)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <Phone size={12} /> {pat.phone}
                    </div>
                  </div>
                  {isCurrent ? (
                    <span className="pill-tag tag-teal">Activa</span>
                  ) : (
                    <span className="pill-tag tag-navy">Usar perfil</span>
                  )}
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
