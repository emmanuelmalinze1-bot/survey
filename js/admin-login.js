import {
  ADMIN_EMAIL,
  MOCK_ADMIN_PASSWORD,
  getAuth,
  isFirebaseConfigured,
  loadAuth,
} from './firebase-config.js'
import { isMockAdminSession, setMockAdminSession } from './config-service.js'

const loginForm = document.getElementById('loginForm')
const emailInput = document.getElementById('email')
const passwordInput = document.getElementById('password')
const passwordToggle = document.getElementById('passwordToggle')
const loginBtn = document.getElementById('loginBtn')
const loginBtnText = document.getElementById('loginBtnText')
const loginMessage = document.getElementById('loginMessage')
const mockHint = document.getElementById('mockHint')

const EYE_ICON = `
  <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>`

const EYE_OFF_ICON = `
  <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
    <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.5 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
    <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3.5 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
    <line x1="2" x2="22" y1="2" y2="22" />
  </svg>`

if (mockHint) {
  mockHint.hidden = isFirebaseConfigured
}

function showMessage(message, type = 'error') {
  loginMessage.textContent = message
  loginMessage.className = `form-message is-${type}`
  loginMessage.hidden = false
}

function hideMessage() {
  loginMessage.hidden = true
  loginMessage.textContent = ''
}

function setLoading(isLoading) {
  loginBtn.disabled = isLoading
  loginBtn.classList.toggle('is-loading', isLoading)
  loginBtnText.textContent = isLoading ? 'Signing in...' : 'Login'
}

function mapAuthError(error) {
  if (error?.message === 'Unauthorized access') return 'Unauthorized access'
  switch (error?.code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.'
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Invalid email or password.'
    case 'auth/too-many-requests':
      return 'Too many attempts. Please try again later.'
    case 'auth/network-request-failed':
      return 'Network error. Check your connection and try again.'
    default:
      return error?.message || 'Unable to sign in. Please try again.'
  }
}

passwordToggle.addEventListener('click', () => {
  const isHidden = passwordInput.type === 'password'
  passwordInput.type = isHidden ? 'text' : 'password'
  passwordToggle.setAttribute(
    'aria-label',
    isHidden ? 'Hide password' : 'Show password'
  )
  passwordToggle.setAttribute('aria-pressed', String(isHidden))
  passwordToggle.innerHTML = isHidden ? EYE_OFF_ICON : EYE_ICON
})
;[emailInput, passwordInput].forEach((input) => {
  input.addEventListener('input', () => {
    input.removeAttribute('aria-invalid')
    if (!loginMessage.hidden) hideMessage()
  })
})

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault()
  hideMessage()

  const email = emailInput.value.trim()
  const password = passwordInput.value

  if (!email || !password) {
    if (!email) emailInput.setAttribute('aria-invalid', 'true')
    if (!password) passwordInput.setAttribute('aria-invalid', 'true')
    showMessage('Please enter both your email and password.')
    return
  }

  if (email.toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
    showMessage('Unauthorized access')
    return
  }

  setLoading(true)

  try {
    if (!isFirebaseConfigured) {
      if (password !== MOCK_ADMIN_PASSWORD) {
        throw new Error(
          `Invalid password. In mock mode use the demo password ${MOCK_ADMIN_PASSWORD}.`
        )
      }
      setMockAdminSession()
      window.location.href = './dashboard.html'
      return
    }

    const [auth, authApi] = await Promise.all([getAuth(), loadAuth()])
    const credential = await authApi.signInWithEmailAndPassword(
      auth,
      email,
      password
    )

    if (
      (credential.user?.email || '').toLowerCase() !== ADMIN_EMAIL.toLowerCase()
    ) {
      await authApi.signOut(auth)
      throw new Error('Unauthorized access')
    }

    window.location.href = './dashboard.html'
  } catch (error) {
    const message = mapAuthError(error)
    if (message === 'Unauthorized access') {
      showMessage('Unauthorized access')
    } else {
      showMessage(message)
    }
  } finally {
    setLoading(false)
  }
})

async function redirectIfAlreadySignedIn() {
  if (!isFirebaseConfigured) {
    if (isMockAdminSession()) {
      window.location.replace('./dashboard.html')
    }
    return
  }

  try {
    const [auth, authApi] = await Promise.all([getAuth(), loadAuth()])
    authApi.onAuthStateChanged(auth, (user) => {
      if (
        user &&
        (user.email || '').toLowerCase() === ADMIN_EMAIL.toLowerCase()
      ) {
        window.location.replace('./dashboard.html')
      }
    })
  } catch (error) {
    console.warn('Unable to check existing auth session:', error)
  }
}

redirectIfAlreadySignedIn()
