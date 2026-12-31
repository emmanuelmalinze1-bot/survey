import {
  ADMIN_EMAIL,
  getDb,
  isFirebaseConfigured,
  loadFirestore,
} from './firebase-config.js'

export const DEFAULT_SETTINGS = {
  whatsappGroupLink:
    'https://chat.whatsapp.com/JpvaBNpdUo17JGVVtCospa?se=cl&p=i&iam=2',
  facebookPixelId: '2254917155443022',
  tiktokPixelId: 'DC3TUAJC77UCAR1O36VG',
}

const SETTINGS_STORAGE_KEY = 'hpj_app_settings'
const MOCK_SESSION_KEY = 'hpj_mock_admin_session'
const CONFIG_COLLECTION = 'config'
const CONFIG_DOCUMENT = 'appSettings'

function cleanString(value, fallback) {
  return typeof value === 'string' && value.trim().length > 0
    ? value.trim()
    : fallback
}

function toIsoString(value) {
  if (!value) return null
  if (typeof value === 'string') return value
  if (typeof value.toDate === 'function') return value.toDate().toISOString()
  if (value instanceof Date) return value.toISOString()
  return null
}

function readStoredSettings() {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    return parsed
  } catch (error) {
    console.warn('Unable to read cached settings:', error)
    return null
  }
}

function writeStoredSettings(settings) {
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings))
  } catch (error) {
    console.warn('Unable to cache settings:', error)
  }
}

function buildSettings(data, meta) {
  return {
    whatsappGroupLink: cleanString(
      data.whatsappGroupLink,
      DEFAULT_SETTINGS.whatsappGroupLink
    ),
    facebookPixelId: cleanString(
      data.facebookPixelId,
      DEFAULT_SETTINGS.facebookPixelId
    ),
    tiktokPixelId: cleanString(
      data.tiktokPixelId,
      DEFAULT_SETTINGS.tiktokPixelId
    ),
    updatedAt: toIsoString(data.updatedAt),
    ...meta,
  }
}

function readMockSettings() {
  const stored = readStoredSettings()
  if (!stored) {
    return buildSettings(DEFAULT_SETTINGS, { exists: false, source: 'mock' })
  }
  return buildSettings(stored, { exists: true, source: 'mock' })
}

export async function getSettings() {
  if (!isFirebaseConfigured) {
    return readMockSettings()
  }

  try {
    const [db, firestore] = await Promise.all([getDb(), loadFirestore()])
    const snapshot = await firestore.getDoc(
      firestore.doc(db, CONFIG_COLLECTION, CONFIG_DOCUMENT)
    )

    if (!snapshot.exists()) {
      return buildSettings(DEFAULT_SETTINGS, {
        exists: false,
        source: 'firestore',
      })
    }

    return buildSettings(snapshot.data() || {}, {
      exists: true,
      source: 'firestore',
    })
  } catch (error) {
    console.warn('Firestore read failed, using local fallback:', error)
    return {
      ...readMockSettings(),
      source: 'mock-fallback',
    }
  }
}

export async function saveSettings(partialSettings) {
  const current = await getSettings()
  const nextSettings = {
    whatsappGroupLink:
      partialSettings.whatsappGroupLink ?? current.whatsappGroupLink,
    facebookPixelId: partialSettings.facebookPixelId ?? current.facebookPixelId,
    tiktokPixelId: partialSettings.tiktokPixelId ?? current.tiktokPixelId,
  }
  const nowIso = new Date().toISOString()

  if (!isFirebaseConfigured) {
    const saved = { ...nextSettings, updatedAt: nowIso }
    writeStoredSettings(saved)
    return buildSettings(saved, { exists: true, source: 'mock' })
  }

  const [db, firestore] = await Promise.all([getDb(), loadFirestore()])

  try {
    await firestore.setDoc(
      firestore.doc(db, CONFIG_COLLECTION, CONFIG_DOCUMENT),
      {
        ...nextSettings,
        updatedAt: firestore.serverTimestamp(),
      },
      { merge: true }
    )
  } catch (error) {
    console.error('Firestore write failed:', error)
    throw new Error(
      'Could not save to Firestore. Check your connection and security rules.'
    )
  }

  writeStoredSettings({ ...nextSettings, updatedAt: nowIso })
  return buildSettings(
    { ...nextSettings, updatedAt: nowIso },
    { exists: true, source: 'firestore' }
  )
}

export function seedDefaultSettings() {
  return saveSettings(DEFAULT_SETTINGS)
}

export async function subscribeToSettings(onChange) {
  const handleStorage = (event) => {
    if (event.key !== SETTINGS_STORAGE_KEY) return
    onChange(readMockSettings())
  }

  window.addEventListener('storage', handleStorage)
  let unsubscribeFirestore = null

  if (isFirebaseConfigured) {
    try {
      const [db, firestore] = await Promise.all([getDb(), loadFirestore()])
      unsubscribeFirestore = firestore.onSnapshot(
        firestore.doc(db, CONFIG_COLLECTION, CONFIG_DOCUMENT),
        (snapshot) => {
          const next = snapshot.exists()
            ? buildSettings(snapshot.data() || {}, {
                exists: true,
                source: 'firestore',
              })
            : buildSettings(DEFAULT_SETTINGS, {
                exists: false,
                source: 'firestore',
              })
          onChange(next)
        },
        (error) => {
          console.warn('Firestore realtime listener failed:', error)
        }
      )
    } catch (error) {
      console.warn('Unable to subscribe to Firestore settings:', error)
    }
  }

  return () => {
    window.removeEventListener('storage', handleStorage)
    if (typeof unsubscribeFirestore === 'function') unsubscribeFirestore()
  }
}

export function setMockAdminSession() {
  try {
    window.localStorage.setItem(
      MOCK_SESSION_KEY,
      JSON.stringify({ email: ADMIN_EMAIL, signedInAt: Date.now() })
    )
  } catch (error) {
    console.warn('Unable to create mock admin session:', error)
  }
}

export function isMockAdminSession() {
  try {
    const raw = window.localStorage.getItem(MOCK_SESSION_KEY)
    if (!raw) return false
    const parsed = JSON.parse(raw)
    return (
      parsed &&
      typeof parsed.email === 'string' &&
      parsed.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()
    )
  } catch (error) {
    console.warn('Unable to read mock admin session:', error)
    return false
  }
}

export function clearMockAdminSession() {
  try {
    window.localStorage.removeItem(MOCK_SESSION_KEY)
  } catch (error) {
    console.warn('Unable to clear mock admin session:', error)
  }
}
