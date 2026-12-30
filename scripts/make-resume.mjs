// Makes public/Gurjeet-Singh-Resume.pdf from the resume in src/content.ts: one A4 page, real text
// (so application forms can read it). Run `npm run resume` after editing the resume. Needs Google Chrome.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createServer } from 'vite'

const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const SITE = 'https://gurjeetsingh-dev.vercel.app'

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const { resume, site, contacts } = await vite.ssrLoadModule('/src/content.ts')
await vite.close()

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const rich = (s) => esc(s).replace(/\*([^*]+)\*/g, '<b>$1</b>')
const bare = (u) => u.replace(/^(https?:\/\/|mailto:|tel:)/, '').replace(/\/$/, '')
const link = (u, text = bare(u)) => `<a href="${u}">${esc(text)}</a>`
const contact = (id) => contacts.find((c) => c.id === id)
const section = (title, body) => `<section><h2>${title}</h2>${body}</section>`

const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>${resume.name} - Resume</title><style>
@page { size: A4; margin: 13mm 15mm }
* { box-sizing: border-box; margin: 0 }
body { font: 9.6pt/1.42 "Helvetica Neue", Arial, sans-serif; color: #1a1a1a }
a { color: inherit; text-decoration: none }
h1 { font-size: 23pt; line-height: 1.1; letter-spacing: -.02em }
.role { margin-top: 3pt; color: #444 }
.contact { margin-top: 6pt; font-size: 8.1pt; color: #333; white-space: nowrap }
.contact span + span::before { content: "·"; margin: 0 5pt; color: #c8400c }
h2 { font-size: 9.5pt; text-transform: uppercase; letter-spacing: .1em; color: #c8400c; border-bottom: .75pt solid #ccc; padding-bottom: 2pt; margin: 12pt 0 6pt }
.row { display: flex; justify-content: space-between; gap: 12pt; margin-bottom: 2.5pt }
.project { margin-bottom: 7pt; break-inside: avoid }
.stack, .links { font-size: 8.6pt; color: #555 }
.links a { color: #b0380a }
ul { padding-left: 13pt } li { margin-bottom: 1.5pt }
</style><body>
<h1>${esc(resume.name)}</h1>
<p class="role">${esc(resume.role)}</p>
<p class="contact"><span>${esc(resume.location)}</span><span>${link(`mailto:${site.email}`)}</span><span>${link(contact('phone').url, contact('phone').value)}</span></p>
<p class="contact"><span>${link(SITE)}</span><span>${link(contact('github').url)}</span><span>${link(contact('linkedin').url, bare(contact('linkedin').url).replace('www.', ''))}</span><span>${link(contact('codeforces').url)}</span></p>
${section('Education', resume.education.map((e) => `<div class="row"><span><b>${esc(e.title)}</b>, ${esc(e.place)}</span><span>${esc(e.detail)}</span></div>`).join(''))}
${section('Projects', resume.projects.map((p) => `<div class="project"><div class="row" style="margin:0"><b>${esc(p.name)}</b><span class="stack">${esc(p.stack)}</span></div><p>${esc(p.about)}</p><p class="links">${[['Live', p.live], ['Demo', p.demo], ['Code', p.code]].filter(([, u]) => u).map(([l, u]) => `${l}: ${link(u)}`).join(' &nbsp; ')}</p></div>`).join(''))}
${section('Achievements', `<ul>${resume.achievements.map((a) => `<li>${rich(a)}</li>`).join('')}</ul>`)}
${section('Skills', resume.skills.map((g) => `<p><b>${esc(g.group)}:</b> ${esc(g.items.join(', '))}</p>`).join(''))}
${section('Certificates', `<ul>${resume.certificates.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>`)}
${section('Interests', `<p>${esc(resume.interests.join(', '))}</p>`)}
</body></html>`

const dir = mkdtempSync(join(tmpdir(), 'resume-'))
const page = join(dir, 'resume.html')
const out = resolve('public/Gurjeet-Singh-Resume.pdf')
writeFileSync(page, html)
try {
  execFileSync(
    CHROME,
    ['--headless', '--no-pdf-header-footer', `--user-data-dir=${join(dir, 'chrome')}`, `--print-to-pdf=${out}`, pathToFileURL(page).href],
    { stdio: 'ignore', timeout: 40000 },
  )
} finally {
  rmSync(dir, { recursive: true, force: true })
}
console.log('Made', out)
