// Captures the console screenshots of the documentation site and of the website.
//
// Run against a SCRATCH stack filled by demo-seed/seed.ts (see README.md):
//
//   PLAYWRIGHT_BROWSERS_PATH=... npx tsx capture-screenshots.ts [name-filter]
//
// Writes assets/images/<section>/<name>.png (up to 1600 px wide, cut to the
// page's content unless the shot says `page: true`; the website set goes to
// SHOTS_DIR/website). Anything that looks like a
// credential (API keys, tokens, pairing codes, TOTP secrets and QR codes) is
// blurred before each capture. With TEXT_DIR set, the visible text of every
// capture is written there too, so it can be searched for anything that is
// not demo data.

import { spawn, spawnSync } from 'node:child_process'
import { mkdirSync, statSync, unlinkSync, existsSync, writeFileSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createHash, randomBytes } from 'node:crypto'
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright'
import sharp from 'sharp'
import { toEnglish, toVietnamese } from './demo-seed/vietnamese.ts'
import { API, call, CONSOLE, DEMO_PASSWORD, freshCode, HERE, loadState, signIn, WEB } from './demo-seed/lib.ts'

const ROOT = join(HERE, '..', '..')
const OUT = process.env.SHOTS_DIR ?? join(ROOT, 'assets', 'images')
const TEXT_DIR = process.env.TEXT_DIR
const MAX_BYTES = 300 * 1024
// Twice the width of the text column of the documentation site.
const DOCS_WIDTH = 1600
// The website set is also taken in the other language of the site and for
// phones: SHOT_LANG=en|vi, SHOT_SIZE=desktop|phone. Only "website" images
// have these variants; their file names get -vi, -phone or -phone-vi.
const LANG = process.env.SHOT_LANG === 'vi' ? 'vi' : 'en'
const PHONE = process.env.SHOT_SIZE === 'phone'
const VARIANT = LANG !== 'en' || PHONE
const SUFFIX = `${PHONE ? '-phone' : ''}${LANG === 'vi' ? '-vi' : ''}`
// The console's words in both languages, where a shot has to click on one.
const T = (en: string, vi: string) => (LANG === 'vi' ? vi : en)
// The argument is a plain text to look for in "section/name", never a pattern.
// Several texts are separated by commas.
const FILTER = process.argv[2] ? new RegExp(process.argv[2].replace(/[.*+?^${}()|[\]\\]/g, '\\$&').split(',').join('|')) : null
const st = loadState()
const log = (...a: unknown[]) => console.log('[capture]', ...a)

// ---------------------------------------------------------------------------
// Page preparation
// ---------------------------------------------------------------------------

// Hides toasts and animations; blurs anything that looks like a secret.
async function prepare(page: Page, consolePage = false) {
  await page.addStyleTag({
    content: `
      [data-sonner-toaster], [data-sonner-toast], .Toastify, [role="status"][aria-live="polite"]:empty,
      nextjs-portal, [data-nextjs-toast] { display: none !important; }
      *, *::before, *::after { animation-duration: 0s !important; animation-delay: 0s !important; transition: none !important; caret-color: transparent !important; }
      .docs-mask { filter: blur(6px) !important; }
    `,
  })
  // The scratch stack runs on a local address; show the public URL an
  // installation would have instead (for example in the SAML service-provider URLs).
  await page.evaluate((origins) => {
    // No named functions in here: tsx would wrap them in a helper the page does not have.
    const pub = 'https://ctem.example.com'
    // An address with break opportunities is several nodes: join them in the
    // innermost element that holds the whole address.
    for (const el of Array.from(document.querySelectorAll('main *')))
      if (el.children.length && origins.some((o) => el.textContent?.includes(o) && !Array.from(el.childNodes).some((c) => c.textContent?.includes(o)))) el.textContent = el.textContent
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    for (let n = walker.nextNode(); n; n = walker.nextNode())
      for (const o of origins) if (n.textContent?.includes(o)) n.textContent = n.textContent.split(o).join(o.includes('://') ? pub : new URL(pub).host)
    for (const el of Array.from(document.querySelectorAll('input, textarea')) as HTMLInputElement[])
      for (const o of origins) if (el.value?.includes(o)) el.value = el.value.split(o).join(o.includes('://') ? pub : new URL(pub).host)
  }, [new URL(WEB).origin, new URL(CONSOLE).origin, new URL(API).origin, WEB.replace('localhost', '127.0.0.1'), CONSOLE.replace('localhost', '127.0.0.1'), new URL(WEB).host, new URL(CONSOLE).host])
  // A request that came from the Docker bridge shows a private address: show a documentation address instead.
  // The console and the sensor approval page show the caller's address: there, loopback too.
  await page.evaluate((loopback) => {
    const priv = loopback ? /\b(127\.0\.0\.1|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)\b(?!\/\d)/g : /\b(10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|192\.168\.\d+\.\d+)\b(?!\/\d)/g
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    for (let n = walker.nextNode(); n; n = walker.nextNode()) if (priv.test(n.textContent ?? '')) n.textContent = (n.textContent ?? '').replace(priv, '192.0.2.45')
  }, consolePage)
  await page.evaluate(() => {
    // API keys, sensor keys, JWTs, TOTP URIs and secrets (also in groups of
    // four), pairing codes, PEM blocks, webhook URLs, AWS key IDs.
    const secret =
      /(oct[sak]?_[A-Za-z0-9_-]{3,}|rda_[A-Za-z0-9]{3,}|eyJ[A-Za-z0-9_-]{8,}|otpauth:\/\/|\b(?=[0-9]*[A-Z])[A-Z0-9]{4}-(?=[0-9]*[A-Z])[A-Z0-9]{4}\b|\b[A-Z2-7]{16,}\b|\b([A-Z2-7]{4} ){3,}[A-Z2-7]{4}\b|-----BEGIN|hooks\.slack\.com\/services\/\S+|client_secret|AKIA[0-9A-Z*]{4,})/
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (secret.test(n.textContent ?? '')) n.parentElement?.classList.add('docs-mask')
    }
    for (const el of Array.from(document.querySelectorAll('input, textarea')) as HTMLInputElement[]) {
      if (secret.test(el.value ?? '')) el.classList.add('docs-mask')
    }
    // QR codes (authenticator enrollment).
    for (const el of Array.from(document.querySelectorAll('canvas, svg, img'))) {
      const label = `${el.getAttribute('aria-label') ?? ''} ${el.getAttribute('alt') ?? ''} ${el.getAttribute('data-testid') ?? ''} ${(el as Element).closest('[class*="qr" i], [data-qr]') ? 'qr' : ''}`
      const box = (el as HTMLElement).getBoundingClientRect()
      const square = Math.abs(box.width - box.height) < 4 && box.width >= 120
      if (/qr/i.test(label) || (el.tagName !== 'IMG' && square && el.querySelectorAll?.('rect, path').length > 20)) el.classList.add('docs-mask')
    }
  })
}

async function settle(page: Page, extra = 1200) {
  await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {})
  // Skeletons and spinners gone.
  await page
    .waitForFunction(() => !document.querySelector('main [class*="skeleton" i], main [data-slot="skeleton"], main [aria-busy="true"], main .animate-spin, main .animate-pulse, [role="dialog"] [data-slot="skeleton"]'), null, { timeout: 15000 })
    .catch(() => {})
  await page.waitForTimeout(extra)
}

// A dashboard card is as tall as its grid cell: end 16 px under its content.
// The element must be inside the viewport, or what is below it is not painted.
async function trimBelow(buf: Buffer, loc: ReturnType<Page['locator']>): Promise<Buffer> {
  const { bottom, width } = await loc.evaluate((root) => {
    const box = root.getBoundingClientRect()
    let bottom = 0
    for (const el of Array.from(root.querySelectorAll('*'))) {
      const shown = el.matches('svg, img, canvas, button') || Array.from(el.childNodes).some((c) => c.nodeType === 3 && c.textContent!.trim())
      const r = el.getBoundingClientRect()
      if (shown && r.width > 1 && r.height > 1) bottom = Math.max(bottom, r.bottom - box.top)
    }
    return { bottom, width: box.width }
  })
  const meta = await sharp(buf).metadata()
  const height = Math.min(meta.height!, Math.round((bottom + 16) * (meta.width! / width)))
  return sharp(buf).extract({ left: 0, top: 0, width: meta.width!, height }).png().toBuffer()
}

