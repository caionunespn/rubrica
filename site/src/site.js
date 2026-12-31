const root = document.documentElement
const system = matchMedia('(prefers-color-scheme: dark)')
const isDark = () => (root.dataset.theme ? root.dataset.theme === 'dark' : system.matches)
const mode = () => (isDark() ? 'dark' : 'light')

// Light or dark, for the page and for what runs in it.
const button = document.querySelector('[data-theme-button]')
const phone = document.querySelector('.phone iframe')
const followers = [
  () => button?.setAttribute('aria-pressed', String(isDark())),
  () => phone?.contentWindow.bloodNative?.theme(mode()),
]
const follow = () => { for (const change of followers) change() }
button?.addEventListener('click', () => {
  root.dataset.theme = isDark() ? 'light' : 'dark'
  try { localStorage.setItem('rubrica-theme', root.dataset.theme) } catch {}
  follow()
})
system.addEventListener('change', follow)
phone?.addEventListener('load', follow)

const said = document.getElementById('said')
for (const copy of document.querySelectorAll('[data-copy]')) {
  const press = copy.querySelector('button')
  const text = press.textContent
  let timer
  press.addEventListener('click', async () => {
    let done = copy.dataset.done
    try { await navigator.clipboard.writeText(copy.dataset.copy) } catch { done = copy.dataset.failed }
    press.textContent = said.textContent = done
    clearTimeout(timer)
    timer = setTimeout(() => {
      press.textContent = text
      said.textContent = ''
    }, 2000)
  })
}

const plate = document.querySelector('.plate')
if (plate) await openPlate(plate)
follow()

// The stories of the home page run in a frame of the catalog, which this asks in the same
// words as the page of the catalog does. The values in the code become its controls.
async function openPlate(plate) {
  const frame = plate.querySelector('iframe')
  const open = plate.querySelector('[data-open]')
  const sent = plate.querySelector('[data-sent]')
  const titles = [...plate.querySelectorAll('[data-story]')]
  const catalog = new URL('../', frame.src)
  const page = await fetch(catalog).then((response) => response.text()).catch(() => '')
  const about = JSON.parse(new DOMParser().parseFromString(page, 'text/html').getElementById('catalog')?.textContent ?? '{"components":[]}')
  const first = titles.find(({ dataset }) => dataset.story.endsWith('last_one')) ?? titles[0]
  const { controls = [] } = about.components.find(({ id }) => id === first.dataset.story.split('/')[0]) ?? {}
  let story = first.dataset.story
  let asked = 0
  let values = new Map()

  const fields = new Map(controls.flatMap(({ name, kind, choices }) => {
    const place = plate.querySelector(`[data-field="${name}"]`)
    if (!place) return []
    const number = kind === 'whole' || kind === 'number'
    const input = document.createElement(kind === 'choice' ? 'select' : 'input')
    if (kind === 'choice') input.append(...choices.map((choice) => new Option(`.${choice}`, choice)))
    else input.type = number ? 'number' : 'text'
    input.className = 'value'
    input.setAttribute('aria-label', name)
    input.addEventListener(kind === 'choice' ? 'change' : 'input', () => {
      if (number && (input.value === '' || !input.validity.valid)) return
      values.set(name, input.value)
      ask({ start: false, set: String(new URLSearchParams([[name, input.value]])) })
    })
    place.replaceChildren(input)
    return [[name, input]]
  }))

  function ask({ start = false, set } = {}) {
    frame.contentWindow.postMessage({ type: 'show', id: ++asked, start, story, set, values: String(new URLSearchParams([...values])), theme: mode(), dir: 'ltr', text: 100 }, location.origin)
    const look = new URLSearchParams({ story, theme: mode() })
    for (const [name, value] of values) look.set(`c.${name}`, value)
    open.href = `${catalog}?${look}`
  }
  function choose(title) {
    story = title.dataset.story
    values = new Map()
    for (const other of titles) {
      other.setAttribute('aria-pressed', String(other === title))
      other.closest('.row').classList.toggle('chosen', other === title)
    }
    ask({ start: true })
  }

  addEventListener('message', ({ source, origin, data }) => {
    if (source !== frame.contentWindow || origin !== location.origin || data?.type !== 'report') return
    const report = JSON.parse(data.report)
    if (report.story !== story) return
    if (report.action) sent.textContent = report.action
    for (const { name, text } of report.values) {
      const input = fields.get(name)
      if (input && input !== document.activeElement) input.value = text
    }
  })
  for (const title of titles) title.addEventListener('click', () => choose(title))
  const begin = () => {
    choose(first)
    followers.push(() => ask())
  }
  if (frame.contentDocument?.readyState === 'complete' && frame.contentWindow.location.href !== 'about:blank') begin()
  else frame.addEventListener('load', begin, { once: true })
}

// On a wide screen the menu is always open, and on a small one it starts closed.
const menu = document.querySelector('.side details')
if (menu) {
  const wide = matchMedia('(min-width: 60rem)')
  const set = () => { menu.open = wide.matches }
  wide.addEventListener('change', set)
  set()
}

const seen = new IntersectionObserver((entries) => {
  for (const entry of entries) if (entry.isIntersecting) {
    entry.target.classList.add('signed-now')
    seen.unobserve(entry.target)
  }
}, { threshold: 0.6 })
for (const signature of document.querySelectorAll('.signature')) seen.observe(signature)
