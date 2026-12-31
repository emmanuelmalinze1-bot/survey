import {
  DEFAULT_SETTINGS,
  getSettings,
  subscribeToSettings,
} from './config-service.js'
import { initPixels, trackRegisterClick } from './pixels.js'

const readyCheckbox = document.getElementById('readyCheckbox')
const registerBtn = document.getElementById('registerBtn')
const confirmBox = document.getElementById('confirmBox')
const adminTrigger = document.getElementById('adminTrigger')

let settings = null
let resolveSettingsReady
const settingsReady = new Promise((resolve) => {
  resolveSettingsReady = resolve
})

function applySettings(loaded) {
  if (!loaded) return
  settings = loaded
  initPixels(loaded)
  resolveSettingsReady(loaded)
}

function syncRegisterState() {
  const isReady = readyCheckbox.checked
  registerBtn.disabled = !isReady
  registerBtn.setAttribute('aria-disabled', String(!isReady))
  confirmBox.classList.toggle('is-checked', isReady)
}

readyCheckbox.addEventListener('change', syncRegisterState)
syncRegisterState()

getSettings()
  .then(applySettings)
  .catch((error) => {
    console.warn('Unable to load landing settings:', error)
    applySettings({ ...DEFAULT_SETTINGS, source: 'fallback' })
  })

subscribeToSettings((loaded) => {
  applySettings(loaded)
}).catch((error) => {
  console.warn('Unable to listen for setting updates:', error)
})

async function refreshSettings() {
  try {
    const loaded = await getSettings()
    applySettings(loaded)
  } catch (error) {
    console.warn('Unable to refresh landing settings:', error)
  }
}

window.addEventListener('focus', refreshSettings)
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) refreshSettings()
})

registerBtn.addEventListener('click', async () => {
  if (registerBtn.disabled) return

  try {
    const current = settings || (await settingsReady)
    trackRegisterClick()
    const url = current.whatsappGroupLink || DEFAULT_SETTINGS.whatsappGroupLink
    window.open(url, '_blank', 'noopener,noreferrer')
  } catch (error) {
    console.error('Unable to open registration link:', error)
  }
})

adminTrigger.addEventListener('click', () => {
  window.location.href = './admin-login.html'
})
