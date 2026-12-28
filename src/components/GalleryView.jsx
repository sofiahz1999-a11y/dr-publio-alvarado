import { useState } from 'react'
import {
  Award,
  Calendar,
  Clock,
  ExternalLink,
  GraduationCap,
  MapPin,
  MessageCircle,
  Phone,
  Play,
  X,
} from 'lucide-react'
import { buildWhatsAppLink } from '../lib/cycleMath'

function InstagramIcon({ size = 16 }) {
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

export default function GalleryView({ doctorSettings, mediaGallery, onNavigate }) {
  const [lightboxItem, setLightboxItem] = useState(null)

  const waUrl = buildWhatsAppLink(
    doctorSettings?.whatsappInternational || doctorSettings?.phoneDigits || '584265530059',
    'Hola Dr. Publio Alvarado, te escribo desde tu app del consultorio.'
  )

  return (
    <section aria-labelledby="gallery-heading">
      <div className="section-header">
        <div>
          <p className="section-kicker">Perfil médico y galería oficial</p>
          <h1 id="gallery-heading" className="section-title">
            Dr. Publio Alvarado · @dr.publioalvarado
          </h1>
          <p className="section-subtitle">
            Más de 31 años de dedicación, vocación médica y atención cercana en ginecología y
            obstetricia en Barquisimeto, Estado Lara.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <a
            href={doctorSettings?.instagramUrl || 'https://www.instagram.com/dr.publioalvarado/'}
            target="_blank"
            rel="noreferrer"
            className="btn btn-secondary btn-sm"
          >
            <InstagramIcon size={16} /> Seguir en Instagram
          </a>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onNavigate('appointments')}
          >
            <Calendar size={16} /> Agendar consulta
          </button>
        </div>
      </div>

      {/* Doctor Bio Card */}
      <div
        className="card"
        style={{
          marginBottom: 26,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: 24,
          alignItems: 'center',
        }}
      >
        <div style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
          <img
            src="./media/dr-publio-avatar.jpg"
            alt="Dr. Publio Alvarado"
            style={{
              width: 112,
              height: 112,
              borderRadius: '20px',
              objectFit: 'cover',
              boxShadow: 'var(--shadow-sm)',
            }}
          />
          <div>
            <img
              src="./media/logo-dr-publio.png"
              alt="Logo oficial Ginecobstetra Dr. Publio Alvarado"
              style={{ width: 52, height: 52, borderRadius: '50%', marginBottom: 8 }}
            />
            <h2 style={{ fontSize: '1.45rem' }}>Dr. Publio Alvarado</h2>
            <p style={{ color: 'var(--teal-700)', fontWeight: 600, fontSize: '0.9rem' }}>
              Médico Especialista en Gineco-Obstetricia
            </p>
          </div>
        </div>

        <ul className="doctor-cred-list" style={{ fontSize: '0.9rem', gap: 9 }}>
          <li>
            <GraduationCap size={17} color="var(--teal-700)" style={{ flexShrink: 0, marginTop: 2 }} />
            <span>Médico Cirujano General — Egresado de la UCLA (Promoción 32 · 31 años)</span>
          </li>
          <li>
            <Award size={17} color="var(--teal-700)" style={{ flexShrink: 0, marginTop: 2 }} />
            <span>Especialista en Gineco-Obstetricia — Universidad de Carabobo</span>
          </li>
          <li>
            <MapPin size={17} color="var(--teal-700)" style={{ flexShrink: 0, marginTop: 2 }} />
            <span>Centro Profesional Arca, 2do Piso — Barquisimeto, Edo. Lara</span>
          </li>
          <li>
            <Clock size={17} color="var(--teal-700)" style={{ flexShrink: 0, marginTop: 2 }} />
            <span>Lunes, Miércoles y Viernes a partir de las 3:00 PM (Previa cita)</span>
          </li>
          <li>
            <Phone size={17} color="var(--teal-700)" style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              <a href="tel:+584265530059" style={{ color: 'inherit', textDecoration: 'none', fontWeight: 600 }}>
                {doctorSettings?.phone || '+58 426-5530059'}
              </a>{' '}
              ·{' '}
              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                style={{ color: 'var(--wa-700)', fontWeight: 700 }}
              >
                Abrir WhatsApp <MessageCircle size={13} style={{ display: 'inline' }} />
              </a>
            </span>
          </li>
        </ul>
      </div>

      {/* Gallery Grid */}
      <div className="gallery-grid">
        {mediaGallery.map((item) => (
          <article key={item.id} className="gallery-card">
            <div className="gallery-thumb" onClick={() => setLightboxItem(item)}>
              <img src={item.url} alt={item.title} />
              {item.type === 'video' && (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'rgba(13, 27, 44, 0.35)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <span
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: '50%',
                      background: 'rgba(255, 255, 255, 0.94)',
                      color: 'var(--navy-900)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: 'var(--shadow-md)',
                    }}
                  >
                    <Play size={24} fill="currentColor" />
                  </span>
                </div>
              )}
            </div>
            <div className="gallery-body">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span className="pill-tag tag-teal">{item.category}</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--navy-400)', fontWeight: 600 }}>
                  {item.dateLabel}
                </span>
              </div>
              <h3>{item.title}</h3>
              <p>{item.caption}</p>
              <div style={{ marginTop: 'auto', paddingTop: 8, display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setLightboxItem(item)}
                >
                  Ampliar
                </button>
                {item.videoUrl && (
                  <a
                    href={item.videoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-primary btn-sm"
                  >
                    Ver video <ExternalLink size={13} />
                  </a>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Lightbox Modal */}
      {lightboxItem && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxItem(null)}
        >
          <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                marginBottom: 14,
              }}
            >
              <div>
                <span className="pill-tag tag-teal">{lightboxItem.category}</span>
                <h2 style={{ fontSize: '1.25rem', marginTop: 6 }}>{lightboxItem.title}</h2>
              </div>
              <button
                type="button"
                className="icon-btn"
                aria-label="Cerrar imagen"
                onClick={() => setLightboxItem(null)}
              >
                <X size={18} />
              </button>
            </div>
            <img
              src={lightboxItem.url}
              alt={lightboxItem.title}
              style={{
                width: '100%',
                maxHeight: '62vh',
                objectFit: 'contain',
                borderRadius: 14,
                background: 'var(--bg-muted)',
              }}
            />
            <p style={{ marginTop: 14, fontSize: '0.92rem', color: 'var(--navy-700)' }}>
              {lightboxItem.caption}
            </p>
            {lightboxItem.videoUrl && (
              <div style={{ marginTop: 14 }}>
                <a
                  href={lightboxItem.videoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-primary btn-sm"
                >
                  <Play size={15} /> Abrir video / reel <ExternalLink size={14} />
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
