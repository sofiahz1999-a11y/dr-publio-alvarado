import { localApi } from './localFallbackStore'

let staticMode = false

async function request(url, options = {}, fallbackFn) {
  if (staticMode && fallbackFn) {
    return fallbackFn()
  }
  try {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options,
    })
    const contentType = res.headers.get('content-type') || ''
    // Static hosts (e.g. GitHub Pages) return 404/405 HTML for /api/*
    if ((res.status === 404 || res.status === 405) && !contentType.includes('application/json') && fallbackFn) {
      staticMode = true
      return fallbackFn()
    }
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      throw new Error(data.error || `Error de servidor (${res.status})`)
    }
    return data
  } catch (err) {
    if (err instanceof TypeError && fallbackFn) {
      staticMode = true
      return fallbackFn()
    }
    throw err
  }
}

export const api = {
  bootstrap: () => request('/api/bootstrap', {}, () => localApi.bootstrap()),
  createPatient: (payload) =>
    request('/api/patients', { method: 'POST', body: JSON.stringify(payload) }, () =>
      localApi.createPatient(payload)
    ),
  updatePatient: (id, payload) =>
    request(`/api/patients/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }, () =>
      localApi.updatePatient(id, payload)
    ),
  deletePatient: (id) =>
    request(`/api/patients/${id}`, { method: 'DELETE' }, () => localApi.deletePatient(id)),
  getCycle: (patientId) =>
    request(`/api/patients/${patientId}/cycle`, {}, () => localApi.getCycle(patientId)),
  saveCycleDay: (patientId, dateISO, payload) =>
    request(
      `/api/patients/${patientId}/cycle/${dateISO}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      () => localApi.saveCycleDay(patientId, dateISO, payload)
    ),
  createAppointment: (payload) =>
    request('/api/appointments', { method: 'POST', body: JSON.stringify(payload) }, () =>
      localApi.createAppointment(payload)
    ),
  updateAppointment: (id, payload) =>
    request(`/api/appointments/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }, () =>
      localApi.updateAppointment(id, payload)
    ),
  getInbox: (patientId) =>
    request(`/api/patients/${patientId}/inbox`, {}, () => localApi.getInbox(patientId)),
  markMessageRead: (id) =>
    request(`/api/inbox/${id}/read`, { method: 'PATCH' }, () => localApi.markMessageRead(id)),
  markAllInboxRead: (patientId) =>
    request(
      '/api/inbox/mark-all-read',
      { method: 'POST', body: JSON.stringify({ patientId }) },
      () => localApi.markAllInboxRead(patientId)
    ),
  verifyDoctorPin: (pin) =>
    request('/api/doctor/verify-pin', { method: 'POST', body: JSON.stringify({ pin }) }, () =>
      localApi.verifyDoctorPin(pin)
    ),
  createCampaign: (payload) =>
    request('/api/campaigns', { method: 'POST', body: JSON.stringify(payload) }, () =>
      localApi.createCampaign(payload)
    ),
  markCampaignWhatsAppSent: (campaignId, patientId) =>
    request(
      `/api/campaigns/${campaignId}/whatsapp-sent`,
      { method: 'PATCH', body: JSON.stringify({ patientId }) },
      () => localApi.markCampaignWhatsAppSent(campaignId, patientId)
    ),
  addMedia: (payload) =>
    request('/api/media', { method: 'POST', body: JSON.stringify(payload) }, () =>
      localApi.addMedia(payload)
    ),
  deleteMedia: (id) =>
    request(`/api/media/${id}`, { method: 'DELETE' }, () => localApi.deleteMedia(id)),
}