// Writes a PNG without dithering, which leaves pale patches on flat areas.
// The website makes its own webp files and keeps every pixel (lossless). A
// documentation image over 300 KB gets a 256-colour palette instead, under the
// same file name.
async function save(buf: Buffer, section: string, name: string): Promise<string> {
  mkdirSync(join(OUT, section), { recursive: true })
  const png = join(OUT, section, `${name}.png`)
  if (existsSync(png)) unlinkSync(png)
  let img = sharp(buf)
  const website = section.startsWith('website')
  const meta = await img.metadata()
  if (!website && meta.width && meta.width > DOCS_WIDTH) img = img.resize({ width: DOCS_WIDTH })
  await img.clone().png({ compressionLevel: 9, adaptiveFiltering: true }).toFile(png)
  if (!website && statSync(png).size > MAX_BYTES)
    await img.clone().png({ palette: true, colours: 256, dither: 0, quality: 100, effort: 10, compressionLevel: 9 }).toFile(png)
  return png
}

interface Shot {
  section: string
  name: string
  // Route (a function: null when the record is missing), and what to do on
  // the page before the capture.
  route?: string | (() => string | undefined)
  open?: (page: Page) => Promise<unknown>
  // Element to crop to (a dialog).
  crop?: string | ((page: Page) => ReturnType<Page['locator']>)
  // Fixed region of the viewport.
  clip?: { x: number; y: number; width: number; height: number }
  // Space kept around a cropped element, in pixels.
  pad?: number
  // Cut the cropped element off below its last line (a dashboard card is as
  // tall as its grid cell).
  trim?: boolean
  until?: Phone['until']
  // Cut the picture around these parts of the page (their common box).
  around?: Around
  // End the picture shortly under the content, where no row is cut.
  fit?: boolean
  // The file of the English website picture ends in -en.
  // The picture is about the assistant: keep its button.
  assistant?: boolean
  // A signed-out page (sign-in, set password, device code): the logo, the
  // card and the language link, centered at 1440 px.
  authCard?: boolean
  // Keep the pointer where open() left it (a submenu that hover opened).
  keepPointer?: boolean
  // Show the page as on an installation that can send email (the scratch
  // stack cannot: the seed reads the set-password links from the API).
  withEmail?: boolean
  // A documentation picture shows the content of the page, without the menu and
  // the top bar, down to its last line and at most `max` pixels. page: true
  // keeps the whole window.
  page?: boolean
  max?: number
  // Start a documentation picture at this part of the page, not at its title.
  start?: (page: Page) => ReturnType<Page['locator']>
  // Only the column of the page that holds `start`.
  column?: boolean
  dark?: boolean
  as?: 'alex' | 'admin' | 'adminro' | 'anon'
  height?: number
  width?: number
  // The phone version of a website image (390 px wide).
  phone?: Phone
}

interface Phone {
  route?: Shot['route']
  open?: Shot['open']
  // Element to crop to. Without it the picture starts at 'from' (the page
  // title) and is at most 'max' px high, cut where no line of text is split.
  crop?: Shot['crop']
  pad?: number
  from?: (page: Page) => ReturnType<Page['locator']>
  around?: Around
  max?: number
  // From 'from' down to the bottom of the screen (a bar is pinned there).
  toBottom?: boolean
  // End at the lowest row or card edge within 'max' that cuts through nothing.
  atRow?: boolean
  // Cut a cropped card just above this part of it.
  until?: (page: Page) => ReturnType<Page['locator']>
  // Space above 'from'.
  lead?: number
  // A taller phone screen, when the part to show does not fit in one.
  height?: number
}

async function fitClip(page: Page) {
  const vp = page.viewportSize()!
  const height = await page.evaluate((vh) => {
    const spans: [number, number][] = []
    let content = 0
    for (const el of Array.from(document.body.querySelectorAll('*'))) {
      const atom = el.matches('tr, li, button, a, input, svg, img') || Array.from(el.childNodes).some((c) => c.nodeType === 3 && c.textContent!.trim())
      const r = el.getBoundingClientRect()
      if (!atom || r.height <= 1 || r.width <= 1 || r.height >= 200) continue
      spans.push([r.top, r.bottom])
      if (el.closest('main')) content = Math.max(content, r.bottom)
    }
    let cut = Math.max(520, content + 28)
    for (let moved = true; moved; ) {
      moved = false
      for (const [a, b] of spans)
        if (a - 3 < cut && b + 6 > cut) {
          cut = Math.ceil(b + 7)
          moved = true
        }
    }
    return Math.min(vh, cut)
  }, vp.height)
  return { x: 0, y: 0, width: vp.width, height }
}

// The content of the page beside the menu: from its first line down to its last
// one, or to the last place within `max` that cuts through no line or control.
async function contentClip(page: Page, max = 860, from?: number) {
  return page.evaluate(({ max, from }) => {
    const main = document.querySelector('main')!
    const m = main.getBoundingClientRect()
    const box = { top: Infinity, bottom: 0, left: Infinity, right: 0 }
    const spans: [number, number][] = []
    for (const el of Array.from(main.querySelectorAll('*'))) {
      const atom = el.matches('tr, li, button, a, input, svg, img, canvas, [data-slot="card"], table') || Array.from(el.childNodes).some((c) => c.nodeType === 3 && c.textContent!.trim())
      const r = el.getBoundingClientRect()
      if (!atom || r.height <= 1 || r.width <= 1 || getComputedStyle(el).visibility === 'hidden') continue
      box.top = Math.min(box.top, r.top); box.bottom = Math.max(box.bottom, r.bottom)
      box.left = Math.min(box.left, r.left); box.right = Math.max(box.right, r.right)
      if (r.height < 120) spans.push([r.top, r.bottom])
    }
    const pad = 20
    const x = Math.max(m.left, box.left - pad)
    const y = from ?? Math.max(0, m.top, box.top - pad)
    let end = Math.min(box.bottom + pad, innerHeight)
    if (end - y > max) {
      end = y + max
      for (let moved = true; moved; ) {
        moved = false
        for (const [a, b] of spans) if (a < end - 1 && b > end + 1) { end = Math.floor(a); moved = true }
      }
    }
    return { x, y, width: Math.min(innerWidth, box.right + pad) - x, height: end - y }
  }, { max, from })
}

// Scrolls a part of the page to the top and returns where the picture starts.
async function startAt(page: Page, loc: ReturnType<Page['locator']>) {
  // Parts below the fold load when they come into view, and the page grows.
  await loc.evaluate((el) => el.scrollIntoView({ block: 'start' }))
  await page.waitForTimeout(1500)
  await loc.evaluate((el) => {
    el.scrollIntoView({ block: 'start' })
    if (el.getBoundingClientRect().top > 90) return // the end of the page is already in view
    for (let p = el.parentElement; p; p = p.parentElement) if (p.scrollHeight > p.clientHeight && p.scrollTop > 0) { p.scrollTop = Math.max(0, p.scrollTop - 90); return }
    window.scrollBy(0, -90)
  })
  await page.waitForTimeout(400)
  return Math.max(0, Math.round((await loc.boundingBox())!.y - 11))
}

type Around = (page: Page) => ReturnType<Page['locator']>[]

async function aroundClip(page: Page, around: Around, pad = 12) {
  const boxes = []
  for (const loc of around(page)) {
    await loc.waitFor({ timeout: 15000 })
    boxes.push((await loc.boundingBox())!)
  }
  const vp = page.viewportSize()!
  const x = Math.max(0, Math.min(...boxes.map((b) => b.x)) - pad)
  const y = Math.max(0, Math.min(...boxes.map((b) => b.y)) - pad)
  const right = Math.min(vp.width, Math.max(...boxes.map((b) => b.x + b.width)) + pad)
  const bottom = Math.min(vp.height, Math.max(...boxes.map((b) => b.y + b.height)) + pad)
  return { x, y, width: right - x, height: bottom - y }
}

