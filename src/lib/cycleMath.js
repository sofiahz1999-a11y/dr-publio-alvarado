export function pad(n) {
  return String(n).padStart(2, '0')
}

export function formatISODate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function parseISODate(iso) {
  if (!iso) return null
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return null
  return new Date(y, m - 1, d, 12, 0, 0)
}

export function addDaysISO(iso, delta) {
  const d = parseISODate(iso)
  if (!d) return ''
  d.setDate(d.getDate() + delta)
  return formatISODate(d)
}

export function diffDaysISO(isoA, isoB) {
  const a = parseISODate(isoA)
  const b = parseISODate(isoB)
  if (!a || !b) return 0
  return Math.round((a.getTime() - b.getTime()) / 86400000)
}

export function formatSpanishDate(iso, options = {}) {
  const d = parseISODate(iso)
  if (!d) return iso || ''
  return new Intl.DateTimeFormat('es-VE', {
    weekday: options.weekday ?? 'long',
    day: 'numeric',
    month: options.month ?? 'long',
    ...(options.year ? { year: 'numeric' } : {}),
  }).format(d)
}

export function formatShortMonthYear(year, monthIndex) {
  const d = new Date(year, monthIndex, 1, 12, 0, 0)
  const str = new Intl.DateTimeFormat('es-VE', { month: 'long', year: 'numeric' }).format(d)
  return str.charAt(0).toUpperCase() + str.slice(1)
}

export function formatPhoneForWhatsApp(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '')
  if (!digits) return ''
  if (digits.startsWith('0') && digits.length === 11) return `58${digits.slice(1)}`
  if (digits.length === 10 && digits.startsWith('4')) return `58${digits}`
  return digits
}

export function buildWhatsAppLink(phone, message) {
  const intl = formatPhoneForWhatsApp(phone)
  if (!intl) return ''
  return `https://wa.me/${intl}?text=${encodeURIComponent(message || '')}`
}

export function getBirthdayStatus(birthDateISO) {
  if (!birthDateISO) return { isToday: false, isThisMonth: false, label: '' }
  const parts = birthDateISO.split('-').map(Number)
  if (parts.length < 3) return { isToday: false, isThisMonth: false, label: '' }
  const [, month, day] = parts
  const today = new Date()
  const isToday = today.getMonth() + 1 === month && today.getDate() === day
  const isThisMonth = today.getMonth() + 1 === month
  const d = new Date(2000, month - 1, day, 12)
  const label = new Intl.DateTimeFormat('es-VE', { day: 'numeric', month: 'short' }).format(d)
  return { isToday, isThisMonth, label }
}

/**
 * Pure menstrual cycle prediction engine.
 * Computes cycle day, phase, fertile window, ovulation date, predicted periods,
 * and contraceptive pill streak / adherence stats.
 */
