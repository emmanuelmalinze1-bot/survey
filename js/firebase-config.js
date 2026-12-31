const FIREBASE_VERSION = '10.12.5'
const CDN_BASE = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}`

export const ADMIN_EMAIL = 'emmanuelmalinze98@gmail.com'
export const MOCK_ADMIN_PASSWORD = '20262027'

export const firebaseConfig = {
  apiKey: 'AIzaSyBSLBEjgw0SyCwBCCv1iFAROXQ6mPgxAYU',
  authDomain: 'survey-d89b0.firebaseapp.com',
  projectId: 'survey-d89b0',
  storageBucket: 'survey-d89b0.firebasestorage.app',
  messagingSenderId: '935660002754',
  appId: '1:935660002754:web:e13e6aaacc043de42f8a5b',
  measurementId: 'G-8Z4VYYZTL4',
}

export const isFirebaseConfigured = [
  firebaseConfig.apiKey,
  firebaseConfig.authDomain,
  firebaseConfig.projectId,
  firebaseConfig.appId,
].every((value) => typeof value === 'string' && value.trim().length > 0)

if (!isFirebaseConfigured) {
  console.info(
    '[High Posting Jobs] Mock mode active: Firebase keys are missing from js/firebase-config.js. Settings use localStorage and admin login uses the demo password.'
  )
}

let appPromise = null
let dbPromise = null
let authPromise = null

export function getFirebaseApp() {
  if (!isFirebaseConfigured) {
    return Promise.reject(new Error('Firebase is not configured.'))
  }

  if (!appPromise) {
    appPromise = import(`${CDN_BASE}/firebase-app.js`).then(
      ({ initializeApp, getApps, getApp }) =>
        getApps().length ? getApp() : initializeApp(firebaseConfig)
    )
  }

  return appPromise
}

export function getDb() {
  if (!dbPromise) {
    dbPromise = Promise.all([
      getFirebaseApp(),
      import(`${CDN_BASE}/firebase-firestore.js`),
    ]).then(([app, firestore]) => firestore.getFirestore(app))
  }

  return dbPromise
}

export function getAuth() {
  if (!authPromise) {
    authPromise = Promise.all([
      getFirebaseApp(),
      import(`${CDN_BASE}/firebase-auth.js`),
    ]).then(([app, auth]) => auth.getAuth(app))
  }

  return authPromise
}

export function loadFirestore() {
  return import(`${CDN_BASE}/firebase-firestore.js`)
}

export function loadAuth() {
  return import(`${CDN_BASE}/firebase-auth.js`)
}
