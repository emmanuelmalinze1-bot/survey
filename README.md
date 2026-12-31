# High Posting Jobs — Landing Page & Admin Dashboard

A Netlify-ready, responsive lead-generation landing page with a protected admin dashboard. Settings (WhatsApp group link, Facebook Pixel ID, TikTok Pixel ID) are stored in Firebase Firestore and editable only by the authorized admin.

The site works immediately in **mock mode** (browser `localStorage`) until you paste your Firebase keys.

## Project structure

- `index.html` — Landing page
- `admin-login.html` — Admin login
- `dashboard.html` — Admin dashboard
- `css/styles.css` — Shared styling
- `js/firebase-config.js` — Firebase keys + `isFirebaseConfigured` flag
- `js/config-service.js` — Firestore read/write with automatic mock fallback
- `js/pixels.js` — Dynamic Meta Pixel + TikTok Pixel loader
- `js/landing.js` — Checkbox gating, CTA behavior, secret `2026` admin trigger
- `js/admin-login.js` — Firebase Auth login + strict admin email check
- `js/dashboard.js` — Dashboard CRUD, validation, toasts, logout
- `firestore.rules` — Firestore security rules
- `firebase.json` — Firebase hosting/Firestore config
- `netlify.toml` — Clean URL redirects for Netlify

## 1. Preview immediately (mock mode)

Serve the project root with any static server, for example:

```bash
python3 -m http.server 8080
```

Open `http://localhost:8080`.

In mock mode:

- The landing page loads default settings from `js/config-service.js`.
- The `REGISTER NOW!` button stays disabled until the confirmation checkbox is checked.
- Clicking the `2026` in `© 2026 High Posting Jobs` opens the admin login page.
- Sign in with only `emmanuelmalinze98@gmail.com` (no password required in mock mode).
- Dashboard edits are saved to `localStorage` and persist across refreshes.

If you use the Netlify CLI (`npm i -g netlify-cli`, then `netlify dev`), the clean URLs `/admin-login` and `/dashboard` also work locally.

## 2. Create the Firebase project

1. Go to the [Firebase console](https://console.firebase.google.com/) and create a new project.
2. Add a **Web app** to the project (`Project settings` → `General` → `Your apps` → `</>`).
3. Copy the generated config values.

## 3. Enable passwordless Email Link authentication

Login only asks for the admin email — no password field.

1. In Firebase Console, open `Build` → `Authentication`.
2. Click `Get started`.
3. Open the `Sign-in method` tab, enable **Email link (passwordless sign-in)**, and save.
4. Under `Templates`, make sure the email template is set up so Firebase can send the sign-in link.
5. In `Authentication` → `Settings` → `Authorized domains`, add your Netlify domain (and keep `localhost` for local testing).
6. You do not need to create a password user; the first successful email-link sign-in creates the account for `emmanuelmalinze98@gmail.com`. The app rejects and signs out any other email.

## 4. Create Firestore and publish rules

1. In Firebase Console, open `Build` → `Firestore Database`.
2. Click `Create database`, choose a location, and start in production mode.
3. Publish the included security rules using the Firebase CLI from this directory:

```bash
npm install -g firebase-tools
firebase login
firebase use --add   # select your Firebase project
firebase deploy --only firestore:rules
```

The rules allow public reads of `config/appSettings` and writes only from the authenticated admin email:

```
config/appSettings
  read: anyone
  write: authenticated user with email emmanuelmalinze98@gmail.com
```

## 5. Paste your Firebase config

Edit `js/firebase-config.js` and replace the placeholder values in `firebaseConfig`:

```js
export const firebaseConfig = {
  apiKey: 'YOUR_API_KEY',
  authDomain: 'YOUR_PROJECT.firebaseapp.com',
  projectId: 'YOUR_PROJECT_ID',
  storageBucket: 'YOUR_PROJECT.appspot.com',
  messagingSenderId: 'YOUR_SENDER_ID',
  appId: 'YOUR_APP_ID',
}
```

Once `apiKey`, `authDomain`, `projectId`, and `appId` are non-empty, `isFirebaseConfigured` becomes `true` and the app switches from mock mode to Firebase automatically.

## 6. Test the full flow

1. Open `/` and confirm the checkbox enables/disables `REGISTER NOW!`.
2. Check the box and click `REGISTER NOW!` — it should open the saved WhatsApp link in a new tab.
3. Click `2026` in the footer to reach `/admin-login`.
4. Try an unauthorized email — it should show `Unauthorized access` and refuse entry. No password field is needed.
5. Sign in with only `emmanuelmalinze98@gmail.com`. In mock mode you go straight in; with Firebase configured, Firebase emails you a secure sign-in link to open.
6. On the dashboard, update the WhatsApp link (must start with `https://chat.whatsapp.com/` or `https://wa.me/`) and both Pixel IDs.
7. Refresh the landing page — the new WhatsApp link and pixels should be used.
8. Click `Logout` — you should return to `/admin-login` and be unable to open `/dashboard` directly.

If no `config/appSettings` document exists yet, the dashboard loads the defaults and shows a **Save defaults now** button to create the document.

## 7. Deploy to Netlify

1. Push this repository to GitHub/GitLab, or drag the project folder into Netlify.
2. Set no build command and set publish directory to `.` (or rely on `netlify.toml`).
3. Deploy. `netlify.toml` rewrites `/admin-login` → `/admin-login.html` and `/dashboard` → `/dashboard.html`.

## Firestore data model

Collection: `config`
Document: `appSettings`

```json
{
  "whatsappGroupLink": "https://chat.whatsapp.com/...",
  "facebookPixelId": "2254917155443022",
  "tiktokPixelId": "DC3TUAJC77UCAR1O36VG",
  "updatedAt": "<Firestore Timestamp>"
}
```

## Notes

- Pixel scripts are injected dynamically on the landing page only when a valid ID is configured.
- Conversion events are fired when an enabled `REGISTER NOW!` button is clicked (`fbq` → `Lead`, TikTok → `ClickButton`).
- All UI icons are inline SVGs, including authentic WhatsApp, Facebook, and TikTok brand marks.
- In mock mode, localStorage keys are `hpj_app_settings` and `hpj_mock_admin_session`.
