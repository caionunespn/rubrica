// What blood-web has no way to do: talk to the preview, which is another site, and say
// what this browser is. Everything that is decided is decided in Blood.
customElements.define('story-preview', class extends HTMLElement {
  static observedAttributes = ['data-ask']

  connectedCallback() {
    this.addEventListener('load', this, true)
    addEventListener('message', this)
  }

  disconnectedCallback() { removeEventListener('message', this) }

  attributeChangedCallback() { this.ask() }

  handleEvent({ type, target, source, origin, data }) {
    const frame = this.querySelector('iframe')
    if (type === 'load' && target === frame) {
      this.ready = frame
      // For a reload of this page, which would meet the same process.
      sessionStorage.preview = new URL(frame.src).hostname
      this.ask()
    } else if (type === 'message' && source === frame?.contentWindow && origin === new URL(frame.src).origin) {
      if (data?.type === 'alive') this.tell('loaded')
      if (data?.type === 'shown') this.tell(`${data.stopped ? 'stopped' : 'shown'} ${data.id}`)
      if (data?.type === 'report') this.tell(`report ${data.report}`)
    }
  }

  ask() {
    const frame = this.querySelector('iframe')
    if (frame && this.ready === frame) frame.contentWindow.postMessage({ type: 'show', ...JSON.parse(this.dataset.ask) }, new URL(frame.src).origin)
  }

  tell(words) {
    const input = this.querySelector('input')
    input.value = words
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }
})

// blood-web copies only on a page without an app.
customElements.define('copy-text', class extends HTMLElement {
  connectedCallback() { this.addEventListener('click', this) }

  async handleEvent({ target }) {
    let word = 'Copied'
    await navigator.clipboard.writeText(this.dataset.text).catch(() => { word = 'Select the text and copy it' })
    target.textContent = word
    document.getElementById('said').textContent = word
    setTimeout(() => { target.textContent = 'Copy' }, 1500)
  }
})

const page = document.getElementById('page')
// The shortcut goes to a search that may have words in it already.
page.addEventListener('focusin', ({ target }) => target.type === 'search' && target.select())

// How `web.Wire` writes a `str`: the mark of the type, the length and the bytes.
const STR = 'f0600d5d19836e82'
// On a site that `historias build` made, the stories are in the page.
const built = document.getElementById('catalog')
const text = new TextEncoder().encode(JSON.stringify({
  ...(built && { catalog: JSON.parse(built.textContent) }),
  host: built ? '' : sessionStorage.preview ?? (location.hostname === 'localhost' ? '127.0.0.1' : 'localhost'),
  port: location.port && `:${location.port}`,
  apple: /Mac|iPhone|iPad/.test(navigator.platform),
}))
page.dataset.bwProps = STR + [...new Uint8Array(new Uint32Array([text.length]).buffer), ...text].map((byte) => byte.toString(16).padStart(2, '0')).join('')
await import('./blood-boot.min.js')