// The part of a phone page to show: from the title down to the last place that
// cuts through no text, icon, table row or control.
async function phoneClip(page: Page, phone: Phone) {
  const from = phone.from ? phone.from(page) : page.locator('main h1, main h2').first()
  await from.waitFor({ timeout: 15000 })
  if (phone.toBottom) {
    const vp = page.viewportSize()!
    const y = Math.max(0, Math.round((await from.boundingBox())!.y - 16))
    return { x: 0, y, width: vp.width, height: vp.height - y }
  }
  await from.evaluate((el) => {
    el.scrollIntoView({ block: 'start' })
    window.scrollBy(0, -80)
    for (let p = el.parentElement; p; p = p.parentElement) if (p.scrollHeight > p.clientHeight && p.scrollTop > 0) p.scrollTop = Math.max(0, p.scrollTop - 80)
  })
  await page.waitForTimeout(400)
  const box = (await from.boundingBox())!
  const top = Math.max(0, Math.round(box.y - (phone.lead ?? 16)))
  const vh = page.viewportSize()!.height
  if (phone.atRow) {
    const height = await page.evaluate(({ top, max }) => {
      const all = Array.from(document.querySelectorAll('main *'))
      const content: DOMRect[] = []
      for (const el of all)
        if (el.matches('svg, img, canvas') || Array.from(el.childNodes).some((c) => c.nodeType === 3 && c.textContent!.trim())) content.push(el.getBoundingClientRect())
      let best = 0
      for (const el of all) {
        const r = el.getBoundingClientRect()
        if (r.width < 150 || r.height < 24 || r.bottom > top + max - 4 || r.bottom <= best) continue
        if (!content.some((c) => c.height > 0 && c.top < r.bottom - 1 && c.bottom > r.bottom + 1)) best = r.bottom
      }
      return Math.round(best - top + 4)
    }, { top, max: Math.min(phone.max ?? 700, vh - top) })
    return { x: 0, y: top, width: page.viewportSize()!.width, height }
  }
  const height = await from.evaluate((start, { top, max }) => {
    const spans: [number, number][] = []
    // Beside a sheet only the sheet counts, not the page behind it.
    for (const el of Array.from((start.closest('[role="dialog"]') ?? document.body).querySelectorAll('*'))) {
      const atom = el.matches('tr, li, button, a, input, svg, img, canvas, label, [role="tab"], [data-slot="badge"]') || Array.from(el.childNodes).some((c) => c.nodeType === 3 && c.textContent!.trim())
      if (!atom) continue
      const r = el.getBoundingClientRect()
      if (r.height > 0 && r.width > 0 && r.height < 200) spans.push([r.top, r.bottom])
    }
    let cut = Math.min(top + max, Math.max(...spans.filter(([a]) => a >= top).map(([, b]) => b)) + 20)
    for (let moved = true; moved; ) {
      moved = false
      for (const [a, b] of spans)
        if (a - 4 < cut && b + 8 > cut) {
          cut = Math.floor(a - 6)
          moved = true
        }
    }
    return cut - top
  }, { top, max: Math.min(phone.max ?? 700, vh - top) })
  const sheet = await from.evaluate((el) => {
    const r = el.closest('[role="dialog"]')?.getBoundingClientRect()
    return r && { x: r.x + 1, width: r.width - 1 }
  })
  return { x: sheet?.x ?? 0, y: top, width: sheet?.width ?? page.viewportSize()!.width, height }
}

const isConsole = (shot: Shot) => shot.as === 'admin' || shot.as === 'adminro' || shot.section === 'console' || shot.name.startsWith('console-')

// No sensor runs on the scratch stack, so the sensors drift offline within
// minutes: demo-seed/sql/90-refresh.sql puts them back before every shot
// (with DEMO_PSQL, the psql command line of the scratch database).
const refreshSql = readFileSync(join(HERE, 'sql', '90-refresh.sql'))
function refresh() {
  if (!process.env.DEMO_PSQL) return
  spawnSync('sh', ['-c', `${process.env.DEMO_PSQL} -q -v ON_ERROR_STOP=1`], { input: refreshSql, stdio: ['pipe', 'ignore', 'inherit'] })
}

// The console pictures show an installation with a mail server and an alert
// webhook; neither exists here, so they are turned on for those pictures only.
const mailSql = readFileSync(join(HERE, 'sql', '95-console-mail.sql'), 'utf8')
function consoleMail(on: boolean) {
  if (!process.env.DEMO_PSQL) return
  const input = on ? mailSql : "UPDATE platform_settings SET value = value || '{\"enabled\": false}', version = version + 1 WHERE key IN ('email.smtp', 'alerts.webhook') AND value->>'enabled' = 'true';"
  spawnSync('sh', ['-c', `${process.env.DEMO_PSQL} -q -v ON_ERROR_STOP=1`], { input, stdio: ['pipe', 'ignore', 'inherit'] })
}

async function shoot(ctx: BrowserContext, shot: Shot) {
  refresh()
  if (shot.section === 'console') consoleMail(true)
  const page = await ctx.newPage()
  if (PHONE) {
    const p = shot.phone ?? {}
    if (p.height) await page.setViewportSize({ width: 390, height: p.height })
    shot = { ...shot, route: p.route ?? shot.route, open: p.open ?? shot.open, crop: p.crop, pad: p.pad, trim: p.crop === flowCard, around: p.around, until: p.until, fit: false, clip: undefined, height: undefined, width: undefined }
  } else if (shot.section.startsWith('website')) {
    await page.setViewportSize({ width: shot.width ?? 1280, height: shot.height ?? 1200 })
  } else if (shot.height || shot.width || !(shot.page || shot.clip || shot.authCard))
    // Taller than what is shown: a list then fills the picture.
    await page.setViewportSize({ width: shot.width ?? 1280, height: shot.height ?? 1200 })
  if (shot.withEmail)
    await page.route('**/auth/providers*', async (route) => {
      const res = await route.fetch()
      await route.fulfill({ response: res, json: { ...(await res.json()), email_delivery: true } })
    })
  try {
    const route = typeof shot.route === 'function' ? shot.route() : shot.route
    if (typeof shot.route === 'function' && !route) throw new Error('no record to open')
    if (route) {
      await page.goto((isConsole(shot) ? CONSOLE : WEB) + route)
      await settle(page)
    }
    if (shot.open) {
      await shot.open(page)
      await settle(page, 800)
    }
    // No focus ring or hover state in the picture (unless the hover is the point, as an open submenu).
    if (!shot.keepPointer) {
      await page.mouse.move(0, (page.viewportSize()?.height ?? 900) - 1)
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur?.()).catch(() => {})
    }
    await prepare(page, isConsole(shot) || shot.name === 'pair-dialog')
    await page.waitForTimeout(300)
    // Once more: a page that refreshed meanwhile has drawn its text again.
    await prepare(page, isConsole(shot) || shot.name === 'pair-dialog')
    // The assistant's floating button lies over the content: not in a cut-out
    // of one part of a page, nor on a phone.
    // It stays where a picture is about it.
    if (!shot.assistant)
      await page.addStyleTag({ content: 'button[aria-keyshortcuts="Meta+J Control+J"] { display: none !important; }' })
    let buf: Buffer
    if (shot.authCard) {
      const form = await page.locator('main form').first().boundingBox()
      if (!form) throw new Error('no form on the page')
      buf = await page.screenshot({ clip: { x: 360, y: 16, width: 560, height: Math.round(form.y + form.height + 70 - 16) }, animations: 'disabled' })
    } else if (shot.crop) {
      const loc = typeof shot.crop === 'string' ? page.locator(shot.crop).first() : shot.crop(page)
      // An element inside the viewport (a dialog) is clipped from the page as
      // it is laid out now; an element screenshot would scroll it first.
      const found = await loc.boundingBox()
      const vp = page.viewportSize()
      const pad = shot.pad ?? 0
      const box = found && vp && {
        x: Math.max(0, found.x - pad), y: Math.max(0, found.y - pad),
        width: Math.min(vp.width - Math.max(0, found.x - pad), found.width + 2 * pad), height: found.height + 2 * pad,
      }
      buf =
        box && vp && box.y >= 0 && box.y + box.height <= vp.height
          ? await page.screenshot({ clip: box, animations: 'disabled' })
          : await loc.screenshot({ animations: 'disabled' })
      if (shot.trim) buf = await trimBelow(buf, loc)
      if (shot.until) {
        const [outer, part] = [await loc.boundingBox(), await shot.until(page).boundingBox()]
        const meta = await sharp(buf).metadata()
        const pad = shot.pad ?? 0
        const height = Math.round((part!.y - outer!.y + pad - 2) * (meta.width! / (outer!.width + 2 * pad)))
        buf = await sharp(buf).extract({ left: 0, top: 0, width: meta.width!, height }).png().toBuffer()
      }
    } else {
      const clip = shot.around ? await aroundClip(page, shot.around, shot.pad) : PHONE ? await phoneClip(page, shot.phone ?? {}) : shot.fit ? await fitClip(page) : shot.clip ?? (shot.page || shot.width === 390 ? undefined : await contentClip(page, shot.max ?? (shot.section.startsWith('website') ? 660 : undefined), shot.start && (await startAt(page, shot.start(page)))))
      if (shot.column && clip) {
        const b = (await shot.start!(page).locator('xpath=..').boundingBox())!
        Object.assign(clip, { x: b.x - 20, width: b.width + 40 })
      }
      buf = await page.screenshot({ clip, animations: 'disabled' })
    }
    const file = await save(buf, shot.section, shot.name + SUFFIX)
    if (TEXT_DIR) {
      mkdirSync(TEXT_DIR, { recursive: true })
      const text = await page.evaluate(() => document.body.innerText + '\n' + Array.from(document.querySelectorAll('input, textarea')).map((e) => (e as HTMLInputElement).value).join('\n'))
      writeFileSync(join(TEXT_DIR, `${shot.section.replace(/\//g, '_')}__${shot.name}${SUFFIX}.txt`), text)
    }
    log('ok  ', file.replace(ROOT + '/', ''), `${Math.round(statSync(file).size / 1024)} KB`)
  } catch (e) {
    log('FAIL', `${shot.section}/${shot.name}`, (e as Error).message.split('\n')[0])
    if (process.env.DEBUG_DIR) await page.screenshot({ path: join(process.env.DEBUG_DIR, `fail-${shot.section.replace(/\//g, '_')}-${shot.name}.png`) }).catch(() => {})
  } finally {
    await page.close()
  }
}

