import { useMemo, useState } from 'react'
import { AlertCircle, BookOpen, Calendar, Search } from 'lucide-react'
import { HEALTH_GUIDES } from '../data/clinicContent'

const CATEGORIES = ['Todas', 'Anticonceptivos', 'Embarazo', 'Ginecología', 'Prevención', 'Estudios']

export default function GuidesView({ highlightedGuideId, onSelectServiceForBooking }) {
  const [category, setCategory] = useState('Todas')
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return HEALTH_GUIDES.filter((g) => {
      const matchCat = category === 'Todas' || g.category === category
      const matchQuery =
        !q ||
        g.title.toLowerCase().includes(q) ||
        g.summary.toLowerCase().includes(q) ||
        g.highlights.some((h) => h.toLowerCase().includes(q))
      return matchCat && matchQuery
    })
  }, [category, query])

  return (
    <section aria-labelledby="guides-heading">
      <div className="section-header">
        <div>
          <p className="section-kicker">Educación para pacientes</p>
          <h1 id="guides-heading" className="section-title">
            Guía Básica de Salud Femenina
          </h1>
          <p className="section-subtitle">
            Información clara y confiable preparada para acompañar a las pacientes del Dr. Publio
            Alvarado entre consulta y consulta.
          </p>
        </div>
        <div style={{ position: 'relative', minWidth: 260, flex: '0 1 320px' }}>
          <Search
            size={16}
            color="var(--navy-400)"
            style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
          />
          <input
            type="search"
            className="input"
            style={{ paddingLeft: 36 }}
            placeholder="Buscar: pastilla, prenatal, citología..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="filter-bar">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`choice-chip ${category === cat ? 'selected-teal' : ''}`}
            onClick={() => setCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="guides-grid">
        {filtered.map((guide) => {
          const isHighlighted = highlightedGuideId === guide.id
          return (
            <article
              key={guide.id}
              id={guide.id}
              className="guide-card"
              style={
                isHighlighted
                  ? {
                      borderColor: 'var(--teal-600)',
                      boxShadow: '0 0 0 3px rgba(11, 125, 134, 0.16)',
                    }
                  : undefined
              }
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span className="pill-tag tag-teal">
                  <BookOpen size={12} /> {guide.category}
                </span>
                <span style={{ fontSize: '0.78rem', color: 'var(--navy-400)', fontWeight: 600 }}>
                  Lectura {guide.readTime}
                </span>
              </div>
              <h3>{guide.title}</h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--navy-500)' }}>{guide.summary}</p>
              <ul className="guide-list">
                {guide.highlights.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
              <div className="guide-alert">
                <AlertCircle
                  size={14}
                  style={{ display: 'inline', verticalAlign: '-2px', marginRight: 6 }}
                />
                {guide.alertNote}
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ marginTop: 'auto', alignSelf: 'flex-start' }}
                onClick={() => onSelectServiceForBooking(guide.serviceId)}
              >
                <Calendar size={14} /> Agendar esta consulta
              </button>
            </article>
          )
        })}
      </div>
    </section>
  )
}
