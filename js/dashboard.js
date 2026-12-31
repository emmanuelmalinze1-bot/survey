import {
  ADMIN_EMAIL,
  getAuth,
  isFirebaseConfigured,
  loadAuth,
} from './firebase-config.js'
import {
  clearMockAdminSession,
  getSettings,
  isMockAdminSession,
  saveSettings,
  seedDefaultSettings,
} from './config-service.js'

const dashboardApp = document.getElementById('dashboardApp')
const logoutBtn = document.getElementById('logoutBtn')
const modeBanner = document.getElementById('modeBanner')
const seedBanner = document.getElementById('seedBanner')
const seedBtn = document.getElementById('seedBtn')
const toastRegion = document.getElementById('toastRegion')

const whatsappForm = document.getElementById('whatsappForm')
const whatsappInput = document.getElementById('whatsappInput')
const whatsappError = document.getElementById('whatsappError')
const whatsappSaveBtn = document.getElementById('whatsappSaveBtn')

const facebookForm = document.getElementById('facebookForm')
const facebookInput = document.getElementById('facebookInput')
const facebookError = document.getElementById('facebookError')
const facebookSaveBtn = document.getElementById('facebookSaveBtn')

const tiktokForm = document.getElementById('tiktokForm')
const tiktokInput = document.getElementById('tiktokInput')
const tiktokError = document.getElementById('tiktokError')
const tiktokSaveBtn = document.getElementById('tiktokSaveBtn')

async function ensureAuthorized() {
  if (!isFirebaseConfigured) {
    if (!isMockAdminSession()) {
      window.location.replace('./admin-login.html')
      return false
    }
    return true
  }

  try {
    const [auth, authApi] = await Promise.all([getAuth(), loadAuth()])

    return await new Promise((resolve) => {
      let settled = false
      let unsubscribe

      unsubscribe = authApi.onAuthStateChanged(auth, async (user) => {
        if (settled) return
        settled = true
        if (typeof unsubscribe === 'function') unsubscribe()

        if (
          user &&
          (user.email || '').toLowerCase() === ADMIN_EMAIL.toLowerCase()
        ) {
          resolve(true)
          return
        }

        if (user) {
          try {
            await authApi.signOut(auth)
          } catch (error) {
            console.warn('Unable to sign out unauthorized user:', error)
          }
        }
        window.location.replace('./admin-login.html')
        resolve(false)
      })
    })
  } catch (error) {
    console.error('Unable to verify admin session:', error)
    window.location.replace('./admin-login.html')
    return false
  }
}

function showToast(message, type = 'success') {
  if (!toastRegion) return

  const toast = document.createElement('div')
  toast.className = `toast toast--${type}`
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status')

  const icon = document.createElement('span')
  icon.setAttribute('aria-hidden', 'true')
  icon.innerHTML =
    type === 'error'
      ? `<svg class="icon icon--sm" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>`
      : `<svg class="icon icon--sm" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>`
  toast.appendChild(icon.firstElementChild)

  const text = document.createElement('span')
  text.textContent = message
  toast.appendChild(text)

  const dismiss = () => {
    if (!toast.isConnected || toast.classList.contains('is-leaving')) return
    toast.classList.add('is-leaving')
    window.setTimeout(() => toast.remove(), 220)
  }

  toast.addEventListener('click', dismiss)
  toastRegion.appendChild(toast)
  window.setTimeout(dismiss, 3800)
}

function setButtonLoading(button, isLoading) {
  button.disabled = isLoading
  button.classList.toggle('is-loading', isLoading)
}

function clearFieldError(input, errorEl) {
  input.removeAttribute('aria-invalid')
  errorEl.hidden = true
  errorEl.textContent = ''
}

function showFieldError(input, errorEl, message) {
  input.setAttribute('aria-invalid', 'true')
  errorEl.textContent = message
  errorEl.hidden = false
  input.focus()
}

function validateWhatsapp(value) {
  return (
    value.startsWith('https://chat.whatsapp.com/') ||
    value.startsWith('https://wa.me/')
  )
}

function validatePixelId(value) {
  return /^[A-Za-z0-9_-]+$/.test(value)
}

function populateForm(settings) {
  whatsappInput.value = settings.whatsappGroupLink
  facebookInput.value = settings.facebookPixelId
  tiktokInput.value = settings.tiktokPixelId
}