// ---------------------------------------------------------------------------
// Sign-in
// ---------------------------------------------------------------------------

async function typeCode(page: Page, email: string) {
  const otp = page.locator('input[autocomplete="one-time-code"], input[inputmode="numeric"]').first()
  await otp.waitFor({ timeout: 20000 })
  await otp.click()
  await page.keyboard.type(await freshCode(st, email), { delay: 40 })
  await page.keyboard.press('Enter').catch(() => {})
}

async function uiSignIn(page: Page, email: string) {
  await page.goto(WEB + '/login')
  await settle(page, 500)
  await page.locator('main input[name="email"]').fill(email)
  await page.locator('main input[name="password"]').fill(DEMO_PASSWORD)
  await page.locator('main button[type="submit"]').first().click()
  await typeCode(page, email)
  await page.waitForURL((u) => !/\/(login|mfa|two-factor)/.test(u.pathname), { timeout: 30000 })
  if (/select-tenant/.test(page.url())) await page.getByText('Example Corp').first().click()
  await settle(page, 500)
}

async function consoleSignIn(page: Page, elevate: boolean) {
  await page.goto(CONSOLE + '/login')
  await settle(page, 800)
  await page.getByLabel('Email').fill('admin@example.com')
  await page.getByLabel('Password', { exact: true }).fill(DEMO_PASSWORD)
  await page.getByRole('button', { name: 'Continue' }).click()
  await typeCode(page, 'admin@example.com')
  await page.waitForURL((u) => !/\/login/.test(u.pathname), { timeout: 30000 })
  await settle(page, 500)
  // A console session starts read-only; 'admin' elevates (the pictures show
  // the elevated banner), 'adminro' stays read-only.
  if (elevate) {
    await page.getByRole('button', { name: /^Elevate/ }).first().click()
    const d = page.getByRole('dialog')
    await d.locator('textarea').fill('Documentation screenshots of the platform console')
    const code = d.locator('input[autocomplete="one-time-code"], input[inputmode="numeric"]').first()
    await code.click()
    await page.keyboard.type(await freshCode(st, 'admin@example.com'), { delay: 40 })
    await d.getByRole('button', { name: /^Elevate$/ }).click({ timeout: 3000 }).catch(() => {})
    await d.waitFor({ state: 'detached', timeout: 15000 })
    await settle(page, 500)
  }
}

async function context(browser: Browser, who: 'alex' | 'admin' | 'adminro' | 'anon', dark = false, website = false): Promise<BrowserContext> {
  const options = {
    viewport: website ? { width: 1440, height: 900 } : { width: 1280, height: 900 },
    deviceScaleFactor: 2,
    colorScheme: dark ? ('dark' as const) : ('light' as const),
    locale: LANG === 'vi' ? 'vi-VN' : 'en-US',
    timezoneId: 'Europe/London',
  }
  const ctx = await browser.newContext({ ...options, locale: 'en-US', deviceScaleFactor: website ? 1 : 2 })
  await ctx.addInitScript((theme) => {
    try {
      localStorage.setItem('theme', theme)
    } catch {}
  }, dark ? 'dark' : 'light')
  if (who === 'anon') return ctx
  const page = await ctx.newPage()
  if (who === 'alex') await uiSignIn(page, 'alex@example.com')
  else await consoleSignIn(page, who === 'admin')
  await page.close()
  if (!website) return ctx
  // Sign-in is done in English at desktop size; the pictures are taken in a
  // context of the wanted language and size with that session. The console
  // keeps the chosen language in the "locale" cookie (one per host).
  const state = await ctx.storageState()
  await ctx.close()
  const shots = await browser.newContext({
    ...options,
    ...(PHONE ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : {}),
    storageState: state,
  })
  await shots.addCookies([{ name: 'locale', value: LANG, url: WEB }])
  await shots.addInitScript((theme) => localStorage.setItem('theme', theme), dark ? 'dark' : 'light')
  return shots
}

// ---------------------------------------------------------------------------
// Data the shots point at
// ---------------------------------------------------------------------------

const alex = await signIn(st, 'alex@example.com')
const get = <T = any>(path: string) => call<T>('GET', path, undefined, alex.accessToken)
// The bell shows what is unread: nothing, in a picture.
await call('POST', '/api/v1/notifications/read-all', {}, alex.accessToken).catch((e) => log('skip read-all', (e as Error).message))
const rows = (r: any) => r?.data ?? r?.items ?? []
const every = async (path: string) => {
  const all: any[] = []
  for (let page = 1; page <= 30; page++) {
    const part = rows(await get(`${path}&page=${page}`))
    all.push(...part)
    if (part.length < 100) break
  }
  return all
}
const assets = await every('/api/v1/assets?per_page=100')
const findings = await every('/api/v1/findings?per_page=100')
const assetId = (name: string) => assets.find((a: any) => a.name === name)?.id
const findingId = (prefix: string) => findings.find((f: any) => (f.title ?? '').startsWith(prefix))?.id
const workflows = rows(await get('/api/v1/scan-workflows?per_page=100'))
const campaigns = rows(await get('/api/v1/remediation/campaigns?per_page=20').catch(() => ({ data: [] })))
const pentestCampaigns = rows(await get('/api/v1/pentest/campaigns?per_page=20').catch(() => ({ data: [] })))
const mappings = rows(await get('/api/v1/import-mappings?per_page=20').catch(() => ({ data: [] })))
const pentestId = pentestCampaigns.find((c: any) => c.name === 'Q4 external penetration test')?.id
const orgDashboards = rows(await get('/api/v1/organization/dashboards').catch(() => ({ data: [] })))
// The exposure flow is a widget of the Operations dashboard.
const operationsId = orgDashboards.find((d: any) => d.name === 'Operations')?.id
// "/" opens the dashboard the viewer last chose.
const openOperations = async (page: Page) => {
  if (!operationsId) throw new Error('no Operations dashboard')
  await page.evaluate((id) => localStorage.setItem('openctem:dashboard-choice', `organization:${id}`), operationsId)
  await page.reload()
  await settle(page)
  await refreshDashboard(page)
}
const labsId = st.ids.labs
const workflowId = workflows.find((w: any) => w.name === 'External attack surface')?.id
// The blocked pull request run of demo-seed/sql/45-docs-extra.sql.
const blockedRun = 'd0c5d0c5-0000-4000-8000-000000000001'
// The code finding with the data flow (src/routes/orders.ts, from the SARIF fixture).
const codeFindingId = rows(await get('/api/v1/findings?search=Tainted%20SQL%20string&per_page=20').catch(() => ({ data: [] }))).find((f: any) => f.file_path === 'src/routes/orders.ts')?.id
const openDataFlowTab = async (page: Page) => {
  await page.getByRole('tab', { name: T('Data flow', 'Luồng dữ liệu') }).click()
}

// The finished AI check and the question of demo-seed/sql/60-ai.sql.
const checkId = 'a1c00000-0000-4000-8000-000000000001'
// A finding a retest closed.
const retestedId = findings.find((f: any) => (f.title ?? '') === 'Backup File - Exposed' && f.status === 'resolved')?.id
const openValidationTab = async (page: Page) => {
  await page.getByRole('tab', { name: T('Validation', 'Xác thực') }).first().click()
}
const openPath = async (page: Page) => {
  await (PHONE ? page.locator('main').getByText('app-01.example.com').first() : page.getByRole('row').filter({ hasText: 'app-01.example.com' }).first()).click()
  await dialog(page).waitFor()
}
const openQuestion = async (page: Page) => {
  await page.locator('button[aria-keyshortcuts="Meta+J Control+J"]').first().click()
  await page.getByRole('button', { name: T('Conversations', 'Cuộc trò chuyện') }).first().click()
  await page.getByText(T('What should we fix first this week?', 'Tuần này nên sửa gì trước?')).first().click()
  await page.waitForTimeout(1500)
  // From the question on.
  await page.locator('[data-slot="assistant-window"], [role="dialog"]').last().evaluate((w) => w.querySelectorAll('*').forEach((e) => (e.scrollTop = 0)))
  await page.waitForTimeout(300)
}
const openKinds = async (page: Page) => {
  await page.getByRole('button', { name: T('Kinds of work', 'Từng loại việc') }).first().click()
}

