import {
  buildWhatsAppLink,
  formatISODate,
  formatPhoneForWhatsApp,
  pad,
} from './cycleMath'

const STORAGE_KEY = 'dr_publio_alvarado_clinic_db_v1'

function addDays(date, days) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0)
  d.setDate(d.getDate() + days)
  return d
}

function nextConsultationDate(fromDate, offsetCount = 0) {
  const allowed = new Set([1, 3, 5])
  let found = 0
  let cursor = addDays(fromDate, 1)
  for (let i = 0; i < 40; i++) {
    if (allowed.has(cursor.getDay())) {
      if (found === offsetCount) return formatISODate(cursor)
      found++
    }
    cursor = addDays(cursor, 1)
  }
  return formatISODate(addDays(fromDate, 2))
}

function uid(prefix) {
  return `${prefix}-${Math.random().toString(16).slice(2, 10)}`
}

function personalizeText(template, patient, extra = {}) {
  const firstName = (patient?.fullName || 'Paciente').trim().split(/\s+/)[0]
  return String(template || '')
    .replaceAll('{nombre}', firstName)
    .replaceAll('{nombre_completo}', patient?.fullName || '')
    .replaceAll('{telefono}', patient?.phone || '')
    .replaceAll('{fecha}', extra.date || '')
    .replaceAll('{hora}', extra.time || '')
    .replaceAll('{servicio}', extra.serviceName || '')
}

