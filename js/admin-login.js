import {
  ADMIN_EMAIL,
  getAuth,
  isFirebaseConfigured,
  loadAuth,
} from './firebase-config.js'
import { isMockAdminSession, setMockAdminSession } from './config-service.js'

const EMAIL_STORAGE_KEY = 'hpj_admin_signin_email'

const loginForm = document.getElementById('loginForm')
const emailInput = document.getElementById('email')
const loginBtn = document.getElementById('loginBtn')
const loginBtnText = document.getElementById('loginBtnText')
const loginMessage = document.getElementById('loginMessage')
const mockHint = document.getElementById('mockHint')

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
    case 'auth/missing-email':
      return 'Please enter your admin email.'
    case 'auth/expired-action-code':
    case 'auth/invalid-action-code':
      return 'This sign-in link is invalid or has expired. Request a new one.'
    case 'auth/too-many-requests':
      return 'Too many attempts. Please try again later.'
    case 'auth/network-request-failed':
      return 'Network error. Check your connection and try again.'
    default:
      return error?.message || 'Unable to sign in. Please try again.'
  }
}

emailInput.addEventListener('input', () => {
  emailInput.removeAttribute('aria-invalid')
  if (!loginMessage.hidden) hideMessage()
})

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault()
  hideMessage()

  const email = emailInput.value.trim()

  if (!email) {
    emailInput.setAttribute('aria-invalid', 'true')
    showMessage('Please enter your admin email.')
    return
  }

  if (email.toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
    showMessage('Unauthorized access')
    return
  }

  setLoading(true)

  try {
    if (!isFirebaseConfigured) {
      setMockAdminSession()
      window.location.href = './dashboard.html'
      return
    }

    const [auth, authApi] = await Promise.all([getAuth(), loadAuth()])

    if (authApi.isSignInWithEmailLink(auth, window.location.href)) {
      const credential = await authApi.signInWithEmailLink(
        auth,
        email,
        window.location.href
      )

      if (
        (credential.user?.email || '').toLowerCase() !==
        ADMIN_EMAIL.toLowerCase()
      ) {
        await authApi.signOut(auth)
        throw new Error('Unauthorized access')
      }

      window.localStorage.removeItem(EMAIL_STORAGE_KEY)
      window.location.href = './dashboard.html'
      return
    }

    const actionCodeSettings = {
      url: `${window.location.origin}/admin-login`,
      handleCodeInApp: true,
    }

    await authApi.sendSignInLinkToEmail(auth, email, actionCodeSettings)
    window.localStorage.setItem(EMAIL_STORAGE_KEY, email)
    showMessage(
      'Check your email for a secure sign-in link, then open it to access the dashboard.',
      'success'
    )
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

async function initLoginPage() {
  if (!isFirebaseConfigured) {
    if (isMockAdminSession()) {
      window.location.replace('./dashboard.html')
    }
    return
  }

  try {
    const [auth, authApi] = await Promise.all([getAuth(), loadAuth()])

    if (authApi.isSignInWithEmailLink(auth, window.location.href)) {
      const savedEmail = window.localStorage.getItem(EMAIL_STORAGE_KEY)
      if (savedEmail) emailInput.value = savedEmail
      showMessage('Click Login to complete your sign-in.', 'success')
      return
    }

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

initLoginPage()
