// Makes the images of "Word report templates" (pentest/report-templates.md):
// parts of the starter templates as Word shows them, and the same parts of
// the report they give with the built-in sample data.
//
// Run against the scratch stack of demo-seed (see its README), like
// capture-screenshots.ts:
//
//   npx tsx capture-report-templates.ts
//
// It needs Docker: LibreOffice runs in a throwaway container (OFFICE_IMAGE, a
// Debian image; the packages are installed in it each time).

import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { API, call, HERE, loadState, signIn } from './demo-seed/lib.ts'

const OUT = join(process.env.SHOTS_DIR ?? join(HERE, '..', '..', 'assets', 'images'), 'pentest')
const DPI = 170
const PAD = 35

const st = loadState()
const alex = await signIn(st, 'alex@example.com')
const dir = mkdtempSync(join(tmpdir(), 'report-templates-'))

async function download(path: string, file: string) {
  const res = await fetch(API + path, { headers: { Authorization: `Bearer ${alex.accessToken}` } })
  if (!res.ok) throw new Error(`GET ${path} -> ${res.status}`)
  writeFileSync(join(dir, file), Buffer.from(await res.arrayBuffer()))
}

const list: any = await call('GET', '/api/v1/pentest/report-templates', undefined, alex.accessToken)
const stored: any[] = list.data ?? []
for (const variant of ['standard', 'executive']) {
  await download(`/api/v1/pentest/report-templates/starter?variant=${variant}`, `${variant}-template.docx`)
  // The report with the sample data is the preview of the uploaded starter.
  const name = `Starter (${variant})`
  let t = stored.find((x) => x.name === name)
  if (!t) {
    const fd = new FormData()
    fd.append('file', new Blob([readFileSync(join(dir, `${variant}-template.docx`))], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), `${variant}.docx`)
    fd.append('name', name)
    fd.append('language', 'en')
    t = await call('POST', '/api/v1/pentest/report-templates', fd, alex.accessToken)
  }
  await download(`/api/v1/pentest/report-templates/${t.id ?? t.template?.id}/preview`, `${variant}-report.docx`)
}

const script = `
set -e
apt-get update -qq >/dev/null; DEBIAN_FRONTEND=noninteractive apt-get install -y -qq --no-install-recommends libreoffice-writer-nogui fonts-crosextra-carlito fonts-dejavu-core fonts-liberation poppler-utils >/dev/null 2>&1
printf '%s' '<?xml version="1.0"?><fontconfig><match target="pattern"><test name="family"><string>Consolas</string></test><edit name="family" mode="assign" binding="strong"><string>DejaVu Sans Mono</string></edit></match></fontconfig>' > /etc/fonts/local.conf
cd /w; soffice --headless --convert-to pdf *.docx >/dev/null 2>&1
for f in *.pdf; do pdftoppm -r ${DPI} -png "$f" "\${f%.pdf}"; pdftotext -bbox-layout "$f" "\${f%.pdf}.xml"; done
chmod -R a+rwX /w`
const r = spawnSync('docker', ['run', '--rm', '-v', `${dir}:/w`, process.env.OFFICE_IMAGE ?? 'debian:trixie-slim', 'bash', '-c', script], { encoding: 'utf8' })
if (r.status !== 0) throw new Error(`conversion failed: ${r.stderr}`)

interface Line { page: number; text: string; top: number; bottom: number }
function lines(doc: string): Line[] {
  const out: Line[] = []
  readFileSync(join(dir, `${doc}.xml`), 'utf8').split('<page ').slice(1).forEach((p, i) => {
    for (const m of p.matchAll(/<line [^>]*yMin="([\d.]+)"[^>]*yMax="([\d.]+)"[^>]*>([\s\S]*?)<\/line>/g)) {
      const text = [...m[3].matchAll(/<word[^>]*>([^<]*)<\/word>/g)].map((w) => w[1]).join(' ')
      out.push({ page: i + 1, text, top: (Number(m[1]) * DPI) / 72, bottom: (Number(m[2]) * DPI) / 72 })
    }
  })
  return out
}

