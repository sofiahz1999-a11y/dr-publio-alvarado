import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR = __dirname.includes('.vite-temp')
  ? path.resolve(process.cwd(), 'server/data')
  : path.join(__dirname, 'data')
const DB_PATH = path.join(DATA_DIR, 'db.json')

function pad(n) {
  return String(n).padStart(2, '0')
}

export function formatISODate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function addDays(date, days) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  d.setDate(d.getDate() + days)
  return d
}

function nextConsultationDate(fromDate, offsetCount = 0) {
  const allowed = new Set([1, 3, 5]) // Lunes, Miércoles, Viernes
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

export function formatPhoneForWhatsApp(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '')
  if (!digits) return ''
  // Venezuelan local mobile/landline starting with 0 (e.g. 04265530059 -> 584265530059)
  if (digits.startsWith('0') && digits.length === 11) {
    return `58${digits.slice(1)}`
  }
  if (digits.length === 10 && digits.startsWith('4')) {
    return `58${digits}`
  }
  return digits
}

function buildSeedData() {
  const today = new Date()
  const todayISO = formatISODate(today)
  const monthStr = pad(today.getMonth() + 1)
  const dayStr = pad(today.getDate())
  const inTwoDays = addDays(today, 2)

  // Period started 12 days ago for demo patient so she is entering her fertile window today
  const lastPeriodStart = formatISODate(addDays(today, -12))
  const pillPackStart = formatISODate(addDays(today, -12))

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
      pillPackStart,
      receiveMessages: true,
      notes: 'Control ginecológico anual. Toma anticonceptivos orales diarios.',
      createdAt: addDays(today, -90).toISOString(),
    },
    {
      id: 'pat-2',
      fullName: 'Valeria Sofía Castillo',
      phone: '0414-5291044',
      birthDate: `1993-${monthStr}-${dayStr}`, // Birthday TODAY!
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

  // Build vivid realistic cycle logs for pat-1 (period, hearts ❤️, pills 💊, symptoms)
  const pat1Logs = {}
  const flows = ['medium', 'heavy', 'heavy', 'medium', 'light']
  for (let offset = -12; offset <= -8; offset++) {
    const dISO = formatISODate(addDays(today, offset))
    pat1Logs[dISO] = {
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
    const dISO = formatISODate(addDays(today, offset))
    pat1Logs[dISO] = {
      periodFlow: '',
      intimacy: offset === -5 ? 'protected' : offset === -2 ? 'unprotected' : '',
      pillStatus: 'taken',
      pillTime: '21:02',
      symptoms: offset === -2 ? ['Flujo fértil'] : [],
      mood: offset === -5 || offset === -2 ? 'Feliz' : 'Tranquila',
      note: '',
    }
  }
  // Previous cycle period for accurate history (~40 days ago)
  for (let offset = -40; offset <= -36; offset++) {
    const dISO = formatISODate(addDays(today, offset))
    pat1Logs[dISO] = {
      periodFlow: flows[offset + 40],
      intimacy: '',
      pillStatus: 'taken',
      pillTime: '21:00',
      symptoms: offset === -39 ? ['Cólicos'] : [],
      mood: 'Tranquila',
      note: '',
    }
  }
  // Today left ready for the user to tap ❤️ or 💊, or see immediate interactivity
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
      const firstName = pat.fullName.split(' ')[0]
      patientInbox.push({
        id: `msg-${camp.id}-${pid}`,
        campaignId: camp.id,
        patientId: pid,
        category: camp.category,
        title: camp.title,
        body: camp.messageTemplate
          .replaceAll('{nombre}', firstName)
          .replaceAll('{nombre_completo}', pat.fullName),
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
      credentials: [
        'Médico Cirujano General — Egresado de la UCLA (Promoción 32)',
        'Médico Especialista en Gineco-Obstetricia — Universidad de Carabobo',
        'Más de 31 años de trayectoria y vocación médica',
      ],
      phone: '+58 426-5530059',
      phoneDigits: '584265530059',
      whatsappInternational: '584265530059',
      instagramHandle: '@dr.publioalvarado',
      instagramUrl: 'https://www.instagram.com/dr.publioalvarado/',
      location: 'Centro Profesional Arca, 2do Piso',
      city: 'Barquisimeto, Edo. Lara',
      scheduleLabel: 'Lunes, Miércoles y Viernes · A partir de las 3:00 PM (Previa Cita)',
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

let cachedDb = null

export function readDb() {
  if (cachedDb) return cachedDb
  fs.mkdirSync(DATA_DIR, { recursive: true })
  if (!fs.existsSync(DB_PATH)) {
    cachedDb = buildSeedData()
    writeDb(cachedDb)
    return cachedDb
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8')
    cachedDb = JSON.parse(raw)
    return cachedDb
  } catch {
    cachedDb = buildSeedData()
    writeDb(cachedDb)
    return cachedDb
  }
}

export function writeDb(data) {
  cachedDb = data
  fs.mkdirSync(DATA_DIR, { recursive: true })
  const tmpPath = `${DB_PATH}.tmp`
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8')
  fs.renameSync(tmpPath, DB_PATH)
  return data
}