// Starts `openctemio-sensor pair` (it only pairs, then exits) and returns the
// code it prints. stopPairing() denies the request and removes the container.
const pairing: { name?: string; code?: string } = {}
async function startPairing(name: string): Promise<string> {
  const image = process.env.SENSOR_IMAGE ?? 'ghcr.io/openctemio/sensor:v0.46.0'
  const apiUrl = process.env.SENSOR_API_URL ?? 'http://127.0.0.1:18980'
  // The installation has more than one organization: the console makes the code, which names it.
  const expected: any = await call('POST', '/api/v1/sensor-pairings/expectations', { name }, alex.accessToken)
  const proc = spawn('docker', ['run', '--rm', '--name', `openctem-demo-pair-${name}`, '--network', 'host', '--hostname', name, image, 'pair', '-api-url', apiUrl, '-name', name, '-state-dir', '/tmp/state', expected.code])
  let out = ''
  proc.stdout.on('data', (d) => (out += d))
  proc.stderr.on('data', (d) => (out += d))
  for (let i = 0; i < 40; i++) {
    // The fingerprint line is printed once the sensor has attached to the code.
    if (/fingerprint/i.test(out)) {
      Object.assign(pairing, { name, code: expected.code })
      return expected.code
    }
    await new Promise((r) => setTimeout(r, 500))
  }
  log('sensor printed no pairing code:', out.slice(0, 300))
  return ''
}
async function stopPairing() {
  if (!pairing.code) return
  const view: any = await call('POST', '/api/v1/sensor-pairings/lookup', { code: pairing.code }, alex.accessToken).catch(() => null)
  if (view?.id) await call('POST', `/api/v1/sensor-pairings/${view.id}/reject`, { reason: 'documentation screenshot' }, alex.accessToken).catch(() => {})
  spawn('docker', ['rm', '-f', `openctem-demo-pair-${pairing.name}`])
  pairing.code = undefined
}

// A consent request of an application the organization registered: the page
// the authorization endpoint sends a member to.
async function consentUrl(): Promise<string> {
  await call('POST', '/api/v1/auth/step-up', { totp: await freshCode(st, 'alex@example.com') }, alex.accessToken).catch(() => {})
  const existing = rows(await get('/api/v1/mcp-access/clients').catch(() => ({ data: [] })))
  let client = existing.find((c: any) => c.name === 'Example Corp assistant')
  if (!client)
    client = await call('POST', '/api/v1/mcp-access/clients', { name: 'Example Corp assistant', redirect_uris: ['http://127.0.0.1:33418/callback'] }, alex.accessToken)
  const verifier = randomBytes(32).toString('base64url')
  const q = new URLSearchParams({
    client_id: client.client_id,
    redirect_uri: 'http://127.0.0.1:33418/callback',
    response_type: 'code',
    code_challenge_method: 'S256',
    code_challenge: createHash('sha256').update(verifier).digest('base64url'),
    scope: 'mcp:read mcp:write',
    resource: `${WEB}/api/v1/mcp`,
    state: randomBytes(8).toString('hex'),
  })
  // The authorization endpoint (on the API) records the request and sends the
  // browser to the consent page of the web console.
  const res = await fetch(`${API}/oauth/authorize?${q}`, { redirect: 'manual' })
  const loc = res.headers.get('location')
  if (!loc) throw new Error(`authorize answered ${res.status} without a redirect`)
  const u = new URL(loc, WEB)
  return u.pathname + u.search
}

const tab = (name: RegExp) => async (page: Page) => {
  await page.getByRole('tab', { name }).first().click()
  await page.waitForTimeout(800)
}
// The figures are a snapshot of up to an hour ago: compute them now.
const flowCard = (page: Page) => page.locator('[data-widget-index]').filter({ has: page.getByTestId('exposure-flow') }).first()
const postureCard = (page: Page) => page.locator('[data-slot="card"]').filter({ hasText: T('Posture', 'Mức an toàn') }).filter({ has: page.locator('a[href*="posture"]') }).last()
const maskingCard = (page: Page) => [page.locator('#ai-masking [data-slot="card-title"]').first(), page.getByTestId('ai-masking-secrets').locator('xpath=..')]
const stageHealth = (page: Page) => page.getByText(T('CTEM stage health', 'Tình trạng các giai đoạn CTEM'), { exact: true })
// In Vietnamese the phone card ends above the closed findings, where a label is cut.
const flowEnd = (page: Page) => (LANG === 'vi' ? page.getByText('Đã đóng trong 30 ngày', { exact: true }).last() : stageHealth(page))
const refreshDashboard = async (page: Page) => {
  await page.getByRole('button', { name: /^(refresh|làm mới)/i }).first().click()
  await page.waitForTimeout(5000)
}
const dialog = (page: Page) => page.getByRole('dialog').last()
// The dialog surface is slightly translucent: hide the page behind it.
const hideBehind = (page: Page) => page.addStyleTag({ content: 'main { visibility: hidden !important; }' })

// ---------------------------------------------------------------------------
// The shots
// ---------------------------------------------------------------------------

// The wizard shots create a trust for example-labs; it is removed before and
// after them, so no other picture shows it.
async function removeLabsTrust() {
  for (const c of rows(await get('/api/v1/ci/trust-configs')))
    if (JSON.stringify(c.rules ?? c).includes('example-labs')) {
      await call('POST', '/api/v1/auth/step-up', { totp: await freshCode(st, 'alex@example.com') }, alex.accessToken).catch(() => {})
      await call('DELETE', `/api/v1/ci/trust-configs/${c.id}`, undefined, alex.accessToken).catch((e) => log('skip delete trust', (e as Error).message))
    }
}

const ciWizard = (step: number): Shot => ({
  section: 'scanning/ci',
  name: ['', 'ci-wizard-1-provider', 'ci-wizard-2-organization', 'ci-wizard-3-snippet', 'ci-wizard-4-waiting'][step],
  route: '/ci-cd',
  open: async (page) => {
    await removeLabsTrust()
    await page.getByRole('button', { name: /connect a ci provider/i }).first().click()
    const d = dialog(page)
    await d.waitFor()
    if (step > 1) {
      await d.getByRole('radio', { name: /github/i }).first().click().catch(() => d.getByText(/github actions/i).first().click())
      await d.getByRole('button', { name: /^(next|continue)$/i }).click().catch(() => {})
      // An organization without a trust yet (one from an earlier capture is removed first).
      await d.locator('#ci-setup-owners').fill('example-labs')
      await d.locator('#ci-setup-owners').press('Enter')
    }
    if (step > 2) await d.getByRole('button', { name: /^connect$/i }).click()
    if (step > 3) await d.getByRole('button', { name: /i added it/i }).click()
    await page.waitForTimeout(800)
    await hideBehind(page)
  },
  crop: dialog,
})