// The page strip from the line `from` to just above the line `to` (or the last line of the page).
async function strip(doc: string, from: string, to?: string): Promise<Buffer> {
  const all = lines(doc)
  const start = all.find((l) => l.text.startsWith(from))
  if (!start) throw new Error(`${doc}: no line starts with ${from}`)
  const next = to && all.filter((l) => l.page === start.page && l.top > start.top && l.text.startsWith(to)).sort((a, b) => a.top - b.top)[0]
  const pages = Math.max(...all.map((l) => l.page))
  const img = sharp(join(dir, `${doc}-${String(start.page).padStart(String(pages).length, '0')}.png`))
  const meta = await img.metadata()
  const margin = Math.round(DPI * 0.8) - PAD // the page margin is 0.8 inch
  const top = Math.max(0, Math.round(start.top) - 20)
  const last = Math.max(...all.filter((l) => l.page === start.page && l.bottom < meta.height! - DPI * 0.9).map((l) => l.bottom))
  const bottom = Math.min(meta.height!, Math.round(next ? next.top - 6 : last + 40))
  const cut = await img.extract({ left: margin, top, width: meta.width! - 2 * margin, height: bottom - top }).flatten({ background: '#fff' }).png().toBuffer()
  // Drop the empty rows at the end.
  const { data, info } = await sharp(cut).greyscale().raw().toBuffer({ resolveWithObject: true })
  let h = info.height
  while (h > 1 && data.subarray((h - 1) * info.width, h * info.width).every((v) => v > 250)) h--
  return sharp(cut).extract({ left: 0, top: 0, width: info.width, height: h }).png().toBuffer()
}

async function image(name: string, parts: Buffer[]) {
  const metas = await Promise.all(parts.map((p) => sharp(p).metadata()))
  const gap = 24
  const width = metas[0].width!
  const height = metas.reduce((n, m) => n + m.height!, 0) + gap * parts.length + 2
  let y = 2
  const layers = parts.map((input, i) => {
    const at = { input, left: 0, top: y }
    y += metas[i].height! + gap
    return at
  })
  const frame = Buffer.from(`<svg width="${width}" height="${height}"><rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" fill="none" stroke="#9ca3af"/></svg>`)
  mkdirSync(OUT, { recursive: true })
  await sharp({ create: { width, height, channels: 3, background: '#fff' } })
    .composite([...layers, { input: frame, left: 0, top: 0 }])
    .png({ palette: true, quality: 90, effort: 10 })
    .toFile(join(OUT, `${name}.png`))
  console.log('[report-templates] ok', name)
}

// The cover leaves a wide gap between the title and the details: shown closer together.
await image('cover-template', [await strip('standard-template', '{report.title}', '{labels.prepared_for}'), await strip('standard-template', '{labels.prepared_for}')])
await image('cover-report', [await strip('standard-report', 'Technical report', 'Prepared for'), await strip('standard-report', 'Prepared for')])
await image('findings-table-template', [await strip('standard-template', '{labels.findings}', '{#findings}')])
await image('findings-table-report', [await strip('standard-report', 'Findings', '1. SQL')])
await image('finding-details-template', [await strip('standard-template', '{number}. {title}', '{labels.description}')])
await image('finding-details-report', [await strip('standard-report', '1. SQL', 'Description'), await strip('standard-report', '3. Server', 'Description')])
await image('finding-body-template', [await strip('standard-template', '{labels.description}', '{/poc}')])
await image('finding-body-report', [await strip('standard-report', 'Description', 'Impact')])
await image('key-findings-template', [await strip('executive-template', '{labels.key_findings}', '{#has_retests}')])
await image('key-findings-report', [await strip('executive-report', 'Key findings', 'Retest results')])