export function computeCycleInsights(patient, logs = {}, referenceISO = formatISODate(new Date())) {
  const cycleLength = Math.max(21, Math.min(45, Number(patient?.cycleLength) || 28))
  const periodLength = Math.max(2, Math.min(10, Number(patient?.periodLength) || 5))

  // Determine anchor period start from logged period clusters or patient.lastPeriodStart
  const periodDates = Object.entries(logs)
    .filter(([, entry]) => Boolean(entry?.periodFlow))
    .map(([d]) => d)
    .sort()

  let anchorStart = patient?.lastPeriodStart || ''
  if (periodDates.length > 0) {
    let clusterStart = periodDates[0]
    let prev = parseISODate(periodDates[0]).getTime()
    for (let i = 1; i < periodDates.length; i++) {
      const cur = parseISODate(periodDates[i]).getTime()
      if (Math.round((cur - prev) / 86400000) > 2) {
        clusterStart = periodDates[i]
      }
      prev = cur
    }
    anchorStart = clusterStart
  }

  // Pill statistics (last 30 days + consecutive streak up to today/yesterday)
  let pillStreak = 0
  let cursor = referenceISO
  const todayTaken = logs[referenceISO]?.pillStatus === 'taken'
  if (!todayTaken) {
    cursor = addDaysISO(referenceISO, -1)
  }
  for (let i = 0; i < 90; i++) {
    if (logs[cursor]?.pillStatus === 'taken') {
      pillStreak++
      cursor = addDaysISO(cursor, -1)
    } else {
      break
    }
  }

  let takenLast30 = 0
  let intimacyThisMonth = 0
  const currentMonthPrefix = referenceISO.slice(0, 7)
  for (let i = 0; i < 30; i++) {
    const d = addDaysISO(referenceISO, -i)
    if (logs[d]?.pillStatus === 'taken') takenLast30++
  }
  for (const [d, entry] of Object.entries(logs)) {
    if (d.startsWith(currentMonthPrefix) && entry?.intimacy) {
      intimacyThisMonth++
    }
  }

  // Pill pack day (1..packType)
  const packType = Number(patient?.pillPackType) === 21 ? 21 : 28
  let pillPackDay = null
  if (patient?.usesPill && patient?.pillPackStart) {
    const delta = diffDaysISO(referenceISO, patient.pillPackStart)
    if (delta >= 0) {
      pillPackDay = (delta % packType) + 1
    }
  }

  if (!anchorStart) {
    return {
      hasAnchor: false,
      cycleLength,
      periodLength,
      cycleDay: null,
      daysUntilNextPeriod: null,
      nextPeriodStart: '',
      ovulationDate: '',
      phase: {
        name: 'Sin período registrado aún',
        tone: 'neutral',
        tip: 'Marca el primer día de tu último período en el calendario para calcular tus días fértiles y próximo ciclo.',
      },
      predictedPeriods: new Set(),
      fertileDays: new Set(),
      ovulationDays: new Set(),
      pillStreak,
      takenLast30,
      pillPackDay,
      packType,
      intimacyThisMonth,
    }
  }

  // Build predicted sets for previous cycle, current cycle, and next 3 cycles
  const predictedPeriods = new Set()
  const fertileDays = new Set()
  const ovulationDays = new Set()

  const rawDiff = diffDaysISO(referenceISO, anchorStart)
  const cyclesElapsed = Math.floor(rawDiff / cycleLength)
  const currentCycleStart = addDaysISO(anchorStart, cyclesElapsed * cycleLength)
  const cycleDay = diffDaysISO(referenceISO, currentCycleStart) + 1
  const nextPeriodStart = addDaysISO(currentCycleStart, cycleLength)
  const daysUntilNextPeriod = Math.max(0, diffDaysISO(nextPeriodStart, referenceISO))

  for (let c = -1; c <= 4; c++) {
    const cStart = addDaysISO(currentCycleStart, c * cycleLength)
    // Predicted period days (skip already-logged period days when rendering)
    for (let p = 0; p < periodLength; p++) {
      predictedPeriods.add(addDaysISO(cStart, p))
    }
    const ovOffset = Math.max(8, cycleLength - 14)
    const ovDate = addDaysISO(cStart, ovOffset)
    ovulationDays.add(ovDate)
    for (let f = ovOffset - 5; f <= ovOffset + 1; f++) {
      fertileDays.add(addDaysISO(cStart, f))
    }
  }

  const currentOvOffset = Math.max(8, cycleLength - 14)
  const ovulationDate = addDaysISO(currentCycleStart, currentOvOffset)

  let phase
  if (logs[referenceISO]?.periodFlow || cycleDay <= periodLength) {
    phase = {
      name: 'Período menstrual',
      tone: 'rose',
      tip: 'Hidrátate bien y registra intensidad del flujo y síntomas para comentarlos en tu consulta.',
    }
  } else if (cycleDay === currentOvOffset + 1) {
    phase = {
      name: 'Día estimado de ovulación',
      tone: 'aqua',
      tip: 'Punto de máxima fertilidad estimada. Si tomas anticonceptivos diarios correctamente, la ovulación queda inhibida.',
    }
  } else if (cycleDay >= currentOvOffset - 4 && cycleDay <= currentOvOffset + 2) {
    phase = {
      name: 'Ventana fértil',
      tone: 'aqua',
      tip: 'Días con mayor probabilidad de embarazo si no utilizas un método anticonceptivo regular.',
    }
  } else if (cycleDay < currentOvOffset - 4) {
    phase = {
      name: 'Fase folicular',
      tone: 'teal',
      tip: 'Tu cuerpo se recupera tras el período y prepara un nuevo ciclo. Buen momento para agendar citología o colposcopia.',
    }
  } else {
    phase = {
      name: 'Fase lútea',
      tone: 'gold',
      tip: 'Etapa previa al próximo período. Registra cambios de ánimo, cólicos o sensibilidad mamaria.',
    }
  }

  return {
    hasAnchor: true,
    cycleLength,
    periodLength,
    cycleDay,
    daysUntilNextPeriod,
    nextPeriodStart,
    ovulationDate,
    phase,
    predictedPeriods,
    fertileDays,
    ovulationDays,
    pillStreak,
    takenLast30,
    pillPackDay,
    packType,
    intimacyThisMonth,
  }
}

export function getMonthGrid(year, monthIndex) {
  const firstDay = new Date(year, monthIndex, 1, 12, 0, 0)
  const lastDay = new Date(year, monthIndex + 1, 0, 12, 0, 0)
  // Monday = 0 ... Sunday = 6
  const startWeekday = (firstDay.getDay() + 6) % 7
  const totalDays = lastDay.getDate()
  const cells = []

  for (let i = 0; i < startWeekday; i++) {
    cells.push(null)
  }
  for (let d = 1; d <= totalDays; d++) {
    cells.push(formatISODate(new Date(year, monthIndex, d, 12, 0, 0)))
  }
  while (cells.length % 7 !== 0) {
    cells.push(null)
  }
  return cells
}
