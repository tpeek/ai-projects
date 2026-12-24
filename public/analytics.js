if (
  location.origin === 'https://ai.tylerpeek.com' &&
  window === window.top &&
  !navigator.globalPrivacyControl &&
  navigator.doNotTrack !== '1'
) {
  // Only the static canonical path goes to GoatCounter, even on numbered world links.
  const path = new URL(document.querySelector('link[rel="canonical"]').href).pathname
  const pixel = new Image()
  pixel.fetchPriority = 'low'
  pixel.referrerPolicy = 'no-referrer'
  pixel.src =
    'https://tpeek-ai.goatcounter.com/count?' +
    new URLSearchParams({ p: path, rnd: String(Math.random()) })
}
