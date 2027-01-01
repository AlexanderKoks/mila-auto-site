/**
 * Black-box security check of a running site, no dependencies.
 *   node tests/security/probe.mjs            # http://localhost:3000
 * It sends attack strings and writes nothing, but still runs against a local copy only:
 * CI builds the site, starts it and points this script at it.
 * PROBE_EMAIL / PROBE_PASSWORD (a local test admin) add the signed-in checks.
 */
const BASE = (process.env.PROBE_URL ?? 'http://localhost:3000').replace(/\/$/, '')
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) throw new Error('This check runs against a local copy of the site only')

let passed = 0
const failed = []
const check = (name, ok, detail = '') => {
  if (ok) passed++
  else failed.push(`${name}${detail ? `: ${detail}` : ''}`)
}
const get = async (path, init = {}) => {
  const started = Date.now()
  const res = await fetch(BASE + path, { redirect: 'manual', ...init })
  return { status: res.status, headers: res.headers, body: await res.text(), ms: Date.now() - started }
}
const json = (method, data, headers = {}) => ({ method, headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(data) })
const section = async (title, fn) => {
  const before = failed.length
  const was = passed
  await fn()
  console.log(`${failed.length === before ? 'ok  ' : 'FAIL'} ${title} (${passed - was + failed.length - before} checks)`)
}

const parts = JSON.parse((await get('/api/parts?limit=100&depth=0')).body)
const part = parts.docs[0]
if (!part) throw new Error('Seed the database first: no public parts')

await section('Security headers', async () => {
  for (const path of ['/', '/parts', '/admin/login', '/api/parts']) {
    const { headers } = await get(path)
    for (const [k, v] of [['x-content-type-options', 'nosniff'], ['x-frame-options', 'DENY'], ['strict-transport-security', 'max-age'], ['content-security-policy', "frame-ancestors 'none'"], ['referrer-policy', 'strict-origin']])
      check(`${path} ${k}`, (headers.get(k) ?? '').includes(v), headers.get(k) ?? 'missing')
    check(`${path} x-powered-by`, !/next|express/i.test(headers.get('x-powered-by') ?? ''), headers.get('x-powered-by') ?? '')
  }
})

await section('Private data is closed to visitors', async () => {
  for (const c of ['users', 'leads', 'bookings', 'booking-exceptions', 'vehicles', 'ebay-accounts', 'media', 'payload-preferences', 'payload-locked-documents', 'payload-migrations', 'parts/versions']) {
    const r = await get(`/api/${c}`)
    check(`GET /api/${c}`, (r.status >= 401 && r.status <= 404) || r.status === 501, // 501 = Payload has no such address
      `${r.status} ${r.body.slice(0, 120)}`)
  }
  for (const c of ['users', 'leads', 'bookings', 'booking-exceptions', 'vehicles', 'ebay-accounts', 'media', 'parts', 'services']) {
    const body = { email: 'probe@example.test', password: 'probe-password', roles: ['admin'], name: 'probe', phone: '2145550100', title: 'probe', sku: 'PROBE', partName: 'probe', alt: 'probe' }
    const r = await get(`/api/${c}`, json('POST', body))
    check(`POST /api/${c}`, r.status >= 400 && r.status < 500, `${r.status} ${r.body.slice(0, 120)}`)
    for (const method of ['PATCH', 'DELETE']) {
      const w = await get(`/api/${c}?where[id][exists]=true`, json(method, { title: 'probe' }))
      check(`${method} /api/${c}`, w.status >= 400 && w.status < 500, `${w.status} ${w.body.slice(0, 120)}`)
    }
  }
  const first = await get('/api/users/first-register', json('POST', { email: 'probe@example.test', password: 'probe-password', roles: ['admin'] }))
  check('first-register is closed once an admin exists', first.status >= 400 && first.status < 500, `${first.status}`)
  for (const g of ['settings', 'home-page']) {
    const r = await get(`/api/globals/${g}`, json('POST', { phone: 'probe' }))
    check(`POST /api/globals/${g}`, r.status >= 401 && r.status < 404, `${r.status}`)
  }
  check('GraphQL is off', (await get('/api/graphql', json('POST', { query: '{__schema{types{name}}}' }))).status >= 400)
  check('eBay file needs staff', (await get('/api/parts/ebay-listings')).status === 403)
  check('eBay connect needs an admin', (await get('/api/ebay/connect')).status === 403)
})