const shots: Shot[] = [
  // Sign-in and overview
  { section: 'install', name: 'sign-in', as: 'anon', route: '/login', authCard: true, withEmail: true },
  { section: 'overview', name: 'dashboard', page: true, width: 1440, height: 1240, route: '/', open: refreshDashboard },
  { section: 'overview', name: 'dashboard-dark', page: true, width: 1440, height: 1240, route: '/', dark: true, open: refreshDashboard },

  // Scoping
  { section: 'scanning', name: 'scope-entries', width: 1400, route: '/scope' },
  { section: 'scanning', name: 'scope-approvals', width: 1400, route: '/scope?tab=approvals' },
  {
    // Scope policy, at its Proved domains section.
    section: 'scanning', name: 'scope-domain-proof', route: '/scope/domain-proof', height: 2000,
    start: (page) => page.getByRole('heading', { name: 'Proved domains' }).first(),
  },
  {
    section: 'user-guide', name: 'scoping-overview', route: '/scoping',
    open: (page) => page.getByRole('button', { name: /^checklist/i }).first().click(),
  },
  { section: 'scanning', name: 'easm-overview', width: 1360, route: '/attack-surface' },
  { section: 'scanning', name: 'easm-certificates', width: 1360, route: '/attack-surface/certificates' },
  { section: 'scanning', name: 'page-changes', width: 1360, route: '/attack-surface/pages' },

  // Discovery
  { section: 'user-guide', name: 'assets-inventory', route: '/assets' },
  { section: 'user-guide', name: 'asset-detail', max: 550, route: () => assetId('api.example.com') && `/assets/${assetId('api.example.com')}` },
  {
    section: 'user-guide', name: 'asset-drawer', route: '/assets', height: 900, crop: dialog,
    open: async (page) => {
      await page.getByRole('row').filter({ hasText: 'www.example.com' }).first().click()
      await dialog(page).waitFor()
    },
  },
  { section: 'user-guide', name: 'asset-groups', route: '/assets/groups' },
  { section: 'user-guide', name: 'components', route: '/components' },

  // Findings
  { section: 'user-guide', name: 'findings-list', width: 1500, route: '/findings' },
  { section: 'user-guide', name: 'finding-detail-kev', route: () => findingId('Fortinet FortiOS') && `/findings/${findingId('Fortinet FortiOS')}` },
  {
    section: 'user-guide', name: 'finding-evidence',
    route: () => findingId('Git Configuration - Detect') && `/findings/${findingId('Git Configuration - Detect')}`,
    open: tab(/^evidence/i),
  },
  {
    // The section of the finding drawer (the list's side sheet).
    section: 'user-guide', name: 'finding-identity', route: '/findings',
    open: async (page) => {
      await page.getByRole('row').filter({ hasText: 'Apache Log4j2' }).first().click()
      const sec = dialog(page).getByRole('region', { name: 'Why this is one finding' })
      await sec.waitFor({ timeout: 20000 })
      await sec.scrollIntoViewIfNeeded()
      await page.waitForTimeout(800)
    },
    crop: (page) => dialog(page).getByRole('region', { name: 'Why this is one finding' }),
    pad: 16,
  },
  { section: 'user-guide', name: 'exposures', route: '/exposures' },
  { section: 'user-guide', name: 'ready-to-close', route: '/findings/ready-to-close' },
  { section: 'user-guide', name: 'finding-approvals', route: '/findings/approvals' },

  // Prioritization
  { section: 'user-guide', name: 'priority-rules', route: '/priority-rules' },
  { section: 'user-guide', name: 'threat-intel', route: '/threat-intel' },
  { section: 'user-guide', name: 'assets-needs-attention', route: '/assets/attention' },
  { section: 'user-guide', name: 'owner-not-confirmed', route: '/assets/attention/owner-not-confirmed' },
  { section: 'user-guide', name: 'emerging-threats', route: '/emerging-threats?state=all' },
  { section: 'user-guide', name: 'import-mappings', route: '/settings/integrations/import-mappings' },
  { section: 'user-guide', name: 'import-mapping-editor', route: () => mappings[0] && `/settings/integrations/import-mappings/${mappings[0].id}` },

  // Validation and mobilization
  { section: 'user-guide', name: 'validation', route: '/validation' },
  { section: 'user-guide', name: 'retest-queue', route: '/validation/retests' },
  { section: 'user-guide', name: 'campaigns', route: '/campaigns' },
  { section: 'user-guide', name: 'pentest-campaign', route: () => pentestId && `/pentest/campaigns/${pentestId}` },
  { section: 'user-guide', name: 'remediation', route: '/remediation' },
  { section: 'user-guide', name: 'remediation-campaign', route: () => {
      const c = campaigns.find((x: any) => x.name === 'Patch critical vulnerabilities') ?? campaigns[0]
      return c && `/remediation/campaigns/${c.id}`
    } },
  { section: 'user-guide', name: 'my-work', route: '/my-work' },

  // Insights
  { section: 'user-guide', name: 'insights-executive', route: '/insights/executive' },
  { section: 'user-guide', name: 'program-health', route: '/insights/program-health' },
  { section: 'user-guide', name: 'dashboards', route: '/dashboards' },
  {
    // The ticket noise widgets at the end of the Operations dashboard, opened from the dashboard's name.
    section: 'user-guide', name: 'ticket-noise', route: '/',
    height: 2400, pad: 12,
    around: (page) => ['Tickets per team per week', 'Ticket outcomes'].map((t) => page.locator('[data-widget-index]').filter({ hasText: t }).last()),
    open: async (page) => {
      await page.getByRole('button', { name: /^switch dashboard/i }).first().click()
      await page.getByRole('menuitem', { name: /Operations/ }).or(page.getByRole('option', { name: /Operations/ })).first().click()
      await settle(page)
    },
  },
  { section: 'user-guide', name: 'phone-findings', route: '/findings', width: 390, height: 844 },
  { section: 'user-guide', name: 'reports', route: '/reports' },

  // Scanning
  { section: 'scanning', name: 'scans-list', width: 1480, route: '/scans' },
  { section: 'scanning', name: 'scan-runs', route: '/scans/runs' },
  {
    // The hours around the last finished run, so the answer is "yes".
    section: 'scanning', name: 'was-this-us',
    route: () => {
      const day = 86400e3
      return `/scans/lookup?host=app.example.com&from=${new Date(Date.now() - 9 * day).toISOString()}&to=${new Date().toISOString()}`
    },
  },
  {
    section: 'scanning', name: 'scan-run', route: '/scans/runs', height: 960, crop: dialog,
    open: async (page) => {
      await page.getByRole('row').filter({ hasText: /running/i }).first().click()
      await dialog(page).waitFor()
    },
  },
  {
    section: 'scanning', name: 'scan-run-completed', route: '/scans/runs', height: 960, crop: dialog,
    open: async (page) => {
      await page.getByRole('row').filter({ hasText: /completed/i }).filter({ hasText: /Weekly external surface/i }).first().click()
        .catch(() => page.getByRole('row').filter({ hasText: /completed/i }).first().click())
      await dialog(page).waitFor()
    },
  },
  { section: 'scanning', name: 'workflows', route: '/scans/workflows' },
  {
    section: 'scanning', name: 'workflow-builder', width: 1900, height: 900, max: 900, route: () => workflowId && `/scans/workflows/${workflowId}`,
    open: async (page) => {
      // The whole chain, as the initial fit-to-view shows it.
      await page.waitForTimeout(2000)
      await page.locator('.react-flow__controls-fitview').first().click().catch(() => {})
    },
  },
  {
    section: 'scanning', name: 'new-scan', route: '/scans', height: 1000, crop: dialog,
    open: async (page) => {
      await page.getByRole('button', { name: /^new scan$/i }).first().click()
      await dialog(page).waitFor()
    },
  },

  // Before the CI wizards, which fill the log with their own entries.
  { section: 'security', name: 'audit-log', route: '/settings/audit-log' },

  // CI/CD
  { section: 'scanning/ci', name: 'ci-pipelines', route: '/ci-cd' },
  { section: 'scanning/ci', name: 'ci-trust', route: '/ci-cd?tab=connections', start: (page) => page.getByText('Tokens refused before verification', { exact: true }).first() },
  { section: 'scanning/ci', name: 'ci-refusals', route: '/ci-cd?tab=connections&refused=1', height: 900, crop: dialog, trim: true },
  { section: 'scanning/ci', name: 'ci-run-blocked', route: `/ci-cd?view=runs&run=${blockedRun}`, height: 900, crop: dialog, trim: true },
  { section: 'scanning/ci', name: 'ci-coverage', route: '/ci-cd?view=coverage' },
  { section: 'scanning/ci', name: 'ci-gate-policy', route: '/ci-cd?tab=gate' },
  {
    section: 'scanning/ci', name: 'ci-gate-policy-edit', route: '/ci-cd?tab=gate',
    open: async (page) => {
      await page.getByRole('button', { name: /^edit$/i }).first().click()
      await dialog(page).waitFor()
      await hideBehind(page)
    },
    crop: dialog,
  },
  { section: 'scanning/ci', name: 'ci-pr-feedback', route: '/ci-cd?tab=feedback' },
  {
    section: 'scanning/ci', name: 'ci-gitlab-connect', route: '/ci-cd?tab=feedback',
    open: async (page) => {
      await page.getByRole('button', { name: /connect gitlab group/i }).first().click()
      await dialog(page).waitFor()
      const d = dialog(page)
      await d.getByLabel(/gitlab host/i).fill('gitlab.example.com').catch(() => {})
      await d.getByLabel(/group path/i).fill('example-corp/security').catch(() => {})
      await hideBehind(page)
    },
    crop: dialog,
  },
  {
    section: 'scanning/ci', name: 'ci-break-glass-list', route: '/ci-cd?view=runs&section=break-glass', height: 1600,
    // The section sits under the runs list.
    open: (page) => page.getByRole('button', { name: /show overrides/i }).first().click({ timeout: 5000 }).catch(() => {}),
    start: (page) => page.locator('#ci-setup-break-glass').first(),
  },
  {
    section: 'scanning/ci', name: 'ci-break-glass-dialog', route: `/ci-cd?view=runs&run=${blockedRun}`,
    open: async (page) => {
      await page.getByRole('button', { name: /break-glass this commit/i }).first().click()
      const d = dialog(page)
      await d.waitFor()
      await d.getByLabel(/reason/i).fill('Release blocker reviewed by AppSec, ticket SEC-101').catch(() => {})
      await hideBehind(page)
    },
    crop: dialog,
  },
  ciWizard(1), ciWizard(2), ciWizard(3), ciWizard(4),

  // Settings
  { section: 'user-guide', name: 'settings-security-overview', route: '/settings/security' },
  { section: 'identity', name: 'settings-domains', max: 610, route: '/settings/domains', start: (page) => page.getByText('Verified domains', { exact: true }).first() },
  { section: 'identity', name: 'authentication', route: '/settings/authentication' },
  {
    // Sign-in, Joining tab: the SSO changes section at the end of the page.
    section: 'identity', name: 'sso-approvals', route: '/settings/sso-approvals', height: 2000,
    start: (page) => page.getByRole('heading', { name: 'SSO changes' }).first(),
  },
  { section: 'scanning', name: 'tools', route: '/settings/scanning/tools' },
  { section: 'sensors', name: 'sensor-products', route: '/settings/scanning/sensor-products' },

  // Sensors
  { section: 'sensors', name: 'sensors-list', max: 640, route: '/sensors' },
  { section: 'sensors', name: 'held-results', route: '/sensors?tab=held' },
  { section: 'sensors', name: 'scan-zones', route: '/sensors?tab=zones' },
  {
    // The approval page a person reaches from the sensor's printed link
    // (/activate?code=...): a live pairing request from the real sensor image
    // (its `pair` command only), so the page shows the fingerprints to pick from.
    section: 'sensors', name: 'pair-dialog', route: '/sensors',
    open: async (page) => {
      const code = await startPairing('dc-b-scanner-02')
      if (!code) throw new Error('no pairing code')
      await page.goto(`${WEB}/activate?code=${encodeURIComponent(code)}`)
      await page.getByText(/fingerprint/i).first().waitFor({ timeout: 15000 })
      await page.waitForTimeout(1500)
    },
  },

  // Identity, access and integrations
  { section: 'identity', name: 'members', route: '/settings/members' },
  { section: 'identity', name: 'roles', route: '/settings/roles' },
  { section: 'api', name: 'api-keys', route: '/settings/api-keys' },
  { section: 'api', name: 'mcp-connect', route: '/settings/mcp' },
  { section: 'api', name: 'mcp-policy', route: '/settings/mcp?tab=policy', start: (page) => page.getByText('Change', { exact: true }).first() },
  { section: 'api', name: 'mcp-applications', route: '/settings/mcp?tab=applications' },
  {
    section: 'api', name: 'mcp-remote', route: '/settings/mcp', height: 2800, max: 1080, column: true,
    open: (page) => page.getByRole('button', { name: /another machine/i }).first().click(),
    start: (page) => page.getByRole('button', { name: /another machine/i }).first(),
  },
  { section: 'api', name: 'mcp-device-code', route: '/oauth/device', authCard: true },
  {
    section: 'user-guide', name: 'mcp-consent', route: '/', crop: 'main', pad: 16, height: 1400,
    open: async (page) => {
      await page.goto(WEB + (await consentUrl()))
      await page.waitForURL(/\/oauth\/consent/, { timeout: 20000 })
    },
  },
  { section: 'user-guide', name: 'notification-channels', route: '/settings/integrations/notifications' },
  { section: 'user-guide', name: 'settings-general', route: '/settings/general' },

  // The website (openctemio/website, src/assets/shots). Each entry is also
  // taken in Vietnamese and at phone size (SHOT_LANG, SHOT_SIZE).
  { section: 'website', name: 'dashboard-dark', route: '/', dark: true, page: true, width: 1440, height: 1240, open: openOperations, phone: { height: 1000, max: 780, atRow: true } },
  { section: 'website', name: 'exposure-flow-light', width: 1440, trim: true, route: '/', open: openOperations, crop: flowCard, phone: { height: 1600, crop: flowCard, until: flowEnd } },
  { section: 'website', name: 'exposure-flow-dark', width: 1440, trim: true, route: '/', dark: true, open: openOperations, crop: flowCard, phone: { height: 1600, crop: flowCard, until: flowEnd } },
  { section: 'website', name: 'scope-entries', width: 1360, route: '/scope' },
  { section: 'website', name: 'assets-domains', width: LANG === 'vi' ? 1480 : 1360, route: '/assets?types=domain,subdomain' },
  // One path of several steps, with the findings on it.
  { section: 'website', name: 'exposure-chains', clip: { x: 257, y: 0, width: 1183, height: 820 }, width: 1440, height: 820, route: '/attack-paths', open: openPath, phone: { height: 1100, open: openPath, from: (p) => dialog(p).getByRole('heading').first(), max: 620 } },
  // One finding with its retests.
  { section: 'website', name: 'retest-queue', width: 1360, route: () => retestedId && `/findings/${retestedId}`, open: openValidationTab, phone: { from: (p) => p.getByRole('tablist').first(), max: 720 } },
  { section: 'website', name: 'remediation', width: 1360, route: '/remediation' },
  { section: 'website', name: 'attack-surface', width: LANG === 'vi' ? 1480 : 1360, route: '/attack-surface', phone: { crop: postureCard, height: 1200 } },
  { section: 'website', name: 'certificates', width: LANG === 'vi' ? 1480 : 1360, route: '/attack-surface/certificates' },
  { section: 'website', name: 'ready-to-close', width: 1360, route: '/findings/ready-to-close' },
  { section: 'website', name: 'ci-cd', width: 1360, route: '/ci-cd', phone: { from: (p) => p.getByText(T('CI pipelines', 'Pipeline CI'), { exact: true }).first() } },
  { section: 'website', name: 'components', width: 1360, route: '/components', phone: { from: (p) => p.getByText(T('All packages', 'Tất cả gói'), { exact: true }).first(), max: 780 } },
  { section: 'website', name: 'code-finding', route: () => codeFindingId && `/findings/${codeFindingId}`, open: openDataFlowTab, width: 1360, max: 960, phone: { from: (p) => p.getByText(T('Data flow path', 'Đường đi của dữ liệu')).first(), height: 1200, max: 545 } },

  // The website's use-case pictures: one part of a screen each.
  { section: 'website/use-cases', name: 'programme', width: 1360, max: LANG === 'vi' ? 526 : 660, route: '/insights/program-health', phone: { height: 1400, max: 900, atRow: true } },
  { section: 'website/use-cases', name: 'attack-surface', width: LANG === 'vi' ? 1480 : 1360, max: 900, route: '/attack-surface/posture' },
  {
    section: 'website/use-cases', name: 'ci-gate', route: `/ci-cd?view=runs&run=${blockedRun}`, width: 1440, height: 900,
    around: (p) => [dialog(p).getByRole('heading').first(), dialog(p).locator('dd').last()], pad: 24,
    phone: { from: (p) => dialog(p).getByRole('heading').first(), max: 700 },
  },
  {
    section: 'website/use-cases', name: 'pentest', route: () => pentestId && `/pentest/campaigns/${pentestId}`, width: 1440, height: 1000,
    around: (p) => [p.getByText('Pentest', { exact: true }).last(), p.locator('main h1').first(), p.locator('main [data-slot="card"]').filter({ hasText: 'CVSS' }).last(), p.locator('main [data-slot="card"]').filter({ hasText: T('Status flow', 'Luồng trạng thái') }).last()],
    phone: { from: (p) => p.locator('main h1').first(), lead: 6, max: 700 },
  },
  { section: 'website/use-cases', name: 'my-work', width: 1360, route: '/my-work', phone: { from: (p) => p.locator('main h1').first(), max: 640 } },
  { section: 'website/use-cases', name: 'organizations', as: 'adminro', width: 1360, max: LANG === 'vi' ? 506 : 660, route: '/organizations', phone: { from: (p) => p.locator('main h1').first(), max: 640 } },

  // The AI screens. The answers are stored results written into the scratch
  // database (demo-seed/sql/60-ai.sql); no AI provider is called.
  // In Vietnamese it ends above the reason of the priority, part of which is still English in the product.
  { section: 'website', name: 'ai-result', width: 1360, max: LANG === 'vi' ? 306 : 660, route: () => codeFindingId && `/findings/${codeFindingId}`, phone: { from: (p) => p.getByText(T("The AI's answer", 'AI trả lời'), { exact: true }).first(), max: LANG === 'vi' ? 230 : 720 } },
  { section: 'website', name: 'ai-work', width: 1360, route: `/ai-work/${checkId}/results` },
  { section: 'website', name: 'connect-agent', width: 1360, max: 900, route: '/settings/mcp' },
  { section: 'website', name: 'assistant', page: true, assistant: true, width: 1440, height: 900, route: '/findings', open: openQuestion, phone: { open: openQuestion, from: (p) => dialog(p).getByRole('heading').first(), height: 800, toBottom: true } },
  {
    section: 'website', name: 'ai-masking', route: '/settings/ai#ai-masking', height: 1600,
    around: maskingCard, pad: 8, width: 1130, phone: { height: 3600, around: maskingCard, pad: 6 },
  },
  { section: 'website', name: 'ai-use-cases', width: 1200, route: '/settings/ai/actions', open: openKinds, phone: { height: 1400, open: openKinds, max: 860 } },

  // Platform console (its own site). The session is elevated, as the banner in the pictures shows.
  { section: 'identity', name: 'admin-organization-sso', as: 'admin', route: `/organizations/${alex.tenantId}?tab=sso` },
  {
    // The four SAML steps on one page, on an organization without single sign-on yet.
    section: 'identity', name: 'saml-setup', as: 'admin', route: () => labsId && `/organizations/${labsId}?tab=sso`,
    height: 1440,
    open: async (page) => {
      await page.getByTestId('sso-method-picker').getByText('Microsoft Entra ID').first().click()
      await page.getByText(/^Set up Microsoft Entra ID/).first().waitFor({ timeout: 15000 })
    },
  },
  { section: 'console', name: 'overview', as: 'admin', page: true, route: '/' },
  { section: 'console', name: 'health', as: 'admin', route: '/health' },
  { section: 'console', name: 'organizations', as: 'admin', route: '/organizations' },
  { section: 'console', name: 'users', as: 'admin', route: '/users' },
  { section: 'console', name: 'signups', as: 'admin', route: '/requests/sign-ups' },
  { section: 'console', name: 'platform-scanning', as: 'admin', route: '/scanning/platform' },
  { section: 'console', name: 'platform-sensors', as: 'admin', route: '/sensors' },
  { section: 'console', name: 'content-catalog', as: 'admin', route: '/scanning/content-catalog' },
  { section: 'console', name: 'administrators', as: 'admin', route: '/security/administrators' },
  { section: 'console', name: 'activity', as: 'admin', route: '/security/activity' },
  { section: 'console', name: 'approvals-approver', as: 'admin', route: '/security/approvals' },
  { section: 'console', name: 'alerts', as: 'admin', route: '/system/alerts' },
  { section: 'console', name: 'configuration', as: 'admin', route: '/system/configuration' },
  {
    // Filled in, not saved: the scratch stack has no proxy.
    section: 'console', name: 'outbound-connections', as: 'admin', route: '/system/outbound-connections',
  },
  { section: 'console', name: 'limits', as: 'admin', route: '/system/limits' },
  { section: 'identity', name: 'admin-system-signup', as: 'admin', route: '/system/sign-up' },
  {
    section: 'console', name: 'elevate', as: 'adminro', route: '/', crop: dialog,
    open: async (page) => {
      await page.getByRole('button', { name: /^Elevate/ }).first().click()
      await dialog(page).waitFor()
    },
  },
  {
    // The account menu at the foot of the sidebar, with its Language submenu open.
    section: 'console', name: 'language', as: 'admin', route: '/', keepPointer: true, clip: { x: 0, y: 520, width: 760, height: 380 },
    open: async (page) => {
      await page.getByRole('button', { name: /^account menu for/i }).first().click()
      await page.getByRole('menu').first().waitFor()
      const lang = page.getByRole('menuitem', { name: /^language/i }).first()
      await lang.hover()
      await lang.press('ArrowRight').catch(() => {})
      await page.getByText('Tiếng Việt', { exact: true }).last().waitFor({ state: 'visible' })
    },
  },
  {
    // "Delete now" with a second super admin: the request for a second approval.
    section: 'console', name: 'second-approval', as: 'admin', crop: dialog, route: `/organizations/${alex.tenantId}`,
    open: async (page) => {
      await page.getByTestId('org-purge').click()
      const d = dialog(page)
      await d.waitFor()
      await d.getByLabel(/reason/i).first().fill('The organization asked to close its account (ticket OPS-2214)').catch(() => {})
      const name = d.locator('input:not([autocomplete="one-time-code"]):not([inputmode="numeric"])').last()
      await name.fill('Example Corp').catch(() => {})
      const code = d.locator('input[autocomplete="one-time-code"], input[inputmode="numeric"]').first()
      if (await code.isVisible().catch(() => false)) {
        await code.click()
        await page.keyboard.type(await freshCode(st, 'admin@example.com'), { delay: 40 })
      }
      await d.getByRole('button', { name: /delete now/i }).click()
      await page.getByText(/another (super admin|platform owner) must approve/i).first().waitFor({ timeout: 15000 })
      await dialog(page).getByLabel(/reason/i).first().fill('Closing the account the organization asked to close, ticket OPS-2214').catch(() => {})
    },
  },
  { section: 'identity', name: 'console-sign-in', as: 'anon', route: '/login', clip: { x: 360, y: 236, width: 560, height: 428 } },
]

