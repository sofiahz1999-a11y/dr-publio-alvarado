import { useMemo } from 'react'
import {
  ArrowRight,
  Award,
  Bell,
  Calendar,
  CheckCircle2,
  Clock,
  GraduationCap,
  Heart,
  MapPin,
  MessageCircle,
  Phone,
  Pill,
  Stethoscope,
} from 'lucide-react'
import { CLINIC_SERVICES } from '../data/clinicContent'
import {
  buildWhatsAppLink,
  computeCycleInsights,
  formatISODate,
  formatSpanishDate,
} from '../lib/cycleMath'

export default function HomeView({
  doctorSettings,
  patient,
  logs,
  appointments,
  unreadInboxCount,
  mediaGallery,
  onNavigate,
  onSelectServiceForBooking,
  onOpenInbox,
  onOpenRegister,
}) {
  const todayISO = formatISODate(new Date())
  const insights = useMemo(
    () => computeCycleInsights(patient, logs, todayISO),
    [patient, logs, todayISO]
  )

  const nextAppointment = useMemo(() => {
    if (!patient) return null
    return appointments
      .filter(
        (a) => a.patientId === patient.id && a.status !== 'cancelled' && a.date >= todayISO
      )
      .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))[0]
  }, [appointments, patient, todayISO])

  const todayEntry = logs[todayISO] || {}
  const waClinicUrl = buildWhatsAppLink(
    doctorSettings?.whatsappInternational || doctorSettings?.phoneDigits || '584265530059',
    'Hola Dr. Publio Alvarado, deseo información para agendar una consulta.'
  )

  return (
    <div>
      {/* Editorial Hero + Doctor Spotlight */}
      <section className="hero-grid" aria-label="Bienvenida al consultorio">
        <div className="hero-card">
          <div>
            <p className="hero-eyebrow">Ginecología y Obstetricia · Barquisimeto</p>
            <h1>Tu salud femenina, acompañada en cada etapa</h1>
            <p className="hero-lead">
              Agenda tu consulta con el <strong>Dr. Publio Alvarado</strong>, lleva el control de
              tu ciclo menstrual con corazoncito de intimidad y pastillas anticonceptivas, y recibe
              recordatorios directos del consultorio.
            </p>
            <div className="hero-actions">
              <button
                id="hero-book-btn"
                type="button"
                className="btn btn-hero-light"
                onClick={() => onNavigate('appointments')}
              >
                <Calendar size={18} /> Agendar consulta
              </button>
              <button
                id="hero-cycle-btn"
                type="button"
                className="btn btn-hero-outline"
                onClick={() => onNavigate('cycle')}
              >
                <Heart size={18} /> Ir a Mi Ciclo
              </button>
              <a
                href={waClinicUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-hero-outline"
              >
                <MessageCircle size={18} /> WhatsApp
              </a>
            </div>
          </div>

          <div className="hero-meta-strip">
            <span className="hero-meta-item">
              <Clock size={15} /> Lunes, Miércoles y Viernes · desde las 3:00 PM
            </span>
            <span className="hero-meta-item">
              <MapPin size={15} /> Centro Profesional Arca, 2do Piso
            </span>
            <a
              href="tel:+584265530059"
              className="hero-meta-item"
              style={{ color: 'inherit', textDecoration: 'none' }}
            >
              <Phone size={15} /> {doctorSettings?.phone || '+58 426-5530059'}
            </a>
          </div>
        </div>

        <article className="doctor-spotlight-card">
          <div className="doctor-spotlight-header">
            <img
              src="./media/dr-publio-portrait.jpg"
              alt="Dr. Publio Alvarado, Ginecólogo Obstetra"
              className="doctor-portrait-frame"
            />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-start' }}>
              <img
                src="./media/logo-dr-publio.png"
                alt="Logo oficial Ginecobstetra Dr. Publio Alvarado"
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: '50%',
                  border: '2px solid #fff',
                  boxShadow: 'var(--shadow-sm)',
                }}
              />
              <span className="pill-tag tag-gold">
                31 años de trayectoria · UCLA
              </span>
              <div>
                <h2 style={{ fontSize: '1.35rem', lineHeight: 1.15 }}>Dr. Publio Alvarado</h2>
                <p style={{ fontSize: '0.83rem', color: 'var(--teal-700)', fontWeight: 600, marginTop: 2 }}>
                  Especialista en Gineco-Obstetricia
                </p>
              </div>
            </div>
          </div>
          <div className="doctor-spotlight-body">
            <ul className="doctor-cred-list">
              <li>
                <GraduationCap size={16} color="var(--teal-700)" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>Médico Cirujano General — Egresado de la UCLA (Promoción 32)</span>
              </li>
              <li>
                <Award size={16} color="var(--teal-700)" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>Especialista en Gineco-Obstetricia — Universidad de Carabobo</span>
              </li>
              <li>
                <MapPin size={16} color="var(--teal-700)" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>Centro Profesional Arca, 2do Piso · Barquisimeto, Edo. Lara</span>
              </li>
            </ul>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ marginTop: 'auto', alignSelf: 'flex-start' }}
              onClick={() => onNavigate('gallery')}
            >
              Ver trayectoria y galería <ArrowRight size={15} />
            </button>
          </div>
        </article>
      </section>

      {/* Personalized Patient Status Widgets */}
      <section className="home-widgets-grid" aria-label="Resumen personal">
        <div className="widget-card">
          <div>
            <div className="widget-top" style={{ marginBottom: 10 }}>
              <span className="pill-tag tag-rose">
                <Heart size={13} fill="currentColor" /> Mi Ciclo hoy
              </span>
              {todayEntry.pillStatus === 'taken' ? (
                <span className="pill-tag tag-gold">
                  <CheckCircle2 size={13} /> Pastilla lista
                </span>
              ) : (
                <span className="pill-tag tag-navy">
                  <Pill size={13} /> Pastilla pendiente
                </span>
              )}
            </div>
            <div className="widget-value">
              {insights.hasAnchor ? `Día ${insights.cycleDay} · ${insights.phase.name}` : 'Configura tu ciclo'}
            </div>
            <p className="widget-desc" style={{ marginTop: 6 }}>
              {insights.hasAnchor
                ? `Próximo período estimado en ${insights.daysUntilNextPeriod} días · Racha de pastillas: ${insights.pillStreak} días.`
                : 'Marca tu período, corazoncitos y pastilla anticonceptiva en segundos.'}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ alignSelf: 'flex-start' }}
            onClick={() => onNavigate('cycle')}
          >
            Abrir calendario <ArrowRight size={14} />
          </button>
        </div>

        <div className="widget-card">
          <div>
            <div className="widget-top" style={{ marginBottom: 10 }}>
              <span className="pill-tag tag-teal">
                <Calendar size={13} /> Próxima consulta
              </span>
              {nextAppointment && (
                <span className="pill-tag tag-wa">
                  {nextAppointment.status === 'confirmed' ? 'Confirmada' : 'Pendiente'}
                </span>
              )}
            </div>
            <div className="widget-value">
              {nextAppointment ? nextAppointment.serviceName : 'Sin cita agendada'}
            </div>
            <p className="widget-desc" style={{ marginTop: 6 }}>
              {nextAppointment
                ? `${formatSpanishDate(nextAppointment.date, {
                    weekday: 'short',
                    month: 'short',
                  })} · ${nextAppointment.time} — Centro Profesional Arca`
                : 'Consultas los Lunes, Miércoles y Viernes a partir de las 3:00 PM previa cita.'}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            style={{ alignSelf: 'flex-start' }}
            onClick={() => onNavigate('appointments')}
          >
            {nextAppointment ? 'Ver o agendar otra cita' : 'Agendar ahora'} <ArrowRight size={14} />
          </button>
        </div>

        <div className="widget-card">
          <div>
            <div className="widget-top" style={{ marginBottom: 10 }}>
              <span className="pill-tag tag-gold">
                <Bell size={13} /> Avisos del Doctor
              </span>
              {unreadInboxCount > 0 && (
                <span className="pill-tag tag-rose">{unreadInboxCount} sin leer</span>
              )}
            </div>
            <div className="widget-value">
              {patient ? `Hola, ${patient.fullName.split(' ')[0]}` : 'Registra tu número'}
            </div>
            <p className="widget-desc" style={{ marginTop: 6 }}>
              {patient
                ? `Número registrado: ${patient.phone}. Recibirás recordatorios de cita, felicitaciones y jornadas especiales.`
                : 'Registra tu número telefónico para recibir recordatorios y mensajes del Dr. Publio.'}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenInbox}>
              Ver avisos
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onOpenRegister}>
              Registrar / cambiar
            </button>
          </div>
        </div>
      </section>

      {/* Services Strip */}
      <section style={{ marginBottom: 34 }} aria-labelledby="services-heading">
        <div className="section-header">
          <div>
            <p className="section-kicker">Especialidades del consultorio</p>
            <h2 id="services-heading" className="section-title">
              Servicios de Ginecología y Obstetricia
            </h2>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onNavigate('appointments')}
          >
            Ver horarios disponibles <ArrowRight size={15} />
          </button>
        </div>
        <div className="services-grid">
          {CLINIC_SERVICES.map((svc) => (
            <button
              key={svc.id}
              type="button"
              className="service-card"
              onClick={() => onSelectServiceForBooking(svc.id)}
            >
              <div>
                <span className="pill-tag tag-teal" style={{ marginBottom: 10 }}>
                  <Stethoscope size={12} /> {svc.tag}
                </span>
                <h3>{svc.name}</h3>
                <p style={{ marginTop: 6 }}>{svc.shortDesc}</p>
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  color: 'var(--teal-700)',
                  paddingTop: 8,
                  borderTop: '1px solid var(--border-subtle)',
                }}
              >
                <span>{svc.duration}</span>
                <span>Agendar →</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Clinic Publications Preview */}
      <section aria-labelledby="home-gallery-heading">
        <div className="section-header">
          <div>
            <p className="section-kicker">Contenido oficial · @dr.publioalvarado</p>
            <h2 id="home-gallery-heading" className="section-title">
              Publicaciones y Novedades del Consultorio
            </h2>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onNavigate('gallery')}
          >
            Ver galería completa <ArrowRight size={15} />
          </button>
        </div>

        <div className="gallery-grid">
          {mediaGallery.slice(0, 4).map((item) => (
            <article key={item.id} className="gallery-card">
              <div className="gallery-thumb" onClick={() => onNavigate('gallery')}>
                <img src={item.url} alt={item.title} loading="lazy" />
              </div>
              <div className="gallery-body">
                <span className="pill-tag tag-teal" style={{ alignSelf: 'flex-start' }}>
                  {item.category}
                </span>
                <h3>{item.title}</h3>
                <p>{item.caption}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}