await section('Internal part fields do not leak', async () => {
  for (const f of ['internalNotes', 'location', 'ebayUploaded', 'ebayState', 'readiness', 'missing']) {
    check(`field ${f}`, parts.docs.every((d) => !(f in d)))
    if (['internalNotes', 'location', 'ebayUploaded'].includes(f)) {
      const r = await get(`/api/parts?where[${f}][exists]=true`)
      check(`filter by ${f}`, r.status >= 400 && r.status < 500, `${r.status}`)
    }
  }
  check('only public statuses', parts.docs.every((d) => ['Ready', 'Listed'].includes(d.status)))
  const drafts = JSON.parse((await get('/api/parts?where[status][equals]=Draft')).body)
  check('drafts stay hidden', !drafts.docs?.length)
})

const SQL = ["'", "' OR '1'='1", "1;SELECT pg_sleep(6)--", "'||(SELECT pg_sleep(6))||'", "1) UNION SELECT NULL,version()--", "%' AND 1=CAST((SELECT version()) AS int)--", '\\', '"', "x'; DROP TABLE parts;--"]
const LEAK = /syntax error at|PostgresError|unterminated quoted|invalid input syntax|drizzle|PostgreSQL \d|node_modules|at Object\.|Failed query/i
await section('SQL injection', async () => {
  const noise = new Set()
  const test = (name, r, page) => {
    check(`${name} leaks no database text`, !LEAK.test(r.body), LEAK.exec(r.body)?.[0])
    check(`${name} runs no injected sleep`, r.ms < 5000, `${r.ms} ms`)
    if (page) check(`${name} is not an error page`, r.status < 500, `${r.status}`)
    else if (r.status >= 500) noise.add(name.replace(/ = .*/, ''))
  }
  for (const p of SQL) {
    const v = encodeURIComponent(p)
    for (const k of ['q', 'make', 'model', 'year', 'cat', 'cond', 'min', 'max', 'sort', 'page']) test(`/parts ?${k} = ${p}`, await get(`/parts?${k}=${v}`), true)
    test(`/parts/{sku} = ${p}`, await get(`/parts/${v}`), true)
    test(`/services/{slug} = ${p}`, await get(`/services/${v}`), true)
    for (const k of ['where[title][like]', 'where[sku][equals]', 'where[id][equals]', 'where[price][greater_than]', `where[${p}][equals]`, 'sort', 'limit', 'page', 'locale', 'depth'])
      test(`/api/parts ${k} = ${p}`, await get(`/api/parts?${encodeURIComponent(k)}=${v}`))
    test(`/api/parts/{id} = ${p}`, await get(`/api/parts/${v}`))
    const login = await get('/api/users/login', json('POST', { email: p, password: p }))
    test(`login = ${p}`, login)
    check(`login = ${p} is refused`, login.status >= 400)
    test(`forgot password = ${p}`, await get('/api/users/forgot-password', json('POST', { email: p })))
  }
  const all = JSON.parse((await get(`/api/parts?where[sku][equals]=${encodeURIComponent("' OR '1'='1")}`)).body)
  check("' OR '1'='1 matches nothing", all.totalDocs === 0, `${all.totalDocs}`)
  const objects = await get('/api/users/login', json('POST', { email: { $gt: '' }, password: { $gt: '' } }))
  check('login with objects instead of text is refused', objects.status >= 400, `${objects.status}`)
  check('the data is intact', JSON.parse((await get('/api/parts?limit=1')).body).totalDocs === parts.totalDocs)
  if (noise.size) console.log(`     note: answered with a plain 500, nothing leaked: ${[...noise].join('; ')}`)
})