// ---------------------------------------------------------------------------

// Vietnamese pictures show what people typed in Vietnamese too. The records are
// looked up above by their English names; the end of the run puts those back.
function dataLanguage(sql: string) {
  if (!process.env.DEMO_PSQL) return
  const r = spawnSync('sh', ['-c', `${process.env.DEMO_PSQL} -q -v ON_ERROR_STOP=1`], { input: sql, encoding: 'utf8' })
  if (r.status !== 0) throw new Error(r.stderr)
}
if (LANG === 'vi') dataLanguage(toVietnamese())

// CHROME_PATH: a Chromium of another Playwright release, when this one is not installed.
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined })
const contexts = new Map<string, BrowserContext>()
for (const shot of shots) {
  if (FILTER && !FILTER.test(`${shot.section}/${shot.name}`)) continue
  const website = shot.section.startsWith('website')
  if (VARIANT && !website) continue
  if (website && process.env.SKIP_WEBSITE) continue
  const key = `${shot.as ?? 'alex'}${shot.dark ? '-dark' : ''}${website ? '-web' : ''}`
  if (!contexts.has(key)) contexts.set(key, await context(browser, shot.as ?? 'alex', shot.dark, website))
  await shoot(contexts.get(key)!, shot)
  await stopPairing()
  if (shot.name === 'ci-wizard-4-waiting') await removeLabsTrust()
}

