// Check a running copy of the site. Needs no secrets and changes nothing.
//
//   node scripts/smoke-live.mjs https://host [commit] [--wait seconds]
const flag = process.argv.indexOf('--wait')
const wait = flag > 0 ? Number(process.argv[flag + 1]) : 0
const [base, commit] = process.argv.slice(2, flag > 0 ? flag : undefined)
if (!base) throw new Error('usage: smoke-live.mjs <url> [commit] [--wait seconds]')
const deadline = Date.now() + wait * 1000

const fail = (message) => {
  throw new Error(message)
}

async function page(path, status = 200) {
  const response = await fetch(new URL(path, base), { cache: 'no-store' })
  if (response.status !== status) fail(`${path} answered ${response.status}, not ${status}`)
  return response.text()
}

async function check() {
  const home = await page('/')
  const built = /<meta name="build-hash" content="([^"]+)"/.exec(home)?.[1] ?? 'unknown'
  if (commit && built !== commit) fail(`serving build ${built}, expected ${commit}`)
  const files = [...new Set([...home.matchAll(/(?:src|href)="(\/_next\/static\/[^"?]+)/g)].map((m) => m[1]))]
  if (!files.length) fail('the page names no assets')
  for (const file of files) {
    const response = await fetch(new URL(file, base))
    if (response.status !== 200) fail(`${file} answered ${response.status}`)
    if (!(response.headers.get('cache-control') ?? '').includes('immutable')) fail(`${file} is not cached`)
  }
  for (const path of ['/de', '/ar', '/whitepaper', '/sitemap.xml', '/robots.txt']) await page(path)
  await page('/no-such-page', 404)
  return `build ${built}: home, ${files.length} assets, 2 languages, whitepaper, sitemap, robots and 404 are right`
}

for (;;) {
  try {
    console.log(await check())
    break
  } catch (error) {
    if (Date.now() >= deadline) {
      console.error(`FAILED: ${error.message}`)
      process.exit(1)
    }
    await new Promise((resolve) => setTimeout(resolve, 5000))
  }
}
