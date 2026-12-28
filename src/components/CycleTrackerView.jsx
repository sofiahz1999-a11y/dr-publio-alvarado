import { useMemo, useState } from 'react'
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Droplets,
  Heart,
  HelpCircle,
  Pill,
  Settings,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { CYCLE_MOODS, CYCLE_SYMPTOMS } from '../data/clinicContent'
import {
  computeCycleInsights,
  formatISODate,
  formatShortMonthYear,
  formatSpanishDate,
  getMonthGrid,
} from '../lib/cycleMath'

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

const FLOW_OPTIONS = [
  { id: '', label: 'Sin período' },
  { id: 'light', label: 'Ligero' },
  { id: 'medium', label: 'Moderado' },
  { id: 'heavy', label: 'Abundante' },
]

export default function CycleTrackerView({
  patient,
  logs,
  onSaveDay,
  onUpdatePatientSettings,
  onOpenGuide,
  onOpenRegister,
  onNavigateBooking,
}) {
  const todayISO = formatISODate(new Date())
  const now = new Date()
  const [viewYear, setViewYear] = useState(now.getFullYear())
  const [viewMonth, setViewMonth] = useState(now.getMonth())
  const [selectedDate, setSelectedDate] = useState(todayISO)
  const [showSettings, setShowSettings] = useState(false)
  const [saving, setSaving] = useState(false)

  const [settingsDraft, setSettingsDraft] = useState({
    cycleLength: patient?.cycleLength || 28,
    periodLength: patient?.periodLength || 5,
    usesPill: Boolean(patient?.usesPill),
    pillPackType: patient?.pillPackType || 28,
    pillReminderTime: patient?.pillReminderTime || '21:00',
    pillPackStart: patient?.pillPackStart || todayISO,
  })

  const insights = useMemo(
    () => computeCycleInsights(patient, logs, todayISO),
    [patient, logs, todayISO]
  )

  const monthCells = useMemo(() => getMonthGrid(viewYear, viewMonth), [viewYear, viewMonth])

  const selectedEntry = logs[selectedDate] || {
    periodFlow: '',
    intimacy: '',
    pillStatus: '',
    pillTime: '',
    symptoms: [],
    mood: '',
    note: '',
  }

  const todayEntry = logs[todayISO] || {}

  async function patchDay(dateISO, partial) {
    if (!patient) {
      onOpenRegister()
      return
    }
    setSaving(true)
    try {
      await onSaveDay(dateISO, partial)
    } finally {
      setSaving(false)
    }
  }

  function handlePrevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11)
      setViewYear((y) => y - 1)
    } else {
      setViewMonth((m) => m - 1)
    }
  }

  function handleNextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0)
      setViewYear((y) => y + 1)
    } else {
      setViewMonth((m) => m + 1)
    }
  }

  function jumpToToday() {
    const d = new Date()
    setViewYear(d.getFullYear())
    setViewMonth(d.getMonth())
    setSelectedDate(todayISO)
  }

  function toggleTodayPeriod() {
    patchDay(todayISO, { periodFlow: todayEntry.periodFlow ? '' : 'medium' })
    setSelectedDate(todayISO)
  }

  function toggleTodayHeart() {
    // Cycle through '' -> 'protected' -> 'unprotected' -> ''
    const next =
      !todayEntry.intimacy
        ? 'protected'
        : todayEntry.intimacy === 'protected'
        ? 'unprotected'
        : ''
    patchDay(todayISO, { intimacy: next })
    setSelectedDate(todayISO)
  }

  function toggleTodayPill() {
    const timeNow = new Date().toLocaleTimeString('es-VE', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
    const nextStatus = todayEntry.pillStatus === 'taken' ? '' : 'taken'
    patchDay(todayISO, {
      pillStatus: nextStatus,
      pillTime: nextStatus === 'taken' ? timeNow : '',
    })
    setSelectedDate(todayISO)
  }

  function toggleSymptom(symptom) {
    const current = selectedEntry.symptoms || []
    const next = current.includes(symptom)
      ? current.filter((s) => s !== symptom)
      : [...current, symptom]
    patchDay(selectedDate, { symptoms: next })
  }

  async function handleSaveSettings(e) {
    e.preventDefault()
    if (!patient) return
    await onUpdatePatientSettings({
      cycleLength: Number(settingsDraft.cycleLength) || 28,
      periodLength: Number(settingsDraft.periodLength) || 5,
      usesPill: Boolean(settingsDraft.usesPill),
      pillPackType: Number(settingsDraft.pillPackType) === 21 ? 21 : 28,
      pillReminderTime: settingsDraft.pillReminderTime || '21:00',
      pillPackStart: settingsDraft.pillPackStart || todayISO,
    })
    setShowSettings(false)
  }

  // SVG Ring math
  const radius = 54
  const circumference = 2 * Math.PI * radius
  const progressRatio = insights.hasAnchor
    ? Math.min(1, Math.max(0.05, insights.cycleDay / insights.cycleLength))
    : 0.15
  const dashOffset = circumference * (1 - progressRatio)
  const ringColor =
    insights.phase.tone === 'rose'
      ? '#d44068'
      : insights.phase.tone === 'aqua'
      ? '#0d949b'
      : insights.phase.tone === 'gold'
      ? '#bd8022'
      : '#0b7d86'

  return (
    <section aria-labelledby="cycle-heading">
      <div className="section-header">
        <div>
          <p className="section-kicker">Seguimiento femenino privado</p>
          <h1 id="cycle-heading" className="section-title">
            Mi Ciclo, Corazoncito y Pastilla
          </h1>
          <p className="section-subtitle">
            Registra tus días de período, coloca el corazoncito los días de intimidad y lleva al día
            tu pastilla anticonceptiva para compartir un resumen claro en tu consulta.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            id="btn-cycle-settings"
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setSettingsDraft({
                cycleLength: patient?.cycleLength || 28,
                periodLength: patient?.periodLength || 5,
                usesPill: Boolean(patient?.usesPill),
                pillPackType: patient?.pillPackType || 28,
                pillReminderTime: patient?.pillReminderTime || '21:00',
                pillPackStart: patient?.pillPackStart || todayISO,
              })
              setShowSettings((v) => !v)
            }}
          >
            <Settings size={16} /> Ajustes del ciclo
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onNavigateBooking('consulta-ginecologica')}
          >
            <Calendar size={16} /> Consultar con el Dr. Publio
          </button>
        </div>
      </div>

      {/* Optional Settings Panel */}
      {showSettings && (
        <form className="card" style={{ marginBottom: 20 }} onSubmit={handleSaveSettings}>
          <h2 style={{ fontSize: '1.2rem', marginBottom: 14 }}>
            Configuración de tu ciclo y pastilla anticonceptiva
          </h2>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))',
              gap: 14,
            }}
          >
            <div className="field">
              <label htmlFor="cfg-cycle-len">Duración promedio del ciclo (días)</label>
              <input
                id="cfg-cycle-len"
                type="number"
                min={21}
                max={45}
                className="input"
                value={settingsDraft.cycleLength}
                onChange={(e) =>
                  setSettingsDraft((s) => ({ ...s, cycleLength: e.target.value }))
                }
              />
            </div>
            <div className="field">
              <label htmlFor="cfg-period-len">Duración de tu período (días)</label>
              <input
                id="cfg-period-len"
                type="number"
                min={2}
                max={10}
                className="input"
                value={settingsDraft.periodLength}
                onChange={(e) =>
                  setSettingsDraft((s) => ({ ...s, periodLength: e.target.value }))
                }
              />
            </div>
            <div className="field">
              <label htmlFor="cfg-uses-pill">¿Tomas pastilla anticonceptiva?</label>
              <select
                id="cfg-uses-pill"
                className="select"
                value={settingsDraft.usesPill ? 'yes' : 'no'}
                onChange={(e) =>
                  setSettingsDraft((s) => ({ ...s, usesPill: e.target.value === 'yes' }))
                }
              >
                <option value="yes">Sí, llevar control diario</option>
                <option value="no">No actualmente</option>
              </select>
            </div>
            {settingsDraft.usesPill && (
              <>
                <div className="field">
                  <label htmlFor="cfg-pack-type">Tipo de blíster</label>
                  <select
                    id="cfg-pack-type"
                    className="select"
                    value={settingsDraft.pillPackType}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({ ...s, pillPackType: Number(e.target.value) }))
                    }
                  >
                    <option value={28}>28 pastillas (toma continua)</option>
                    <option value={21}>21 pastillas (con 7 días de pausa)</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="cfg-pill-time">Hora habitual de toma</label>
                  <input
                    id="cfg-pill-time"
                    type="time"
                    className="input"
                    value={settingsDraft.pillReminderTime}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({ ...s, pillReminderTime: e.target.value }))
                    }
                  />
                </div>
                <div className="field">
                  <label htmlFor="cfg-pack-start">Inicio del blíster actual</label>
                  <input
                    id="cfg-pack-start"
                    type="date"
                    className="input"
                    value={settingsDraft.pillPackStart}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({ ...s, pillPackStart: e.target.value }))
                    }
                  />
                </div>
              </>
            )}
          </div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 16 }}>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setShowSettings(false)}
            >
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary btn-sm">
              <Check size={16} /> Guardar configuración
            </button>
          </div>
        </form>
      )}

      {/* Cycle Summary Hero Ring */}
      <div className="cycle-hero">
        <div className="cycle-ring-wrap" aria-label="Progreso de tu ciclo menstrual">
          <svg width="128" height="128" viewBox="0 0 128 128">
            <circle
              cx="64"
              cy="64"
              r={radius}
              fill="none"
              stroke="rgba(19, 37, 59, 0.08)"
              strokeWidth="10"
            />
            <circle
              cx="64"
              cy="64"
              r={radius}
              fill="none"
              stroke={ringColor}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 64 64)"
              style={{ transition: 'stroke-dashoffset 400ms ease, stroke 260ms ease' }}
            />
          </svg>
          <div className="cycle-ring-center">
            <span className="cycle-day-num">
              {insights.hasAnchor ? `Día ${insights.cycleDay}` : '—'}
            </span>
            <span className="cycle-day-label">
              {insights.hasAnchor ? `de ${insights.cycleLength}` : 'Sin inicio'}
            </span>
          </div>
        </div>

        <div>
          <span
            className={`pill-tag ${
              insights.phase.tone === 'rose'
                ? 'tag-rose'
                : insights.phase.tone === 'aqua'
                ? 'tag-aqua'
                : insights.phase.tone === 'gold'
                ? 'tag-gold'
                : 'tag-teal'
            }`}
          >
            <Sparkles size={13} /> {insights.phase.name}
          </span>
          <h2 style={{ fontSize: '1.38rem', marginTop: 8 }}>
            {insights.hasAnchor
              ? `Próximo período estimado en ${insights.daysUntilNextPeriod} ${
                  insights.daysUntilNextPeriod === 1 ? 'día' : 'días'
                }`
              : 'Marca tu último período en el calendario'}
          </h2>
          <p style={{ color: 'var(--navy-500)', fontSize: '0.9rem', marginTop: 6 }}>
            {insights.phase.tip}
          </p>
          <div className="cycle-stats-pills">
            {insights.nextPeriodStart && (
              <span className="pill-tag tag-rose">
                <Droplets size={13} /> Est. {formatSpanishDate(insights.nextPeriodStart, { weekday: 'short', month: 'short' })}
              </span>
            )}
            <span className="pill-tag tag-rose">
              <Heart size={13} fill="currentColor" /> {insights.intimacyThisMonth}{' '}
              {insights.intimacyThisMonth === 1 ? 'día' : 'días'} este mes
            </span>
            <span className="pill-tag tag-gold">
              <Pill size={13} /> Racha pastilla: {insights.pillStreak}{' '}
              {insights.pillStreak === 1 ? 'día' : 'días'}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end' }}>
          {patient?.usesPill && (
            <div
              style={{
                background: 'var(--gold-50)',
                border: '1px solid var(--gold-100)',
                borderRadius: 14,
                padding: '10px 14px',
                textAlign: 'right',
              }}
            >
              <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--gold-700)' }}>
                RECORDATORIO PASTILLA
              </div>
              <div style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--navy-900)' }}>
                <Clock size={14} style={{ display: 'inline', verticalAlign: '-2px' }} />{' '}
                {patient.pillReminderTime || '21:00'}
              </div>
              {insights.pillPackDay && (
                <div style={{ fontSize: '0.78rem', color: 'var(--navy-500)' }}>
                  Pastilla {insights.pillPackDay} de {insights.packType}
                </div>
              )}
            </div>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onOpenGuide('guide-pill-missed')}
          >
            <HelpCircle size={15} /> ¿Olvidaste una pastilla?
          </button>
        </div>
      </div>

      {/* 1-Tap Daily Check-in Strip */}
      <div className="quick-checkin-bar">
        <button
          id="quick-period-btn"
          type="button"
          className={`checkin-btn ${todayEntry.periodFlow ? 'active-period' : ''}`}
          onClick={toggleTodayPeriod}
        >
          <span className="checkin-icon period">
            <Droplets size={20} />
          </span>
          <div>
            <div className="checkin-title">
              {todayEntry.periodFlow ? 'Período marcado hoy' : 'Marcar período hoy'}
            </div>
            <div className="checkin-sub">
              {todayEntry.periodFlow
                ? `Flujo ${
                    todayEntry.periodFlow === 'light'
                      ? 'ligero'
                      : todayEntry.periodFlow === 'heavy'
                      ? 'abundante'
                      : 'moderado'
                  } · Toca para quitar`
                : 'Registra inicio o día de menstruación'}
            </div>
          </div>
        </button>

        <button
          id="quick-heart-btn"
          type="button"
          className={`checkin-btn ${todayEntry.intimacy ? 'active-heart' : ''}`}
          onClick={toggleTodayHeart}
        >
          <span className="checkin-icon heart">
            <Heart size={20} fill={todayEntry.intimacy ? 'currentColor' : 'none'} />
          </span>
          <div>
            <div className="checkin-title">
              {todayEntry.intimacy === 'protected'
                ? 'Corazoncito hoy · Protegido'
                : todayEntry.intimacy === 'unprotected'
                ? 'Corazoncito hoy · Sin protección'
                : 'Colocar corazoncito hoy'}
            </div>
            <div className="checkin-sub">
              {todayEntry.intimacy
                ? 'Toca de nuevo para alternar o quitar'
                : 'Marca los días con intimidad en tu calendario'}
            </div>
          </div>
        </button>

        <button
          id="quick-pill-btn"
          type="button"
          className={`checkin-btn ${todayEntry.pillStatus === 'taken' ? 'active-pill' : ''}`}
          onClick={toggleTodayPill}
        >
          <span className="checkin-icon pill">
            {todayEntry.pillStatus === 'taken' ? <Check size={20} /> : <Pill size={20} />}
          </span>
          <div>
            <div className="checkin-title">
              {todayEntry.pillStatus === 'taken'
                ? `Pastilla tomada hoy${todayEntry.pillTime ? ` (${todayEntry.pillTime})` : ''}`
                : 'Marcar pastilla tomada hoy'}
            </div>
            <div className="checkin-sub">
              {todayEntry.pillStatus === 'taken'
                ? `¡Excelente! Racha actual: ${insights.pillStreak} días`
                : 'Lleva el control diario de tu anticonceptivo'}
            </div>
          </div>
        </button>
      </div>

      {/* Main Calendar + Day Detail Inspector */}
      <div className="cycle-workspace">
        <div className="card">
          <div className="calendar-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                className="icon-btn"
                aria-label="Mes anterior"
                onClick={handlePrevMonth}
              >
                <ChevronLeft size={18} />
              </button>
              <h2 className="calendar-month-title">
                {formatShortMonthYear(viewYear, viewMonth)}
              </h2>
              <button
                type="button"
                className="icon-btn"
                aria-label="Mes siguiente"
                onClick={handleNextMonth}
              >
                <ChevronRight size={18} />
              </button>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={jumpToToday}>
              Hoy
            </button>
          </div>

          <div className="calendar-weekdays">
            {WEEKDAYS.map((wd) => (
              <div key={wd} className="calendar-weekday">
                {wd}
              </div>
            ))}
          </div>

          <div className="calendar-grid">
            {monthCells.map((dateISO, idx) => {
              if (!dateISO) {
                return <div key={`empty-${idx}`} className="cal-cell empty" />
              }
              const entry = logs[dateISO] || {}
              const dayNumber = Number(dateISO.slice(8, 10))
              const isToday = dateISO === todayISO
              const isSelected = dateISO === selectedDate
              const isLoggedPeriod = Boolean(entry.periodFlow)
              const isPredictedPeriod =
                !isLoggedPeriod && insights.predictedPeriods.has(dateISO) && dateISO >= todayISO
              const isOvulation = !isLoggedPeriod && insights.ovulationDays.has(dateISO)
              const isFertile = !isLoggedPeriod && !isOvulation && insights.fertileDays.has(dateISO)

              const classes = [
                'cal-cell',
                isToday ? 'is-today' : '',
                isSelected ? 'is-selected' : '',
                isLoggedPeriod ? 'period-logged' : '',
                isPredictedPeriod ? 'period-predicted' : '',
                isOvulation ? 'ovulation-day' : '',
                isFertile ? 'fertile-day' : '',
              ]
                .filter(Boolean)
                .join(' ')

              return (
                <button
                  key={dateISO}
                  type="button"
                  className={classes}
                  onClick={() => setSelectedDate(dateISO)}
                  aria-label={`Día ${dayNumber} de ${formatShortMonthYear(viewYear, viewMonth)}`}
                >
                  <span className="cal-day-num">{dayNumber}</span>
                  <div className="cal-markers">
                    {entry.intimacy && (
                      <span
                        className="marker-heart"
                        title={
                          entry.intimacy === 'protected'
                            ? 'Intimidad con protección'
                            : 'Intimidad sin protección'
                        }
                      >
                        <Heart size={13} fill="currentColor" />
                      </span>
                    )}
                    {entry.pillStatus === 'taken' && (
                      <span className="marker-pill" title="Pastilla tomada">
                        <Pill size={13} />
                      </span>
                    )}
                    {entry.pillStatus === 'missed' && (
                      <span className="marker-pill missed" title="Pastilla olvidada">
                        <Pill size={13} />
                      </span>
                    )}
                    {((entry.symptoms && entry.symptoms.length > 0) || entry.note) && (
                      <span className="marker-dot" title="Síntomas o nota registrada" />
                    )}
                  </div>
                </button>
              )
            })}
          </div>

          <div className="calendar-legend">
            <span className="legend-item">
              <span
                className="legend-swatch"
                style={{ background: 'var(--rose-100)', border: '1px solid var(--rose-500)' }}
              />
              Período registrado
            </span>
            <span className="legend-item">
              <span
                className="legend-swatch"
                style={{ background: 'var(--rose-50)', border: '1.5px dashed var(--rose-500)' }}
              />
              Período estimado
            </span>
            <span className="legend-item">
              <span
                className="legend-swatch"
                style={{ background: 'var(--aqua-100)', border: '1px solid var(--aqua-600)' }}
              />
              Ventana fértil / Ovulación
            </span>
            <span className="legend-item">
              <Heart size={13} fill="#d44068" color="#d44068" /> Corazoncito (intimidad)
            </span>
            <span className="legend-item">
              <Pill size={13} color="#996515" /> Pastilla anticonceptiva
            </span>
          </div>

          {/* Contraceptive Pill Blister Tracker */}
          {patient?.usesPill && (
            <div
              style={{
                marginTop: 20,
                paddingTop: 18,
                borderTop: '1px solid var(--border-subtle)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <h3 style={{ fontSize: '1.05rem', fontFamily: 'var(--font-sans)', fontWeight: 700 }}>
                    Tu blíster de {insights.packType} pastillas
                  </h3>
                  <p style={{ fontSize: '0.82rem', color: 'var(--navy-500)' }}>
                    {insights.takenLast30} tomas registradas en los últimos 30 días · Racha:{' '}
                    <strong>{insights.pillStreak} días</strong>
                  </p>
                </div>
                <span className="pill-tag tag-gold">
                  <Pill size={13} /> Toma diaria {patient.pillReminderTime || '21:00'}
                </span>
              </div>
              <div className="pill-pack-grid">
                {Array.from({ length: insights.packType }, (_, i) => {
                  const num = i + 1
                  const isCurrent = insights.pillPackDay === num
                  const isDone =
                    insights.pillPackDay !== null &&
                    (num < insights.pillPackDay ||
                      (num === insights.pillPackDay && todayEntry.pillStatus === 'taken'))
                  return (
                    <div
                      key={num}
                      className={`pill-dot ${isDone ? 'taken' : ''} ${isCurrent ? 'current' : ''}`}
                      title={`Pastilla ${num}`}
                    >
                      {isDone ? <Check size={13} /> : num}
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Panel: Selected Day Inspector */}
        <aside className="card" aria-label="Detalle del día seleccionado">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              marginBottom: 6,
            }}
          >
            <div>
              <p className="section-kicker" style={{ marginBottom: 2 }}>
                Registro del día
              </p>
              <h2 style={{ fontSize: '1.22rem', textTransform: 'capitalize' }}>
                {formatSpanishDate(selectedDate, { weekday: 'long', month: 'long' })}
              </h2>
            </div>
            {saving && <span className="pill-tag tag-teal">Guardando...</span>}
          </div>

          {/* Period Flow */}
          <div className="inspector-section">
            <div className="inspector-label">
              <Droplets size={14} color="var(--rose-600)" /> Período menstrual
            </div>
            <div className="option-row">
              {FLOW_OPTIONS.map((opt) => (
                <button
                  key={opt.id || 'none'}
                  type="button"
                  className={`choice-chip ${
                    selectedEntry.periodFlow === opt.id && opt.id ? 'selected-rose' : ''
                  }`}
                  onClick={() => patchDay(selectedDate, { periodFlow: opt.id })}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Intimacy Heart ❤️ */}
          <div className="inspector-section">
            <div className="inspector-label">
              <Heart size={14} fill="var(--rose-600)" color="var(--rose-600)" /> Intimidad
              (corazoncito)
            </div>
            <div className="option-row">
              <button
                type="button"
                className={`choice-chip ${
                  selectedEntry.intimacy === 'protected' ? 'selected-rose' : ''
                }`}
                onClick={() =>
                  patchDay(selectedDate, {
                    intimacy: selectedEntry.intimacy === 'protected' ? '' : 'protected',
                  })
                }
              >
                <Heart size={14} fill="currentColor" /> Con protección
                <ShieldCheck size={14} />
              </button>
              <button
                type="button"
                className={`choice-chip ${
                  selectedEntry.intimacy === 'unprotected' ? 'selected-rose' : ''
                }`}
                onClick={() =>
                  patchDay(selectedDate, {
                    intimacy: selectedEntry.intimacy === 'unprotected' ? '' : 'unprotected',
                  })
                }
              >
                <Heart size={14} fill="currentColor" /> Sin protección
              </button>
              {selectedEntry.intimacy && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => patchDay(selectedDate, { intimacy: '' })}
                >
                  Quitar
                </button>
              )}
            </div>
          </div>

          {/* Contraceptive Pill 💊 */}
          <div className="inspector-section">
            <div className="inspector-label">
              <Pill size={14} color="var(--gold-700)" /> Pastilla anticonceptiva
            </div>
            <div className="option-row">
              <button
                type="button"
                className={`choice-chip ${
                  selectedEntry.pillStatus === 'taken' ? 'selected-gold' : ''
                }`}
                onClick={() =>
                  patchDay(selectedDate, {
                    pillStatus: selectedEntry.pillStatus === 'taken' ? '' : 'taken',
                    pillTime:
                      selectedEntry.pillStatus === 'taken'
                        ? ''
                        : patient?.pillReminderTime || '21:00',
                  })
                }
              >
                <Check size={14} /> Tomada
              </button>
              <button
                type="button"
                className={`choice-chip ${
                  selectedEntry.pillStatus === 'missed' ? 'selected-teal' : ''
                }`}
                onClick={() =>
                  patchDay(selectedDate, {
                    pillStatus: selectedEntry.pillStatus === 'missed' ? '' : 'missed',
                    pillTime: '',
                  })
                }
              >
                Olvidada
              </button>
            </div>
            {selectedEntry.pillStatus === 'missed' && (
              <div className="guide-alert" style={{ marginTop: 10 }}>
                Si pasaron menos de 12 h, tómala de inmediato. Si pasaron más de 12 h, usa respaldo
                por 7 días.{' '}
                <button
                  type="button"
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--teal-700)',
                    fontWeight: 700,
                    padding: 0,
                    textDecoration: 'underline',
                  }}
                  onClick={() => onOpenGuide('guide-pill-missed')}
                >
                  Ver guía completa
                </button>
              </div>
            )}
          </div>

          {/* Symptoms */}
          <div className="inspector-section">
            <div className="inspector-label">Síntomas</div>
            <div className="option-row">
              {CYCLE_SYMPTOMS.map((sym) => {
                const active = (selectedEntry.symptoms || []).includes(sym)
                return (
                  <button
                    key={sym}
                    type="button"
                    className={`choice-chip ${active ? 'selected-teal' : ''}`}
                    onClick={() => toggleSymptom(sym)}
                  >
                    {sym}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Mood */}
          <div className="inspector-section">
            <div className="inspector-label">Estado de ánimo</div>
            <div className="option-row">
              {CYCLE_MOODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`choice-chip ${selectedEntry.mood === m.id ? 'selected-teal' : ''}`}
                  onClick={() =>
                    patchDay(selectedDate, { mood: selectedEntry.mood === m.id ? '' : m.id })
                  }
                >
                  <span>{m.emoji}</span> {m.id}
                </button>
              ))}
            </div>
          </div>

          {/* Private Note */}
          <div className="inspector-section">
            <div className="field">
              <label htmlFor="cycle-day-note">Nota para tu consulta con el Dr. Publio</label>
              <textarea
                id="cycle-day-note"
                className="textarea"
                style={{ minHeight: 74 }}
                placeholder="Ej. dolor leve en la mañana, duda sobre cambio de anticonceptivo..."
                value={selectedEntry.note || ''}
                onChange={(e) => patchDay(selectedDate, { note: e.target.value })}
              />
            </div>
          </div>
        </aside>
      </div>
    </section>
  )
}