consoleMail(false)

// First run of a new member: the set-password page, then two-factor setup.
// Drew Newhire is created for this (or gets a new link).
if (VARIANT) {
  // documentation only
} else if (!FILTER || FILTER.test('install/set-password') || FILTER.test('identity/two-factor-setup')) {
  let token = ''
  try {
    const r: any = await call('POST', `/api/v1/tenants/${alex.tenantId}/users`, { email: 'drew@example.com', name: 'Drew Newhire', role_ids: ['00000000-0000-0000-0000-000000000003'] }, alex.accessToken)
    token = r.setup_token
  } catch {
    const members = rows(await get(`/api/v1/tenants/${alex.tenantId}/members?include=user&per_page=100`))
    const m = members.find((x: any) => (x.email ?? x.user?.email) === 'drew@example.com')
    const r: any = await call('POST', `/api/v1/tenants/${alex.tenantId}/users/${m?.user_id ?? m?.user?.id ?? m?.id}/setup-link`, {}, alex.accessToken).catch(() => ({}))
    token = r.setup_token ?? ''
  }
  if (!token) log('skip first-run shots: no setup link for drew@example.com')
  else {
    const ctx = await context(browser, 'anon')
    await shoot(ctx, { section: 'install', name: 'set-password', route: `/set-password#token=${encodeURIComponent(token)}`, authCard: true })
    const page = await ctx.newPage()
    await page.goto(WEB + `/set-password#token=${encodeURIComponent(token)}`)
    await settle(page, 500)
    const pws = page.locator('input[type="password"]')
    for (let i = 0; i < (await pws.count()); i++) await pws.nth(i).fill(DEMO_PASSWORD)
    await page.locator('main button[type="submit"]').first().click()
    await page.waitForTimeout(2500)
    await page.goto(WEB + '/login')
    await settle(page, 500)
    await page.locator('main input[name="email"]').fill('drew@example.com')
    await page.locator('main input[name="password"]').fill(DEMO_PASSWORD)
    await page.locator('main button[type="submit"]').first().click()
    await page.waitForURL((u) => !/\/login/.test(u.pathname), { timeout: 20000 }).catch(() => {})
    await settle(page, 500)
    const enrolPage = /two-factor-setup/.test(page.url())
    await page.close()
    // An organization that requires two-factor authentication sends the new
    // member to the enrolment page; otherwise Account settings > Set up.
    await shoot(
      ctx,
      enrolPage
        ? { section: 'identity', name: 'two-factor-setup', route: '/two-factor-setup', crop: 'main' }
        : {
            section: 'identity', name: 'two-factor-setup', route: '/account/security', crop: (p) => p.getByRole('dialog'),
            open: async (p) => {
              await p.locator('button:visible', { hasText: /^set up$/i }).first().click()
              await p.getByRole('dialog').waitFor()
            },
          }
    )
    await ctx.close()
  }
}
await browser.close()
if (LANG === 'vi') dataLanguage(toEnglish())
