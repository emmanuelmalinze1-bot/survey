function isValidId(value) {
  return typeof value === 'string' && value.trim().length > 0
}

function initFacebookPixel(pixelId) {
  if (!isValidId(pixelId)) return

  if (!window.fbq) {
    /* eslint-disable */
    !(function (f, b, e, v, n, t, s) {
      if (f.fbq) return
      n = f.fbq = function () {
        n.callMethod
          ? n.callMethod.apply(n, arguments)
          : n.queue.push(arguments)
      }
      if (!f._fbq) f._fbq = n
      n.push = n
      n.loaded = !0
      n.version = '2.0'
      n.queue = []
      t = b.createElement(e)
      t.async = !0
      t.src = v
      s = b.getElementsByTagName(e)[0]
      s.parentNode.insertBefore(t, s)
    })(
      window,
      document,
      'script',
      'https://connect.facebook.net/en_US/fbevents.js'
    )
    /* eslint-enable */
  }

  if (window.__hpjFbPixelId === pixelId.trim()) return
  window.__hpjFbPixelId = pixelId.trim()
  window.fbq('init', pixelId.trim())
  window.fbq('track', 'PageView')
}

function initTikTokPixel(pixelId) {
  if (!isValidId(pixelId)) return
  const id = pixelId.trim()
  if (window.__hpjTtqPixelId === id) return
  window.__hpjTtqPixelId = id

  /* eslint-disable */
  ;(function (w, d, t) {
    w.TiktokAnalyticsObject = t
    var ttq = (w[t] = w[t] || [])
    ttq.methods = [
      'page',
      'track',
      'identify',
      'instances',
      'debug',
      'on',
      'off',
      'once',
      'ready',
      'alias',
      'group',
      'enableCookie',
      'disableCookie',
    ]
    ttq.setAndDefer = function (t, e) {
      t[e] = function () {
        t.push([e].concat(Array.prototype.slice.call(arguments, 0)))
      }
    }
    if (!ttq.load) {
      for (var i = 0; i < ttq.methods.length; i++) {
        ttq.setAndDefer(ttq, ttq.methods[i])
      }
      ttq.instance = function (t) {
        for (var e = ttq._i[t] || [], n = 0; n < ttq.methods.length; n++) {
          ttq.setAndDefer(e, ttq.methods[n])
        }
        return e
      }
      ttq.load = function (e, n) {
        var scriptUrl = 'https://analytics.tiktok.com/i18n/pixel/events.js'
        ttq._i = ttq._i || {}
        ttq._i[e] = []
        ttq._i[e]._u = scriptUrl
        ttq._t = ttq._t || {}
        ttq._t[e] = +new Date()
        ttq._o = ttq._o || {}
        ttq._o[e] = n || {}
        var o = d.createElement('script')
        o.type = 'text/javascript'
        o.async = true
        o.src = scriptUrl + '?sdkid=' + e + '&lib=' + t
        var a = d.getElementsByTagName('script')[0]
        a.parentNode.insertBefore(o, a)
      }
    }
    ttq.load(id)
    ttq.page()
  })(window, document, 'ttq')
  /* eslint-enable */
}

export async function initPixels(settings) {
  try {
    if (settings?.facebookPixelId) {
      initFacebookPixel(settings.facebookPixelId)
    }
    if (settings?.tiktokPixelId) {
      initTikTokPixel(settings.tiktokPixelId)
    }
  } catch (error) {
    console.warn('Unable to initialize ad pixels:', error)
  }
}

export function trackRegisterClick() {
  try {
    if (typeof window.fbq === 'function') {
      window.fbq('track', 'Lead')
    }
    if (window.ttq && typeof window.ttq.track === 'function') {
      window.ttq.track('ClickButton', {
        description: 'Register Now — High Posting Jobs',
      })
    }
  } catch (error) {
    console.warn('Unable to track conversion event:', error)
  }
}