function buildSeedDb() {
  const today = new Date()
  const todayISO = formatISODate(today)
  const monthStr = pad(today.getMonth() + 1)
  const dayStr = pad(today.getDate())
  const inTwoDays = addDays(today, 2)
  const lastPeriodStart = formatISODate(addDays(today, -12))

  const patients = [
    {
      id: 'pat-1',
      fullName: 'María Gabriela Mendoza',
      phone: '0424-5182934',
      birthDate: `1996-${monthStr}-${pad(Math.min(28, today.getDate() + 3 > 28 ? 15 : today.getDate() + 3))}`,
      email: 'mariagabriela@ejemplo.com',
      cycleLength: 28,
      periodLength: 5,
      lastPeriodStart,
      usesPill: true,
      pillPackType: 28,
      pillReminderTime: '21:00',
      pillPackStart: lastPeriodStart,
      receiveMessages: true,
      notes: 'Control ginecológico anual. Toma anticonceptivos orales diarios.',
      createdAt: addDays(today, -90).toISOString(),
    },
    {
      id: 'pat-2',
      fullName: 'Valeria Sofía Castillo',
      phone: '0414-5291044',
      birthDate: `1993-${monthStr}-${dayStr}`,
      email: 'valeriacastillo@ejemplo.com',
      cycleLength: 29,
      periodLength: 4,
      lastPeriodStart: formatISODate(addDays(today, -18)),
      usesPill: false,
      pillPackType: 28,
      pillReminderTime: '20:30',
      pillPackStart: '',
      receiveMessages: true,
      notes: 'Control prenatal — 22 semanas de gestación.',
      createdAt: addDays(today, -120).toISOString(),
    },
    {
      id: 'pat-3',
      fullName: 'Camila Alejandra Rojas',
      phone: '0412-5408812',
      birthDate: `1998-${pad(inTwoDays.getMonth() + 1)}-${pad(inTwoDays.getDate())}`,
      email: 'camilarojas@ejemplo.com',
      cycleLength: 28,
      periodLength: 5,
      lastPeriodStart: formatISODate(addDays(today, -7)),
      usesPill: true,
      pillPackType: 21,
      pillReminderTime: '22:00',
      pillPackStart: formatISODate(addDays(today, -7)),
      receiveMessages: true,
      notes: 'Primera citología y asesoría anticonceptiva.',
      createdAt: addDays(today, -65).toISOString(),
    },
    {
      id: 'pat-4',
      fullName: 'Daniela Valentina Pérez',
      phone: '0424-5731902',
      birthDate: '1991-06-14',
      email: 'danielaperez@ejemplo.com',
      cycleLength: 30,
      periodLength: 5,
      lastPeriodStart: formatISODate(addDays(today, -20)),
      usesPill: false,
      pillPackType: 28,
      pillReminderTime: '21:00',
      pillPackStart: '',
      receiveMessages: true,
      notes: 'Ecografía pélvica de seguimiento.',
      createdAt: addDays(today, -45).toISOString(),
    },
    {
      id: 'pat-5',
      fullName: 'Andrea Carolina Giménez',
      phone: '0414-5612290',
      birthDate: '1989-09-22',
      email: 'andreagimenez@ejemplo.com',
      cycleLength: 27,
      periodLength: 4,
      lastPeriodStart: formatISODate(addDays(today, -5)),
      usesPill: true,
      pillPackType: 28,
      pillReminderTime: '08:00',
      pillPackStart: formatISODate(addDays(today, -5)),
      receiveMessages: true,
      notes: 'Control colposcópico anual.',
      createdAt: addDays(today, -30).toISOString(),
    },
    {
      id: 'pat-6',
      fullName: 'Lucía Fernanda Torres',
      phone: '0412-6620198',
      birthDate: `1995-${monthStr}-${pad(Math.max(1, today.getDate() - 2))}`,
      email: 'luciatorres@ejemplo.com',
      cycleLength: 28,
      periodLength: 5,
      lastPeriodStart: formatISODate(addDays(today, -15)),
      usesPill: false,
      pillPackType: 28,
      pillReminderTime: '21:00',
      pillPackStart: '',
      receiveMessages: true,
      notes: 'Planificación preconcepcional.',
      createdAt: addDays(today, -18).toISOString(),
    },
  ]

  const pat1Logs = {}
  const flows = ['medium', 'heavy', 'heavy', 'medium', 'light']
  for (let offset = -12; offset <= -8; offset++) {
    pat1Logs[formatISODate(addDays(today, offset))] = {
      periodFlow: flows[offset + 12],
      intimacy: '',
      pillStatus: 'taken',
      pillTime: '21:05',
      symptoms: offset === -11 ? ['Cólicos', 'Fatiga'] : offset === -12 ? ['Cólicos'] : [],
      mood: offset === -11 ? 'Sensible' : 'Tranquila',
      note: offset === -12 ? 'Inicio del período puntual.' : '',
    }
  }
  for (let offset = -7; offset <= -1; offset++) {
    pat1Logs[formatISODate(addDays(today, offset))] = {
      periodFlow: '',
      intimacy: offset === -5 ? 'protected' : offset === -2 ? 'unprotected' : '',
      pillStatus: 'taken',
      pillTime: '21:02',
      symptoms: offset === -2 ? ['Flujo fértil'] : [],
      mood: offset === -5 || offset === -2 ? 'Feliz' : 'Tranquila',
      note: '',
    }
  }
  pat1Logs[todayISO] = {
    periodFlow: '',
    intimacy: 'protected',
    pillStatus: '',
    pillTime: '',
    symptoms: ['Flujo fértil'],
    mood: 'Feliz',
    note: 'Revisar fecha de próxima citología en consulta.',
  }

  const slot1Date = nextConsultationDate(today, 0)
  const slot2Date = nextConsultationDate(today, 1)
  const slot3Date = nextConsultationDate(today, 2)

  const appointments = [
    {
      id: 'apt-1',
      patientId: 'pat-1',
      patientName: 'María Gabriela Mendoza',
      patientPhone: '0424-5182934',
      serviceId: 'consulta-ginecologica',
      serviceName: 'Consulta ginecológica',
      date: slot1Date,
      time: '3:30 PM',
      status: 'confirmed',
      notes: 'Control anual y revisión de pastillas anticonceptivas.',
      reminderSentAt: null,
      createdAt: addDays(today, -2).toISOString(),
    },
    {
      id: 'apt-2',
      patientId: 'pat-2',
      patientName: 'Valeria Sofía Castillo',
      patientPhone: '0414-5291044',
      serviceId: 'control-prenatal',
      serviceName: 'Control prenatal',
      date: slot1Date,
      time: '3:00 PM',
      status: 'pending',
      notes: 'Control mensual — semana 22 + ecografía morfológica.',
      reminderSentAt: null,
      createdAt: addDays(today, -1).toISOString(),
    },
    {
      id: 'apt-3',
      patientId: 'pat-3',
      patientName: 'Camila Alejandra Rojas',
      patientPhone: '0412-5408812',
      serviceId: 'citologia',
      serviceName: 'Citologías',
      date: slot2Date,
      time: '4:00 PM',
      status: 'confirmed',
      notes: 'Citología anual.',
      reminderSentAt: addDays(today, -1).toISOString(),
      createdAt: addDays(today, -3).toISOString(),
    },
    {
      id: 'apt-4',
      patientId: 'pat-4',
      patientName: 'Daniela Valentina Pérez',
      patientPhone: '0424-5731902',
      serviceId: 'ecografia',
      serviceName: 'Ecografías',
      date: slot3Date,
      time: '3:00 PM',
      status: 'pending',
      notes: 'Ecografía pélvica control.',
      reminderSentAt: null,
      createdAt: today.toISOString(),
    },
  ]

  const campaigns = [
    {
      id: 'camp-1',
      title: '¡Bienvenida a la App del Dr. Publio Alvarado!',
      category: 'general',
      messageTemplate:
        'Hola {nombre} 💙 Ya puedes llevar tu calendario menstrual, marcar tus pastillas y agendar tu consulta con el Dr. Publio Alvarado los Lunes, Miércoles y Viernes desde las 3:00 PM en el Centro Profesional Arca, 2do Piso.',
      audienceType: 'all',
      recipientIds: patients.map((p) => p.id),
      sentViaWhatsAppIds: ['pat-1', 'pat-2'],
      createdAt: addDays(today, -4).toISOString(),
    },
    {
      id: 'camp-2',
      title: 'Jornada de Control Ginecológico Integral',
      category: 'promotion',
      messageTemplate:
        'Hola {nombre} ✨ Te invitamos a mantener al día tu salud femenina. Consulta ginecológica + Ecografía + Citología previa cita en el Centro Profesional Arca, 2do Piso. Escríbenos al +58 426-5530059 para apartar tu horario.',
      audienceType: 'all',
      recipientIds: patients.map((p) => p.id),
      sentViaWhatsAppIds: ['pat-1'],
      createdAt: addDays(today, -1).toISOString(),
    },
  ]

  const patientInbox = []
  for (const camp of campaigns) {
    for (const pid of camp.recipientIds) {
      const pat = patients.find((p) => p.id === pid)
      if (!pat) continue
      patientInbox.push({
        id: `msg-${camp.id}-${pid}`,
        campaignId: camp.id,
        patientId: pid,
        category: camp.category,
        title: camp.title,
        body: personalizeText(camp.messageTemplate, pat),
        read: camp.id === 'camp-1',
        createdAt: camp.createdAt,
      })
    }
  }

  const mediaGallery = [
    {
      id: 'media-1',
      type: 'image',
      title: 'Conoce al Dr. Publio Alvarado',
      caption:
        'Ginecólogo Obstetra en el Centro Profesional Arca, Barquisimeto. Control prenatal, consulta ginecológica, ecografías, citologías y colposcopias.',
      url: './media/post-conoce-doctor.jpg',
      videoUrl: '',
      category: 'Servicios',
      dateLabel: 'Consultorio',
      pinned: true,
    },
    {
      id: 'media-2',
      type: 'image',
      title: 'Horarios de Atención · Previa Cita',
      caption:
        'Lunes, Miércoles y Viernes a partir de las 3:00 PM en el Centro Profesional Arca, 2do Piso. Contacto directo: +58 426-5530059.',
      url: './media/post-horarios.jpg',
      videoUrl: '',
      category: 'Horarios',
      dateLabel: 'Agenda',
      pinned: true,
    },
    {
      id: 'media-3',
      type: 'image',
      title: '31 Años de Vocación Médica · UCLA',
      caption:
        '¡Felices 31 años de graduado! Promoción 32 de Médicos Cirujanos de la UCLA. Toda una vida de dedicación, servicio y compromiso con nuestras pacientes.',
      url: './media/post-31-anios.jpg',
      videoUrl: '',
      category: 'Trayectoria',
      dateLabel: 'Aniversario',
      pinned: true,
    },
    {
      id: 'media-4',
      type: 'image',
      title: 'Formación Académica y Especialidad',
      caption:
        'Médico Cirujano General egresado de la UCLA y Especialista en Gineco-Obstetricia egresado de la Universidad de Carabobo.',
      url: './media/post-bio-ucla.jpg',
      videoUrl: '',
      category: 'Perfil',
      dateLabel: 'Formación',
      pinned: false,
    },
  ]

  return {
    doctorSettings: {
      pin: '2026',
      name: 'Dr. Publio Alvarado',
      specialty: 'Médico Especialista en Gineco-Obstetricia',
      phone: '+58 426-5530059',
      phoneDigits: '584265530059',
      whatsappInternational: '584265530059',
      instagramHandle: '@dr.publioalvarado',
      instagramUrl: 'https://www.instagram.com/dr.publioalvarado/',
      location: 'Centro Profesional Arca, 2do Piso',
      city: 'Barquisimeto, Edo. Lara',
      scheduleDays: [1, 3, 5],
      scheduleSlots: ['3:00 PM', '3:30 PM', '4:00 PM', '4:30 PM', '5:00 PM', '5:30 PM', '6:00 PM'],
    },
    patients,
    cycleLogs: {
      'pat-1': pat1Logs,
      'pat-2': {},
      'pat-3': {},
      'pat-4': {},
      'pat-5': {},
      'pat-6': {},
    },
    appointments,
    campaigns,
    patientInbox,
    mediaGallery,
  }
}

