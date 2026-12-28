import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import express from 'express'
import { createApiRouter } from './api.js'

const distDir = path.resolve(process.cwd(), 'dist')
const publicDir = path.resolve(process.cwd(), 'public')

async function withServer(fn) {
  const app = express()
  app.use('/api', createApiRouter())
  app.use(express.static(distDir))
  app.use(express.static(publicDir))
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s))
  })
  const { port } = server.address()
  const baseUrl = `http://127.0.0.1:${port}`
  try {
    await fn(baseUrl)
  } finally {
    await new Promise((resolve) => server.close(resolve))
  }
}

test('full clinic API and static media suite', async () => {
  // Use clean fresh db before tests, then clean up after so seed remains pristine
  const dbFile = path.resolve(process.cwd(), 'server/data/db.json')
  if (fs.existsSync(dbFile)) fs.unlinkSync(dbFile)

  await withServer(async (baseUrl) => {
    // 1. Bootstrap returns doctor settings, 6 seeded patients, appointments, campaigns, 4 gallery posts
    const bootRes = await fetch(`${baseUrl}/api/bootstrap`)
    assert.equal(bootRes.status, 200)
    const boot = await bootRes.json()
    assert.equal(boot.doctorSettings.phone, '+58 426-5530059')
    assert.equal(boot.patients.length, 6)
    assert.equal(boot.mediaGallery.length, 4)

    // 2. Register a new patient with phone & birthday
    const regRes = await fetch(`${baseUrl}/api/patients`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Sofía Alejandra Hernández',
        phone: '0424-5559876',
        birthDate: '1997-12-28',
        usesPill: true,
        pillPackType: 28,
        pillReminderTime: '21:30',
        receiveMessages: true,
      }),
    })
    assert.equal(regRes.status, 201)
    const { patient } = await regRes.json()
    assert.equal(patient.fullName, 'Sofía Alejandra Hernández')

    // 3. Log period, heart (intimacy), and contraceptive pill taken
    const cycleRes = await fetch(`${baseUrl}/api/patients/${patient.id}/cycle/2026-12-28`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        periodFlow: 'medium',
        intimacy: 'protected',
        pillStatus: 'taken',
        pillTime: '21:30',
        symptoms: ['Cólicos'],
        mood: 'Tranquila',
      }),
    })
    assert.equal(cycleRes.status, 200)
    const cycleData = await cycleRes.json()
    assert.equal(cycleData.entry.intimacy, 'protected')
    assert.equal(cycleData.entry.pillStatus, 'taken')
    assert.equal(cycleData.lastPeriodStart, '2026-12-28')

    // 4. Appointments: reject Tuesday (2026-12-29), accept Monday (2026-12-28), reject double-booking
    const badDayRes = await fetch(`${baseUrl}/api/appointments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        patientId: patient.id,
        patientName: patient.fullName,
        patientPhone: patient.phone,
        serviceId: 'consulta-ginecologica',
        serviceName: 'Consulta ginecológica',
        date: '2026-12-29', // Martes
        time: '3:00 PM',
      }),
    })
    assert.equal(badDayRes.status, 400)

    const aptRes = await fetch(`${baseUrl}/api/appointments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        patientId: patient.id,
        patientName: patient.fullName,
        patientPhone: patient.phone,
        serviceId: 'control-prenatal',
        serviceName: 'Control prenatal',
        date: '2026-12-28', // Lunes
        time: '4:00 PM',
        notes: 'Primera consulta',
      }),
    })
    assert.equal(aptRes.status, 201)
    const apt = await aptRes.json()

    const dupRes = await fetch(`${baseUrl}/api/appointments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        patientId: patient.id,
        patientName: patient.fullName,
        patientPhone: patient.phone,
        serviceId: 'ecografia',
        serviceName: 'Ecografías',
        date: '2026-12-28',
        time: '4:00 PM',
      }),
    })
    assert.equal(dupRes.status, 409)

    // 5. Doctor PIN verification (reject wrong PIN, accept 2026)
    const badPin = await fetch(`${baseUrl}/api/doctor/verify-pin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: '0000' }),
    })
    assert.equal(badPin.status, 401)

    const okPin = await fetch(`${baseUrl}/api/doctor/verify-pin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: '2026' }),
    })
    assert.equal(okPin.status, 200)

    // 6. Send appointment reminder -> updates reminderSentAt & returns WhatsApp link
    const remRes = await fetch(`${baseUrl}/api/appointments/${apt.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'confirmed', sendReminder: true }),
    })
    assert.equal(remRes.status, 200)
    const remData = await remRes.json()
    assert.equal(remData.appointment.status, 'confirmed')
    assert.ok(remData.whatsappUrl.startsWith('https://wa.me/584245559876'))

    // 7. Broadcast New Year campaign to all registered patients
    const campRes = await fetch(`${baseUrl}/api/campaigns`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: '¡Feliz Año Nuevo 2027!',
        category: 'new_year',
        messageTemplate: '¡Feliz Año Nuevo, {nombre}! Te desea el Dr. Publio Alvarado.',
        audienceType: 'all',
        recipientIds: [patient.id, 'pat-1'],
      }),
    })
    assert.equal(campRes.status, 201)
    const campData = await campRes.json()
    assert.equal(campData.deliveryQueue.length, 2)
    assert.ok(campData.deliveryQueue[0].personalizedMessage.includes('Sofía'))

    // 8. Verify delivered messages in patient inbox
    const inboxRes = await fetch(`${baseUrl}/api/patients/${patient.id}/inbox`)
    assert.equal(inboxRes.status, 200)
    const inbox = await inboxRes.json()
    assert.ok(inbox.some((m) => m.title === '¡Feliz Año Nuevo 2027!'))
    assert.ok(inbox.some((m) => m.category === 'reminder'))

    // 9. Verify all static clinic media assets load with HTTP 200
    for (const file of [
      '/media/logo-dr-publio.png',
      '/media/dr-publio-portrait.jpg',
      '/media/dr-publio-avatar.jpg',
      '/media/post-conoce-doctor.jpg',
      '/media/post-bio-ucla.jpg',
      '/media/post-horarios.jpg',
      '/media/post-31-anios.jpg',
    ]) {
      const imgRes = await fetch(`${baseUrl}${file}`)
      assert.equal(imgRes.status, 200, `Expected 200 for ${file}`)
    }
  })

  // Clean test db so live server starts with clean realistic seed data
  if (fs.existsSync(dbFile)) fs.unlinkSync(dbFile)
})
