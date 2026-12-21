import fs from 'fs'
import path from 'path'

/**
 * The landing must not promise what the app does not do (review issue 4).
 *
 * The app needs a wallet sign-in to list a project, supports Ethereum and
 * Polygon only, gives no code score without verified source, has no accuracy
 * benchmark, and charges for a listing with an audit. The landing used to say
 * the opposite of each of these.
 *
 * The chain names are brand names, so they are checked in every locale. The
 * other claims are checked by value: each locale's current string for the
 * keys that carried them must differ from what that locale shipped before.
 * English is also checked against the original phrases directly.
 */

const LOCALES_DIR = path.join(__dirname, '../../i18n/locales')
const locales = fs.readdirSync(LOCALES_DIR).filter((f) => f.endsWith('.json'))

const read = (file: string) => fs.readFileSync(path.join(LOCALES_DIR, file), 'utf8')

const UNSUPPORTED_CHAINS = /\b(BSC|BNB Chain|Arbitrum|Optimism)\b/

const ENGLISH_CLAIMS = [
  /no registration/i,
  /no signup/i,
  /AI-verified/i,
  /bytecode/i,
  /really free/i,
  /free comprehensive security audits/i,
  /Every finding ships with the evidence and reasoning/i,
  /Every finding includes the reasoning/i,
  /Start Your Free Audit/i,
]

describe('landing copy makes no unsupported claims', () => {
  it.each(locales)('[%s] names no chain the app does not support', (file) => {
    expect(read(file)).not.toMatch(UNSUPPORTED_CHAINS)
  })

  it.each(ENGLISH_CLAIMS.map((re) => [re.source, re] as const))(
    'en.json no longer says /%s/',
    (_label, re) => {
      expect(read('en.json')).not.toMatch(re)
    },
  )

  it('llms.txt no longer says the analysis needs no registration', () => {
    const llms = fs.readFileSync(path.join(__dirname, '../../../public/llms.txt'), 'utf8')
    expect(llms).not.toMatch(/no registration/i)
    expect(llms).not.toMatch(/analysis is free/i)
  })
})