function readLocalDb() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed?.doctorSettings && parsed.doctorSettings.phoneDigits !== '584265530059') {
        parsed.doctorSettings.phone = '+58 426-5530059'
        parsed.doctorSettings.phoneDigits = '584265530059'
        parsed.doctorSettings.whatsappInternational = '584265530059'
        for (const item of parsed.mediaGallery || []) {
          if (item.caption) item.caption = item.caption.replaceAll('0424-5947007', '+58 426-5530059')
        }
        for (const camp of parsed.campaigns || []) {
          if (camp.messageTemplate) {
            camp.messageTemplate = camp.messageTemplate.replaceAll('0424-5947007', '+58 426-5530059')
          }
        }
        for (const msg of parsed.patientInbox || []) {
          if (msg.body) msg.body = msg.body.replaceAll('0424-5947007', '+58 426-5530059')
        }
        writeLocalDb(parsed)
      }
      return parsed
    }
  } catch {
    // ignore storage errors
  }
  const seeded = buildSeedDb()
  writeLocalDb(seeded)
  return seeded
}

function writeLocalDb(db) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db))
  } catch {
    // ignore storage quota errors
  }
  return db
}

export const localApi = {
  bootstrap() {
    const db = readLocalDb()
    return {
      doctorSettings: db.doctorSettings,
      patients: db.patients,
      appointments: db.appointments,
      campaigns: db.campaigns,
      mediaGallery: db.mediaGallery,
    }
  },
  createPatient(payload) {
    const db = readLocalDb()
    const { fullName, phone, birthDate = '', email = '', usesPill = false, pillPackType = 28, pillReminderTime = '21:00', receiveMessages = true, notes = '' } = payload || {}
    if (!fullName?.trim()) throw new Error('El nombre completo es obligatorio.')
    if (!phone || String(phone).replace(/\D/g, '').length < 7) throw new Error('Ingresa un número telefónico válido.')

    const normalized = formatPhoneForWhatsApp(phone)
    const existing = db.patients.find((p) => formatPhoneForWhatsApp(p.phone) === normalized)
    if (existing) {
      existing.fullName = fullName.trim()
      if (birthDate) existing.birthDate = birthDate
      if (email) existing.email = email.trim()
      existing.receiveMessages = Boolean(receiveMessages)
      writeLocalDb(db)
      return { patient: existing, existing: true }
    }

    const patient = {
      id: uid('pat'),
      fullName: fullName.trim(),
      phone: phone.trim(),
      birthDate,
      email: email.trim(),
      cycleLength: 28,
      periodLength: 5,
      lastPeriodStart: '',
      usesPill: Boolean(usesPill),
      pillPackType: Number(pillPackType) === 21 ? 21 : 28,
      pillReminderTime,
      pillPackStart: '',
      receiveMessages: Boolean(receiveMessages),
      notes: notes.trim(),
      createdAt: new Date().toISOString(),
    }
    db.patients.unshift(patient)
    db.cycleLogs[patient.id] = {}
    db.patientInbox.unshift({
      id: uid('msg'),
      campaignId: null,
      patientId: patient.id,
      category: 'general',
      title: '¡Bienvenida al Consultorio del Dr. Publio Alvarado!',
      body: `Hola ${patient.fullName.split(' ')[0]} 💙 Gracias por registrar tu número. Aquí recibirás recordatorios de tus citas, felicitaciones y jornadas especiales.`,
      read: false,
      createdAt: new Date().toISOString(),
    })
    writeLocalDb(db)
    return { patient, existing: false }
  },
  updatePatient(id, payload) {
    const db = readLocalDb()
    const pat = db.patients.find((p) => p.id === id)
    if (!pat) throw new Error('Paciente no encontrada.')
    Object.assign(pat, payload)
    writeLocalDb(db)
    return pat
  },
  deletePatient(id) {
    const db = readLocalDb()
    db.patients = db.patients.filter((p) => p.id !== id)
    delete db.cycleLogs[id]
    writeLocalDb(db)
    return { ok: true }
  },
  getCycle(patientId) {
    const db = readLocalDb()
    return {
      logs: db.cycleLogs[patientId] || {},
      patient: db.patients.find((p) => p.id === patientId) || null,
    }
  },
  saveCycleDay(patientId, dateISO, payload) {
    const db = readLocalDb()
    const pat = db.patients.find((p) => p.id === patientId)
    if (!pat) throw new Error('Paciente no encontrada.')
    if (!db.cycleLogs[patientId]) db.cycleLogs[patientId] = {}
    const current = db.cycleLogs[patientId][dateISO] || {
      periodFlow: '',
      intimacy: '',
      pillStatus: '',
      pillTime: '',
      symptoms: [],
      mood: '',
      note: '',
    }
    const updated = { ...current, ...payload }
    const isEmpty =
      !updated.periodFlow &&
      !updated.intimacy &&
      !updated.pillStatus &&
      (!updated.symptoms || updated.symptoms.length === 0) &&
      !updated.mood &&
      !updated.note
    if (isEmpty) {
      delete db.cycleLogs[patientId][dateISO]
    } else {
      db.cycleLogs[patientId][dateISO] = updated
    }
    const periodDates = Object.entries(db.cycleLogs[patientId])
      .filter(([, e]) => Boolean(e.periodFlow))
      .map(([d]) => d)
      .sort()
    if (periodDates.length > 0) {
      let clusterStart = periodDates[0]
      let prev = new Date(`${periodDates[0]}T12:00:00`).getTime()
      for (let i = 1; i < periodDates.length; i++) {
        const t = new Date(`${periodDates[i]}T12:00:00`).getTime()
        if (Math.round((t - prev) / 86400000) > 2) clusterStart = periodDates[i]
        prev = t
      }
      pat.lastPeriodStart = clusterStart
    }
    writeLocalDb(db)
    return {
      date: dateISO,
      entry: db.cycleLogs[patientId][dateISO] || null,
      logs: db.cycleLogs[patientId],
      lastPeriodStart: pat.lastPeriodStart,
    }
  },
  createAppointment(payload) {
    const db = readLocalDb()
    const { patientId, patientName, patientPhone, serviceId, serviceName, date, time, notes = '' } = payload
    const dayOfWeek = new Date(`${date}T12:00:00`).getDay()
    if (!db.doctorSettings.scheduleDays.includes(dayOfWeek)) {
      throw new Error('El Dr. Publio Alvarado atiende los días Lunes, Miércoles y Viernes.')
    }
    const conflict = db.appointments.find(
      (a) => a.date === date && a.time === time && a.status !== 'cancelled'
    )
    if (conflict) throw new Error('Ese horario ya está reservado. Selecciona otra hora disponible.')

    let resolvedId = patientId
    if (!resolvedId) {
      const created = this.createPatient({ fullName: patientName, phone: patientPhone, receiveMessages: true })
      resolvedId = created.patient.id
    }
    const apt = {
      id: uid('apt'),
      patientId: resolvedId,
      patientName: patientName.trim(),
      patientPhone: patientPhone.trim(),
      serviceId: serviceId || 'consulta-ginecologica',
      serviceName: serviceName.trim(),
      date,
      time,
      status: 'pending',
      notes: notes.trim(),
      reminderSentAt: null,
      createdAt: new Date().toISOString(),
    }
    db.appointments.unshift(apt)
    writeLocalDb(db)
    return apt
  },
  updateAppointment(id, payload) {
    const db = readLocalDb()
    const apt = db.appointments.find((a) => a.id === id)
    if (!apt) throw new Error('Cita no encontrada.')
    if (payload.status) apt.status = payload.status
    if (payload.notes !== undefined) apt.notes = payload.notes
    let whatsappUrl = ''
    if (payload.sendReminder) {
      apt.reminderSentAt = new Date().toISOString()
      const patient = db.patients.find((p) => p.id === apt.patientId) || {
        fullName: apt.patientName,
        phone: apt.patientPhone,
      }
      const text = personalizeText(
        'Hola {nombre} 👋 Te escribimos del consultorio del Dr. Publio Alvarado. Te recordamos tu cita de {servicio} el {fecha} a las {hora} en el Centro Profesional Arca, 2do Piso (Barquisimeto). ¡Te esperamos!',
        patient,
        { date: apt.date, time: apt.time, serviceName: apt.serviceName }
      )
      db.patientInbox.unshift({
        id: uid('msg'),
        campaignId: null,
        patientId: apt.patientId,
        category: 'reminder',
        title: `Recordatorio de cita · ${apt.serviceName}`,
        body: text,
        read: false,
        createdAt: new Date().toISOString(),
      })
      whatsappUrl = buildWhatsAppLink(apt.patientPhone, text)
    }
    writeLocalDb(db)
    return { appointment: apt, whatsappUrl }
  },
  getInbox(patientId) {
    const db = readLocalDb()
    return db.patientInbox
      .filter((m) => m.patientId === patientId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  },
  markMessageRead(id) {
    const db = readLocalDb()
    const msg = db.patientInbox.find((m) => m.id === id)
    if (msg) msg.read = true
    writeLocalDb(db)
    return { ok: true }
  },
  markAllInboxRead(patientId) {
    const db = readLocalDb()
    for (const m of db.patientInbox) {
      if (m.patientId === patientId) m.read = true
    }
    writeLocalDb(db)
    return { ok: true }
  },
  verifyDoctorPin(pin) {
    const db = readLocalDb()
    if (String(pin || '').trim() === String(db.doctorSettings.pin)) return { ok: true }
    throw new Error('PIN incorrecto. Intenta de nuevo.')
  },
  createCampaign(payload) {
    const db = readLocalDb()
    const targets = db.patients.filter(
      (p) => payload.recipientIds.includes(p.id) && p.receiveMessages !== false
    )
    if (targets.length === 0) throw new Error('Selecciona al menos una paciente registrada.')
    const campaign = {
      id: uid('camp'),
      title: payload.title.trim(),
      category: payload.category || 'general',
      messageTemplate: payload.messageTemplate.trim(),
      audienceType: payload.audienceType || 'all',
      recipientIds: targets.map((p) => p.id),
      sentViaWhatsAppIds: [],
      createdAt: new Date().toISOString(),
    }
    db.campaigns.unshift(campaign)
    const deliveryQueue = targets.map((pat) => {
      const personalized = personalizeText(campaign.messageTemplate, pat)
      db.patientInbox.unshift({
        id: uid('msg'),
        campaignId: campaign.id,
        patientId: pat.id,
        category: campaign.category,
        title: campaign.title,
        body: personalized,
        read: false,
        createdAt: campaign.createdAt,
      })
      return {
        patientId: pat.id,
        fullName: pat.fullName,
        phone: pat.phone,
        personalizedMessage: personalized,
        whatsappUrl: buildWhatsAppLink(pat.phone, personalized),
      }
    })
    writeLocalDb(db)
    return { campaign, deliveryQueue }
  },
  markCampaignWhatsAppSent(campaignId, patientId) {
    const db = readLocalDb()
    const camp = db.campaigns.find((c) => c.id === campaignId)
    if (camp && !camp.sentViaWhatsAppIds.includes(patientId)) {
      camp.sentViaWhatsAppIds.push(patientId)
      writeLocalDb(db)
    }
    return camp
  },
  addMedia(payload) {
    const db = readLocalDb()
    const item = {
      id: uid('media'),
      type: payload.videoUrl ? 'video' : 'image',
      title: payload.title.trim(),
      caption: (payload.caption || '').trim(),
      url: (payload.url || './media/post-conoce-doctor.jpg').trim(),
      videoUrl: (payload.videoUrl || '').trim(),
      category: payload.category || 'Novedades',
      dateLabel: 'Nuevo',
      pinned: false,
    }
    db.mediaGallery.unshift(item)
    writeLocalDb(db)
    return item
  },
  deleteMedia(id) {
    const db = readLocalDb()
    db.mediaGallery = db.mediaGallery.filter((m) => m.id !== id)
    writeLocalDb(db)
    return { ok: true }
  },
}
