// Runs inside the preview, next to the app. It does what the page asks and says when it is
// done, and passes on what the gallery reports.
{
  const ANSWER_MS = 100
  const REPORT = 'historias '
  const { documentElement: root } = document
  // Its own site, and in `historias dev` the two names that only this computer answers at.
  const pages = [location.origin, ...['localhost', '127.0.0.1'].map((host) => `http://${host}:${location.port}`)]
  let page = null
  let last = 0
  let alive = false
  // A story that was asked for and is not on the screen yet.
  let opening = false

  const tell = (message) => page?.source.postMessage(message, page.origin)
  const answer = () => {
    opening = false
    tell({ type: 'shown', id: last, stopped: !document.getElementById('problem').hidden })
  }

  function heard(line) {
    if (line === 'drawn') return answer()
    if (!alive) tell({ type: 'alive' })
    alive = true
    tell({ type: 'report', report: line })
  }

  const log = console.log
  console.log = (...said) => {
    if (typeof said[0] === 'string' && said[0].startsWith(REPORT)) heard(said[0].slice(REPORT.length))
    else log(...said)
  }

  function follow(link) {
    history.replaceState(null, '', link)
    dispatchEvent(new HashChangeEvent('hashchange'))
  }

  function look({ theme, dir, text }) {
    root.dir = dir
    root.dataset.theme = theme
    root.dataset.text = String(text / 100)
    root.style.setProperty('--text', String(text / 100))
  }

  // A frame among many, which has everything in its address.
  const still = new URLSearchParams(location.search)
  if (still.has('still')) look({ theme: still.get('theme'), dir: still.get('dir'), text: Number(still.get('text')) })

  addEventListener('message', ({ source, origin, data }) => {
    if (source !== parent || !pages.includes(origin) || data?.type !== 'show') return
    page = { source, origin }
    last = data.id
    look(data)
    dispatchEvent(new Event('blood-native:theme'))
    dispatchEvent(new Event('blood-native:text'))
    const whole = `#/${encodeURI(data.story)}${data.values && `?${data.values}`}`
    if (data.start) {
      opening = true
      follow(whole)
    }
    else if (data.set) {
      follow(`#/set?${data.set}`)
      // A new gallery opens the story at this address, with every value.
      history.replaceState(null, '', whole)
    }
    // Late enough for a change to have been drawn. The gallery itself says when a story is.
    setTimeout(() => opening || answer(), ANSWER_MS)
  })

  addEventListener('DOMContentLoaded', () => {
    const problem = document.getElementById('problem')
    // The gallery hides it as it starts, which says nothing about the story.
    new MutationObserver(() => problem.hidden || answer()).observe(problem, { attributeFilter: ['hidden'] })
  })
}