await section('Script injection (XSS)', async () => {
  for (const p of ['<script>probe1()</script>', '"><img src=x onerror=probe1()>', "javascript:probe1()//'"]) {
    for (const k of ['q', 'make', 'model', 'sort']) {
      const r = await get(`/parts?${k}=${encodeURIComponent(p)}`)
      check(`/parts ?${k} = ${p}`, !r.body.includes('<script>probe1') && !r.body.includes('<img src=x') && !/href="javascript:/i.test(r.body))
    }
  }
})

await section('Files, redirects and other sites', async () => {
  for (const p of ['/api/media/file/..%2f..%2f.env', '/api/media/file/%2e%2e%2f%2e%2e%2fpackage.json', '/..%2f.env', '/.env', '/.git/config', '/_next/../../.env', '/parts/%E0%A4%A']) {
    const r = await get(p)
    check(p, r.status >= 300 && r.status < 500 && !/DATABASE_URL|PAYLOAD_SECRET|"dependencies"|\[core\]/.test(r.body), `${r.status}`)
  }
  for (const p of ['/wp-login.php', '/index.php', '/file.txt/parts', '/file.txt/services', '/file.txt/services/diagnostics', '/file.txt/parts/MA-R01', '/file.txt/privacy'])
    check(`${p} is "not found"`, (await get(p)).status === 404, `${(await get(p)).status}`)
  for (const p of ['/en//evil.example', '/en/%2F%2Fevil.example', '/en/https://evil.example']) {
    const to = (await get(p)).headers.get('location')
    check(`${p} stays on the site`, !to || new URL(to, BASE).host === new URL(BASE).host, to ?? '')
  }
  const cors = await get('/api/parts', { headers: { Origin: 'https://evil.example' } })
  check('no access for scripts of other sites', !['*', 'https://evil.example'].includes(cors.headers.get('access-control-allow-origin') ?? ''), cors.headers.get('access-control-allow-origin') ?? '')
  const known = await get('/api/users/forgot-password', json('POST', { email: process.env.PROBE_EMAIL ?? 'a@example.test' }))
  const unknown = await get('/api/users/forgot-password', json('POST', { email: 'nobody@example.test' }))
  check('password reset does not tell which accounts exist', known.status === unknown.status && known.body === unknown.body)
})

if (process.env.PROBE_EMAIL && process.env.PROBE_PASSWORD)
  await section('Signed-in admin', async () => {
    const res = await get('/api/users/login', json('POST', { email: process.env.PROBE_EMAIL, password: process.env.PROBE_PASSWORD }))
    check('login works', res.status === 200, `${res.status}`)
    const cookie = res.headers.get('set-cookie') ?? ''
    check('cookie is HttpOnly', /httponly/i.test(cookie))
    check('cookie is Secure', /secure/i.test(cookie))
    check('cookie is SameSite', /samesite=(lax|strict)/i.test(cookie))
    check('the answer holds no password hash', !/"(hash|salt)"/.test(res.body))
    const token = cookie.split(';')[0]
    const me = async (headers) => JSON.parse((await get('/api/users/me', { headers: { Cookie: token, ...headers } })).body).user
    check('the session works on our own site', Boolean(await me({ Origin: BASE })))
    check('the session does not work from another site (CSRF)', !(await me({ Origin: 'https://evil.example' })))
    const svg = new FormData()
    svg.set('_payload', JSON.stringify({ alt: 'probe' }))
    svg.set('file', new Blob(['<svg xmlns="http://www.w3.org/2000/svg"><script>probe1()</script></svg>'], { type: 'image/svg+xml' }), 'probe.svg')
    const up = await get('/api/media', { method: 'POST', body: svg, headers: { Cookie: token, Origin: BASE } })
    check('an SVG with a script is refused', up.status >= 400 && up.status < 500, `${up.status}`)
  })

if (process.env.EXPECT_COMPLETE)
  await section('Production mode, owner data filled in: no [placeholders]', async () => {
    const services = JSON.parse((await get('/api/services?limit=100')).body).docs.map((s) => `/services/${s.slug}`)
    const text = (html) => html.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ')
    const want = { '/': ['FACT-1', 'REVIEW'], '/services': ['W-FULL', 'TIME'], [services[0]]: ['W-SHORT', 'A-COST'], [`/parts/${encodeURIComponent(part.sku)}`]: ['SHIP', 'RETURNS'] }
    for (const [lang, prefix] of [['en', ''], ['es', '/es'], ['ru', '/ru']])
      for (const path of ['/', '/services', ...services, '/parts', `/parts/${encodeURIComponent(part.sku)}`, '/privacy']) {
        const r = await get(prefix + (path === '/' && prefix ? '' : path))
        const t = text(r.body)
        check(`${lang} ${path} opens`, r.status === 200, `${r.status}`)
        check(`${lang} ${path} has no [note]`, !/\[[^\]]{1,80}\]/.test(t), /\[[^\]]{1,80}\]/.exec(t)?.[0])
        for (const w of want[path] ?? []) check(`${lang} ${path} shows ${w}`, t.includes(`${w}-${lang}`))
      }
    const photo = /\/api\/media\/file\/[^"\s]+/.exec((await get('/')).body)?.[0]
    check('home page has part photos', Boolean(photo))
    if (photo) check('a photo opens for a visitor', (await get(photo.replace(/&amp;/g, '&'))).status === 200)
    check('days of the week are translated', /Пн–Пт/.test((await get('/ru')).body) && /Lun–Vie/.test((await get('/es')).body))
    check('search engines are allowed', !/noindex/.test((await get('/')).headers.get('x-robots-tag') ?? '') && !/Disallow: \/\s*$/m.test((await get('/robots.txt')).body))
  })

console.log(`\n${passed} checks passed, ${failed.length} failed`)
if (failed.length) {
  console.log(failed.map((f) => `  - ${f}`).join('\n'))
  process.exit(1)
}
