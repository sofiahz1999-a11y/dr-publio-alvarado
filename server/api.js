import express from 'express'
import crypto from 'node:crypto'
import { readDb, writeDb, formatPhoneForWhatsApp } from './db.js'

function uid(prefix) {
  return `${prefix}-${crypto.randomBytes(4).toString('hex')}`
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

function buildWhatsAppUrl(phone, text) {
  const intl = formatPhoneForWhatsApp(phone)
  if (!intl) return ''
  return `https://wa.me/${intl}?text=${encodeURIComponent(text)}`
}

export function createApiRouter() {
  const router = express.Router()
  router.use((_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store')
    next()
  })
  router.use(express.json({ limit: '5mb' }))

  // Bootstrap entire state needed by client
  router.get('/bootstrap', (_req, res) => {
    const db = readDb()
    res.json({
      doctorSettings: db.doctorSettings,
      patients: db.patients,
      appointments: db.appointments,
      campaigns: db.campaigns,
      mediaGallery: db.mediaGallery,
    })
  })

  // Patients CRUD
  router.get('/patients', (_req, res) => {
    const db = readDb()
    res.json(db.patients)
  })

  router.post('/patients', (req, res) => {
    const db = readDb()
    const {
      fullName,
      phone,
      birthDate = '',
      email = '',
      cycleLength = 28,
      periodLength = 5,
      lastPeriodStart = '',
      usesPill = false,
      pillPackType = 28,
      pillReminderTime = '21:00',
      pillPackStart = '',
      receiveMessages = true,
      notes = '',
    } = req.body || {}

    if (!fullName || !String(fullName).trim()) {
      return res.status(400).json({ error: 'El nombre completo es obligatorio.' })
    }
    if (!phone || String(phone).replace(/\D/g, '').length < 7) {
      return res.status(400).json({ error: 'Ingresa un número telefónico válido.' })
    }

    const normalizedDigits = formatPhoneForWhatsApp(phone)
    const existing = db.patients.find(
      (p) => formatPhoneForWhatsApp(p.phone) === normalizedDigits
    )
    if (existing) {
      // Update basic details and return existing account smoothly
      existing.fullName = String(fullName).trim()
      if (birthDate) existing.birthDate = birthDate
      if (email) existing.email = String(email).trim()
      existing.receiveMessages = Boolean(receiveMessages)
      writeDb(db)
      return res.status(200).json({ patient: existing, existing: true })
    }

    const patient = {
      id: uid('pat'),
      fullName: String(fullName).trim(),
      phone: String(phone).trim(),
      birthDate: String(birthDate || ''),
      email: String(email || '').trim(),
      cycleLength: Math.max(21, Math.min(45, Number(cycleLength) || 28)),
      periodLength: Math.max(2, Math.min(10, Number(periodLength) || 5)),
      lastPeriodStart: String(lastPeriodStart || ''),
      usesPill: Boolean(usesPill),
      pillPackType: Number(pillPackType) === 21 ? 21 : 28,
      pillReminderTime: String(pillReminderTime || '21:00'),
      pillPackStart: String(pillPackStart || ''),
      receiveMessages: Boolean(receiveMessages),
      notes: String(notes || '').trim(),
      createdAt: new Date().toISOString(),
    }

    db.patients.unshift(patient)
    db.cycleLogs[patient.id] = {}

    // Welcome message in patient inbox
    db.patientInbox.unshift({
      id: uid('msg'),
      campaignId: null,
      patientId: patient.id,
      category: 'general',
      title: '¡Bienvenida al Consultorio del Dr. Publio Alvarado!',
      body: `Hola ${patient.fullName.split(' ')[0]} 💙 Gracias por registrar tu número. Aquí recibirás recordatorios de tus citas, felicitaciones y jornadas especiales del consultorio en el Centro Profesional Arca, 2do Piso.`,
      read: false,
      createdAt: new Date().toISOString(),
    })

    writeDb(db)
    res.status(201).json({ patient, existing: false })
  })

  router.patch('/patients/:id', (req, res) => {
    const db = readDb()
    const patient = db.patients.find((p) => p.id === req.params.id)
    if (!patient) return res.status(404).json({ error: 'Paciente no encontrada.' })

    const allowedFields = [
      'fullName',
      'phone',
      'birthDate',
      'email',
      'cycleLength',
      'periodLength',
      'lastPeriodStart',
      'usesPill',
      'pillPackType',
      'pillReminderTime',
      'pillPackStart',
      'receiveMessages',
      'notes',
    ]
    for (const key of allowedFields) {
      if (req.body && key in req.body) {
        patient[key] = req.body[key]
      }
    }
    writeDb(db)
    res.json(patient)
  })

  router.delete('/patients/:id', (req, res) => {
    const db = readDb()
    db.patients = db.patients.filter((p) => p.id !== req.params.id)
    delete db.cycleLogs[req.params.id]
    db.appointments = db.appointments.filter((a) => a.patientId !== req.params.id)
    db.patientInbox = db.patientInbox.filter((m) => m.patientId !== req.params.id)
    writeDb(db)
    res.json({ ok: true })
  })

  // Cycle & Pill Logs
  router.get('/patients/:id/cycle', (req, res) => {
    const db = readDb()
    const patient = db.patients.find((p) => p.id === req.params.id)
    if (!patient) return res.status(404).json({ error: 'Paciente no encontrada.' })
    res.json({
      logs: db.cycleLogs[patient.id] || {},
      patient,
    })
  })

  router.put('/patients/:id/cycle/:date', (req, res) => {
    const db = readDb()
    const patient = db.patients.find((p) => p.id === req.params.id)
    if (!patient) return res.status(404).json({ error: 'Paciente no encontrada.' })

    const dateKey = req.params.date
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
      return res.status(400).json({ error: 'Formato de fecha inválido.' })
    }

    if (!db.cycleLogs[patient.id]) db.cycleLogs[patient.id] = {}
    const current = db.cycleLogs[patient.id][dateKey] || {
      periodFlow: '',
      intimacy: '',
      pillStatus: '',
      pillTime: '',
      symptoms: [],
      mood: '',
      note: '',
    }

    const updated = {
      ...current,
      ...(req.body || {}),
    }

    const isEmpty =
      !updated.periodFlow &&
      !updated.intimacy &&
      !updated.pillStatus &&
      (!updated.symptoms || updated.symptoms.length === 0) &&
      !updated.mood &&
      !updated.note

    if (isEmpty) {
      delete db.cycleLogs[patient.id][dateKey]
    } else {
      db.cycleLogs[patient.id][dateKey] = updated
    }

    // Recompute most recent period start automatically from logged period days
    const periodDates = Object.entries(db.cycleLogs[patient.id])
      .filter(([, entry]) => Boolean(entry.periodFlow))
      .map(([d]) => d)
      .sort()

    if (periodDates.length > 0) {
      // Find contiguous period clusters; take start date of the latest cluster
      const clusters = []
      let clusterStart = periodDates[0]
      let prevTime = new Date(`${periodDates[0]}T12:00:00`).getTime()
      for (let i = 1; i < periodDates.length; i++) {
        const t = new Date(`${periodDates[i]}T12:00:00`).getTime()
        const diffDays = Math.round((t - prevTime) / 86400000)
        if (diffDays > 2) {
          clusters.push(clusterStart)
          clusterStart = periodDates[i]
        }
        prevTime = t
      }
      clusters.push(clusterStart)
      patient.lastPeriodStart = clusters[clusters.length - 1]
    }

    writeDb(db)
    res.json({
      date: dateKey,
      entry: db.cycleLogs[patient.id][dateKey] || null,
      logs: db.cycleLogs[patient.id],
      lastPeriodStart: patient.lastPeriodStart,
    })
  })

  // Appointments
  router.get('/appointments', (req, res) => {
    const db = readDb()
    let list = db.appointments
    if (req.query.patientId) {
      list = list.filter((a) => a.patientId === req.query.patientId)
    }
    if (req.query.date) {
      list = list.filter((a) => a.date === req.query.date)
    }
    res.json(list)
  })

  router.post('/appointments', (req, res) => {
    const db = readDb()
    const {
      patientId,
      patientName,
      patientPhone,
      serviceId,
      serviceName,
      date,
      time,
      notes = '',
    } = req.body || {}

    if (!date || !time || !serviceName || !patientName || !patientPhone) {
      return res.status(400).json({ error: 'Completa todos los campos requeridos para agendar.' })
    }

    const dayOfWeek = new Date(`${date}T12:00:00`).getDay()
    if (!db.doctorSettings.scheduleDays.includes(dayOfWeek)) {
      return res.status(400).json({
        error: 'El Dr. Publio Alvarado atiende los días Lunes, Miércoles y Viernes.',
      })
    }

    const conflict = db.appointments.find(
      (a) => a.date === date && a.time === time && a.status !== 'cancelled'
    )
    if (conflict) {
      return res.status(409).json({
        error: 'Ese horario ya está reservado. Selecciona otra hora disponible.',
      })
    }

    // Ensure patient exists in registry so doctor can message her later
    let resolvedPatientId = patientId
    if (!resolvedPatientId) {
      const normalized = formatPhoneForWhatsApp(patientPhone)
      let pat = db.patients.find((p) => formatPhoneForWhatsApp(p.phone) === normalized)
      if (!pat) {
        pat = {
          id: uid('pat'),
          fullName: String(patientName).trim(),
          phone: String(patientPhone).trim(),
          birthDate: '',
          email: '',
          cycleLength: 28,
          periodLength: 5,
          lastPeriodStart: '',
          usesPill: false,
          pillPackType: 28,
          pillReminderTime: '21:00',
          pillPackStart: '',
          receiveMessages: true,
          notes: 'Registrada al agendar consulta.',
          createdAt: new Date().toISOString(),
        }
        db.patients.unshift(pat)
        db.cycleLogs[pat.id] = {}
      }
      resolvedPatientId = pat.id
    }

    const appointment = {
      id: uid('apt'),
      patientId: resolvedPatientId,
      patientName: String(patientName).trim(),
      patientPhone: String(patientPhone).trim(),
      serviceId: String(serviceId || 'consulta-ginecologica'),
      serviceName: String(serviceName).trim(),
      date,
      time,
      status: 'pending',
      notes: String(notes || '').trim(),
      reminderSentAt: null,
      createdAt: new Date().toISOString(),
    }

    db.appointments.unshift(appointment)
    writeDb(db)
    res.status(201).json(appointment)
  })

  router.patch('/appointments/:id', (req, res) => {
    const db = readDb()
    const apt = db.appointments.find((a) => a.id === req.params.id)
    if (!apt) return res.status(404).json({ error: 'Cita no encontrada.' })

    const { status, notes, sendReminder, reminderMessage } = req.body || {}
    if (status) apt.status = status
    if (notes !== undefined) apt.notes = notes

    let whatsappUrl = ''
    if (sendReminder) {
      apt.reminderSentAt = new Date().toISOString()
      const patient = db.patients.find((p) => p.id === apt.patientId) || {
        fullName: apt.patientName,
        phone: apt.patientPhone,
      }
      const text =
        reminderMessage ||
        personalizeText(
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
      whatsappUrl = buildWhatsAppUrl(apt.patientPhone, text)
    }

    writeDb(db)
    res.json({ appointment: apt, whatsappUrl })
  })

  // Patient Inbox
  router.get('/patients/:id/inbox', (req, res) => {
    const db = readDb()
    const messages = db.patientInbox
      .filter((m) => m.patientId === req.params.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    res.json(messages)
  })

  router.patch('/inbox/:id/read', (req, res) => {
    const db = readDb()
    const msg = db.patientInbox.find((m) => m.id === req.params.id)
    if (msg) {
      msg.read = true
      writeDb(db)
    }
    res.json({ ok: true })
  })

  router.post('/inbox/mark-all-read', (req, res) => {
    const db = readDb()
    const { patientId } = req.body || {}
    for (const m of db.patientInbox) {
      if (m.patientId === patientId) m.read = true
    }
    writeDb(db)
    res.json({ ok: true })
  })

  // Doctor Auth (PIN verification)
  router.post('/doctor/verify-pin', (req, res) => {
    const db = readDb()
    const { pin } = req.body || {}
    if (String(pin || '').trim() === String(db.doctorSettings.pin)) {
      return res.json({ ok: true })
    }
    return res.status(401).json({ error: 'PIN incorrecto. Intenta de nuevo.' })
  })

  // Broadcast Campaigns
  router.get('/campaigns', (_req, res) => {
    const db = readDb()
    res.json(db.campaigns)
  })

  router.post('/campaigns', (req, res) => {
    const db = readDb()
    const {
      title,
      category = 'general',
      messageTemplate,
      audienceType = 'all',
      recipientIds = [],
    } = req.body || {}

    if (!title || !messageTemplate) {
      return res.status(400).json({ error: 'Escribe un título y el mensaje de la campaña.' })
    }

    const targets = db.patients.filter(
      (p) => recipientIds.includes(p.id) && p.receiveMessages !== false
    )
    if (targets.length === 0) {
      return res.status(400).json({ error: 'Selecciona al menos una paciente registrada.' })
    }

    const campaign = {
      id: uid('camp'),
      title: String(title).trim(),
      category,
      messageTemplate: String(messageTemplate).trim(),
      audienceType,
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
        whatsappUrl: buildWhatsAppUrl(pat.phone, personalized),
      }
    })

    writeDb(db)
    res.status(201).json({ campaign, deliveryQueue })
  })

  router.patch('/campaigns/:id/whatsapp-sent', (req, res) => {
    const db = readDb()
    const camp = db.campaigns.find((c) => c.id === req.params.id)
    if (!camp) return res.status(404).json({ error: 'Campaña no encontrada.' })
    const { patientId } = req.body || {}
    if (patientId && !camp.sentViaWhatsAppIds.includes(patientId)) {
      camp.sentViaWhatsAppIds.push(patientId)
      writeDb(db)
    }
    res.json(camp)
  })

  // Clinic Media Gallery
  router.post('/media', (req, res) => {
    const db = readDb()
    const { title, caption, url = '', videoUrl = '', category = 'Novedades', type = 'image' } =
      req.body || {}
    if (!title || (!url && !videoUrl)) {
      return res.status(400).json({ error: 'Agrega un título y un enlace de foto o video.' })
    }
    const item = {
      id: uid('media'),
      type: videoUrl ? 'video' : type,
      title: String(title).trim(),
      caption: String(caption || '').trim(),
      url: String(url || '/media/post-conoce-doctor.jpg').trim(),
      videoUrl: String(videoUrl || '').trim(),
      category: String(category || 'Novedades').trim(),
      dateLabel: 'Nuevo',
      pinned: false,
    }
    db.mediaGallery.unshift(item)
    writeDb(db)
    res.status(201).json(item)
  })

  router.delete('/media/:id', (req, res) => {
    const db = readDb()
    db.mediaGallery = db.mediaGallery.filter((m) => m.id !== req.params.id)
    writeDb(db)
    res.json({ ok: true })
  })

  return router
}
