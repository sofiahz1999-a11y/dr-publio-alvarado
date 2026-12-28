import { useMemo, useState } from 'react'
import {
  Calendar,
  CheckCircle2,
  Clock,
  Info,
  MapPin,
  MessageCircle,
  Phone,
  XCircle,
} from 'lucide-react'
import { CLINIC_SERVICES } from '../data/clinicContent'
import {
  buildWhatsAppLink,
  formatISODate,
  formatSpanishDate,
} from '../lib/cycleMath'

function getUpcomingConsultationDates(allowedDays = [1, 3, 5], count = 12) {
  const result = []
  const today = new Date()
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12, 0, 0)
  for (let i = 0; i < 60 && result.length < count; i++) {
    if (allowedDays.includes(cursor.getDay())) {
      result.push(formatISODate(cursor))
    }
    cursor.setDate(cursor.getDate() + 1)
  }
  return result
}

export default function AppointmentsView({
  doctorSettings,
  patient,
  appointments,
  preselectedServiceId,
  onBookAppointment,
  onCancelAppointment,
}) {
  const validDates = useMemo(
    () => getUpcomingConsultationDates(doctorSettings?.scheduleDays || [1, 3, 5], 12),
    [doctorSettings]
  )
  const slots = doctorSettings?.scheduleSlots || [
    '3:00 PM',
    '3:30 PM',
    '4:00 PM',
    '4:30 PM',
    '5:00 PM',
    '5:30 PM',
    '6:00 PM',
  ]

  const [serviceId, setServiceId] = useState(preselectedServiceId || CLINIC_SERVICES[0].id)
  const [selectedDate, setSelectedDate] = useState(validDates[0] || '')
  const [selectedTime, setSelectedTime] = useState('')
  const [patientName, setPatientName] = useState(patient?.fullName || '')
  const [patientPhone, setPatientPhone] = useState(patient?.phone || '')
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [confirmedApt, setConfirmedApt] = useState(null)

  const selectedService =
    CLINIC_SERVICES.find((s) => s.id === serviceId) || CLINIC_SERVICES[0]

  const bookedSlotsOnDate = useMemo(() => {
    const set = new Set()
    for (const apt of appointments) {
      if (apt.date === selectedDate && apt.status !== 'cancelled') {
        set.add(apt.time)
      }
    }
    return set
  }, [appointments, selectedDate])

  const myAppointments = useMemo(() => {
    if (!patient) return []
    return appointments
      .filter((a) => a.patientId === patient.id)
      .sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`))
  }, [appointments, patient])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!selectedDate || !selectedTime) {
      setError('Selecciona una fecha (Lunes, Miércoles o Viernes) y una hora disponible.')
      return
    }
    const finalName = (patientName || patient?.fullName || '').trim()
    const finalPhone = (patientPhone || patient?.phone || '').trim()
    if (!finalName || !finalPhone) {
      setError('Ingresa tu nombre completo y número telefónico.')
      return
    }

    setSubmitting(true)
    try {
      const created = await onBookAppointment({
        patientId: patient?.id || undefined,
        patientName: finalName,
        patientPhone: finalPhone,
        serviceId: selectedService.id,
        serviceName: selectedService.name,
        date: selectedDate,
        time: selectedTime,
        notes,
      })
      setConfirmedApt(created)
      setSelectedTime('')
      setNotes('')
    } catch (err) {
      setError(err.message || 'No se pudo agendar la cita.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section aria-labelledby="appointments-heading">
      <div className="section-header">
        <div>
          <p className="section-kicker">Previa cita · Centro Profesional Arca, 2do Piso</p>
          <h1 id="appointments-heading" className="section-title">
            Agenda tu Consulta con el Dr. Publio Alvarado
          </h1>
          <p className="section-subtitle">
            Consultas los días <strong>Lunes, Miércoles y Viernes a partir de las 3:00 PM</strong>{' '}
            en Barquisimeto, Edo. Lara.
          </p>
        </div>
        <a
          href={buildWhatsAppLink(
            doctorSettings?.whatsappInternational || doctorSettings?.phoneDigits || '584265530059',
            'Hola, quisiera consultar disponibilidad con el Dr. Publio Alvarado.'
          )}
          target="_blank"
          rel="noreferrer"
          className="btn btn-whatsapp btn-sm"
        >
          <MessageCircle size={16} /> Escribir al +58 426-5530059
        </a>
      </div>

      {confirmedApt && (
        <div
          className="card"
          style={{
            marginBottom: 22,
            background: 'var(--wa-50)',
            borderColor: 'rgba(28, 140, 79, 0.3)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: 16,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <CheckCircle2 size={28} color="var(--wa-700)" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <h2 style={{ fontSize: '1.25rem', color: 'var(--wa-700)' }}>
                  ¡Tu solicitud de cita quedó registrada!
                </h2>
                <p style={{ fontSize: '0.92rem', color: 'var(--navy-900)', marginTop: 4 }}>
                  <strong>{confirmedApt.serviceName}</strong> ·{' '}
                  <span style={{ textTransform: 'capitalize' }}>
                    {formatSpanishDate(confirmedApt.date, { weekday: 'long', month: 'long' })}
                  </span>{' '}
                  a las <strong>{confirmedApt.time}</strong>
                </p>
                <p style={{ fontSize: '0.84rem', color: 'var(--navy-700)', marginTop: 4 }}>
                  Centro Profesional Arca, 2do Piso — Barquisimeto. Puedes confirmar por WhatsApp
                  para acelerar la verificación en secretaría.
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <a
                href={buildWhatsAppLink(
                  doctorSettings?.whatsappInternational || doctorSettings?.phoneDigits || '584265530059',
                  `Hola, soy ${confirmedApt.patientName}. Acabo de agendar mi cita de ${confirmedApt.serviceName} con el Dr. Publio Alvarado para el ${confirmedApt.date} a las ${confirmedApt.time}. ¿Me confirman por favor?`
                )}
                target="_blank"
                rel="noreferrer"
                className="btn btn-whatsapp btn-sm"
              >
                <MessageCircle size={15} /> Confirmar por WhatsApp
              </a>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setConfirmedApt(null)}
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="booking-layout">
        {/* Booking Form */}
        <form className="card" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div>
            <p className="section-kicker">Paso 1</p>
            <h2 style={{ fontSize: '1.22rem', marginBottom: 12 }}>Elige el tipo de consulta</h2>
            <div className="booking-service-grid">
              {CLINIC_SERVICES.map((svc) => (
                <button
                  key={svc.id}
                  type="button"
                  className={`booking-service-opt ${serviceId === svc.id ? 'selected' : ''}`}
                  onClick={() => setServiceId(svc.id)}
                >
                  <div style={{ fontWeight: 700, fontSize: '0.94rem', color: 'var(--navy-900)' }}>
                    {svc.name}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--navy-500)', marginTop: 4 }}>
                    {svc.duration} · {svc.tag}
                  </div>
                </button>
              ))}
            </div>
            <div
              style={{
                marginTop: 10,
                padding: '10px 12px',
                borderRadius: 10,
                background: 'var(--teal-50)',
                fontSize: '0.83rem',
                color: 'var(--teal-800)',
                display: 'flex',
                gap: 8,
                alignItems: 'flex-start',
              }}
            >
              <Info size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                <strong>Recomendación:</strong> {selectedService.prepNote}
              </span>
            </div>
          </div>

          <div>
            <p className="section-kicker">Paso 2</p>
            <h2 style={{ fontSize: '1.22rem', marginBottom: 12 }}>
              Selecciona fecha (Lunes, Miércoles o Viernes)
            </h2>
            <div className="date-chip-grid">
              {validDates.map((iso) => {
                const active = selectedDate === iso
                const weekday = formatSpanishDate(iso, { weekday: 'short', month: 'short' })
                return (
                  <button
                    key={iso}
                    type="button"
                    className={`date-chip ${active ? 'selected' : ''}`}
                    onClick={() => {
                      setSelectedDate(iso)
                      setSelectedTime('')
                    }}
                  >
                    <div
                      style={{
                        fontSize: '0.75rem',
                        textTransform: 'uppercase',
                        fontWeight: 700,
                        opacity: active ? 0.9 : 0.7,
                      }}
                    >
                      {weekday.split(',')[0]}
                    </div>
                    <div style={{ fontSize: '0.92rem', fontWeight: 700, marginTop: 2 }}>
                      {weekday.split(',')[1] || iso}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <p className="section-kicker">Paso 3</p>
            <h2 style={{ fontSize: '1.22rem', marginBottom: 12 }}>
              Horario disponible (a partir de las 3:00 PM)
            </h2>
            <div className="slot-grid">
              {slots.map((slot) => {
                const isTaken = bookedSlotsOnDate.has(slot)
                const isSelected = selectedTime === slot
                return (
                  <button
                    key={slot}
                    type="button"
                    disabled={isTaken}
                    className={`slot-btn ${isTaken ? 'taken' : ''} ${isSelected ? 'selected' : ''}`}
                    onClick={() => setSelectedTime(slot)}
                  >
                    <Clock size={13} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 5 }} />
                    {slot} {isTaken ? '(Ocupado)' : ''}
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <p className="section-kicker">Paso 4</p>
            <h2 style={{ fontSize: '1.22rem', marginBottom: 12 }}>Tus datos de contacto</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
              <div className="field">
                <label htmlFor="apt-name">Nombre y apellido *</label>
                <input
                  id="apt-name"
                  className="input"
                  required
                  value={patientName || patient?.fullName || ''}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder="Tu nombre completo"
                />
              </div>
              <div className="field">
                <label htmlFor="apt-phone">Teléfono / WhatsApp *</label>
                <input
                  id="apt-phone"
                  className="input"
                  required
                  value={patientPhone || patient?.phone || ''}
                  onChange={(e) => setPatientPhone(e.target.value)}
                  placeholder="Ej. 0424-5551234"
                />
              </div>
            </div>
            <div className="field" style={{ marginTop: 12 }}>
              <label htmlFor="apt-notes">Motivo de consulta o nota opcional</label>
              <textarea
                id="apt-notes"
                className="textarea"
                style={{ minHeight: 74 }}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ej. control prenatal semana 18, retraso menstrual, dudas sobre anticonceptivos..."
              />
            </div>
          </div>

          {error && (
            <div
              style={{
                background: 'var(--rose-50)',
                color: 'var(--rose-700)',
                padding: '10px 14px',
                borderRadius: 10,
                fontSize: '0.86rem',
                fontWeight: 600,
              }}
            >
              {error}
            </div>
          )}

          <button
            id="btn-confirm-booking"
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
          >
            <Calendar size={18} /> {submitting ? 'Agendando...' : 'Confirmar reserva de cita'}
          </button>
        </form>

        {/* Right Sidebar: Clinic Info + My Appointments */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="card card-compact">
            <h2 style={{ fontSize: '1.18rem', marginBottom: 12 }}>Información del Consultorio</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.88rem', color: 'var(--navy-700)' }}>
              <div style={{ display: 'flex', gap: 9 }}>
                <MapPin size={17} color="var(--teal-700)" style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>Centro Profesional Arca, 2do Piso</strong>
                  <div style={{ color: 'var(--navy-500)' }}>Barquisimeto, Edo. Lara</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 9 }}>
                <Clock size={17} color="var(--teal-700)" style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>Lunes, Miércoles y Viernes</strong>
                  <div style={{ color: 'var(--navy-500)' }}>A partir de las 3:00 PM · Previa cita</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 9 }}>
                <Phone size={17} color="var(--teal-700)" style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>+58 426-5530059</strong>
                  <div style={{ color: 'var(--navy-500)' }}>Llamadas y WhatsApp</div>
                </div>
              </div>
            </div>
          </div>

          <div className="card card-compact">
            <h2 style={{ fontSize: '1.18rem', marginBottom: 12 }}>
              Mis Citas ({myAppointments.length})
            </h2>
            {myAppointments.length === 0 ? (
              <p style={{ fontSize: '0.86rem', color: 'var(--navy-500)' }}>
                Aún no tienes citas registradas en este perfil.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {myAppointments.map((apt) => (
                  <div key={apt.id} className="apt-card">
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                      }}
                    >
                      <strong style={{ fontSize: '0.92rem' }}>{apt.serviceName}</strong>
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
                          : 'Por confirmar'}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.83rem', color: 'var(--navy-700)', textTransform: 'capitalize' }}>
                      {formatSpanishDate(apt.date, { weekday: 'short', month: 'short' })} ·{' '}
                      <strong>{apt.time}</strong>
                    </div>
                    {apt.notes && (
                      <div style={{ fontSize: '0.8rem', color: 'var(--navy-500)' }}>{apt.notes}</div>
                    )}
                    {apt.status !== 'cancelled' && apt.status !== 'completed' && (
                      <div style={{ display: 'flex', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
                        <a
                          href={buildWhatsAppLink(
                            doctorSettings?.whatsappInternational || doctorSettings?.phoneDigits || '584265530059',
                            `Hola, soy ${apt.patientName}. Escribo sobre mi cita de ${apt.serviceName} el ${apt.date} a las ${apt.time}.`
                          )}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-secondary btn-sm"
                        >
                          <MessageCircle size={13} /> WhatsApp
                        </a>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          style={{ color: 'var(--rose-700)' }}
                          onClick={() => onCancelAppointment(apt.id)}
                        >
                          <XCircle size={13} /> Cancelar
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </section>
  )
}