function updateModeBanner(source) {
  if (!modeBanner) return
  if (source === 'mock') {
    modeBanner.textContent =
      'Mock mode active — changes are saved in this browser. Add your Firebase keys in js/firebase-config.js to sync globally.'
    modeBanner.hidden = false
  } else if (source === 'mock-fallback') {
    modeBanner.textContent =
      'Firebase is currently unavailable — showing cached local settings. Changes may not sync.'
    modeBanner.hidden = false
  } else {
    modeBanner.hidden = true
    modeBanner.textContent = ''
  }
}

async function loadSettingsIntoForm() {
  const loaded = await getSettings()
  populateForm(loaded)
  updateModeBanner(loaded.source)
  if (seedBanner) {
    seedBanner.hidden = loaded.exists
  }
}

async function saveField({
  input,
  errorEl,
  button,
  field,
  successMessage,
  validate,
}) {
  clearFieldError(input, errorEl)
  const value = input.value.trim()

  if (!value) {
    showFieldError(input, errorEl, 'This field is required.')
    return
  }
  if (validate && !validate(value)) {
    showFieldError(
      input,
      errorEl,
      field === 'whatsappGroupLink'
        ? 'Enter a valid WhatsApp link starting with https://chat.whatsapp.com/ or https://wa.me/.'
        : 'Enter a valid pixel ID using letters, numbers, hyphens, or underscores.'
    )
    return
  }

  setButtonLoading(button, true)
  try {
    const saved = await saveSettings({ [field]: value })
    input.value = saved[field]
    if (seedBanner) seedBanner.hidden = true
    updateModeBanner(saved.source)
    showToast(successMessage, 'success')
  } catch (error) {
    console.error('Unable to save setting:', error)
    showToast(
      error?.message || 'Unable to save settings. Please try again.',
      'error'
    )
  } finally {
    setButtonLoading(button, false)
  }
}

function bindEvents() {
  whatsappForm.addEventListener('submit', (event) => {
    event.preventDefault()
    saveField({
      input: whatsappInput,
      errorEl: whatsappError,
      button: whatsappSaveBtn,
      field: 'whatsappGroupLink',
      successMessage: 'WhatsApp link updated successfully.',
      validate: validateWhatsapp,
    })
  })

  facebookForm.addEventListener('submit', (event) => {
    event.preventDefault()
    saveField({
      input: facebookInput,
      errorEl: facebookError,
      button: facebookSaveBtn,
      field: 'facebookPixelId',
      successMessage: 'Facebook Pixel ID updated successfully.',
      validate: validatePixelId,
    })
  })

  tiktokForm.addEventListener('submit', (event) => {
    event.preventDefault()
    saveField({
      input: tiktokInput,
      errorEl: tiktokError,
      button: tiktokSaveBtn,
      field: 'tiktokPixelId',
      successMessage: 'TikTok Pixel ID updated successfully.',
      validate: validatePixelId,
    })
  })

  ;[
    [whatsappInput, whatsappError],
    [facebookInput, facebookError],
    [tiktokInput, tiktokError],
  ].forEach(([input, errorEl]) => {
    input.addEventListener('input', () => clearFieldError(input, errorEl))
  })

  if (seedBtn) {
    seedBtn.addEventListener('click', async () => {
      const originalText = seedBtn.textContent
      seedBtn.disabled = true
      seedBtn.textContent = 'Saving...'
      try {
        const saved = await seedDefaultSettings()
        populateForm(saved)
        if (seedBanner) seedBanner.hidden = true
        updateModeBanner(saved.source)
        showToast('Default settings saved successfully.', 'success')
      } catch (error) {
        console.error('Unable to seed default settings:', error)
        showToast(error?.message || 'Unable to save default settings.', 'error')
      } finally {
        seedBtn.disabled = false
        seedBtn.textContent = originalText
      }
    })
  }

  logoutBtn.addEventListener('click', async () => {
    logoutBtn.disabled = true
    try {
      if (!isFirebaseConfigured) {
        clearMockAdminSession()
      } else {
        const [auth, authApi] = await Promise.all([getAuth(), loadAuth()])
        await authApi.signOut(auth)
      }
    } catch (error) {
      console.warn('Unable to sign out:', error)
    } finally {
      window.location.replace('./admin-login.html')
    }
  })
}

async function init() {
  const authorized = await ensureAuthorized()
  if (!authorized) return

  bindEvents()
  dashboardApp.hidden = false
  await loadSettingsIntoForm()
}

init().catch((error) => {
  console.error('Dashboard initialization failed:', error)
  window.location.replace('./admin-login.html')
})
