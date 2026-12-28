import { Bell, Calendar, CheckCheck, Gift, Megaphone, Sparkles, X } from 'lucide-react'

function categoryBadge(cat) {
  switch (cat) {
    case 'new_year':
      return { label: 'Feliz Año', cls: 'tag-gold', icon: Sparkles }
    case 'birthday':
      return { label: 'Cumpleaños', cls: 'tag-rose', icon: Gift }
    case 'promotion':
      return { label: 'Promoción', cls: 'tag-teal', icon: Megaphone }
    case 'reminder':
      return { label: 'Recordatorio', cls: 'tag-aqua', icon: Calendar }
    default:
      return { label: 'Aviso', cls: 'tag-navy', icon: Bell }
  }
}

export default function InboxModal({
  patient,
  messages,
  onMarkRead,
  onMarkAllRead,
  onClose,
}) {
  const unread = messages.filter((m) => !m.read).length

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="inbox-title">
      <div className="modal-card wide">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            marginBottom: 16,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img
              src="./media/dr-publio-avatar.jpg"
              alt="Dr. Publio Alvarado"
              style={{ width: 42, height: 42, borderRadius: '50%', objectFit: 'cover' }}
            />
            <div>
              <h2 id="inbox-title" style={{ fontSize: '1.25rem' }}>
                Avisos del Dr. Publio Alvarado
              </h2>
              <p style={{ fontSize: '0.82rem', color: 'var(--navy-500)' }}>
                Mensajes para {patient?.fullName || 'tu cuenta'} ({unread} sin leer)
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {unread > 0 && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={onMarkAllRead}>
                <CheckCheck size={15} /> Leer todos
              </button>
            )}
            <button type="button" className="icon-btn" aria-label="Cerrar" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </div>

        {messages.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px 12px', color: 'var(--navy-500)' }}>
            Aún no tienes mensajes del consultorio.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {messages.map((msg) => {
              const badge = categoryBadge(msg.category)
              const Icon = badge.icon
              return (
                <div
                  key={msg.id}
                  className={`inbox-item ${msg.read ? '' : 'unread'}`}
                  onClick={() => {
                    if (!msg.read) onMarkRead(msg.id)
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                    }}
                  >
                    <span className={`pill-tag ${badge.cls}`}>
                      <Icon size={12} /> {badge.label}
                    </span>
                    <span style={{ fontSize: '0.76rem', color: 'var(--navy-400)' }}>
                      {new Date(msg.createdAt).toLocaleDateString('es-VE', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '0.96rem', color: 'var(--navy-900)' }}>
                    {msg.title}
                  </div>
                  <p style={{ fontSize: '0.88rem', color: 'var(--navy-700)', whiteSpace: 'pre-wrap' }}>
                    {msg.body}
                  </p>
                  {!msg.read && (
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--teal-700)' }}>
                      Nuevo · Toca para marcar como leído
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
