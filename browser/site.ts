import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import type { TestContext } from 'node:test'
import type { Browser, Page } from 'playwright-core'

declare global {
  interface Window { axe: typeof import('axe-core') }
}

const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js')

// Default to local assets. The release job reuses these flows on the public site
// in a fresh Chrome context without intercepting or mocking network requests.
const live = process.env.ENTITYLENS_LIVE_URL
export const base = live || 'https://example.test/EntityLens/'
if (live) {
  const url = new URL(live)
  assert.equal(url.protocol, 'https:')
  assert.equal(url.origin + url.pathname, live)
  assert.ok(live.endsWith('/'), 'Expected a Pages directory URL')
}

export async function openSite(t: TestContext, browser: Browser, width: number) {
  const page = await browser.newPage({ viewport: { width, height: 850 } })
  page.setDefaultTimeout(live ? 20000 : 6000)
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text())
  })
  t.after(async () => {
    await page.close()
    assert.deepEqual(errors, [])
  })
  if (!live) await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    url.search = ''
    const file = url.href === base ? 'index.html' : url.href.slice(base.length)
    if (!url.href.startsWith(base) || !/^(index\.html|assets\/[\w.-]+\.[\w]+)$/.test(file)) {
      errors.push('Unexpected request ' + url.href)
      return route.abort()
    }
    await route.fulfill({ path: 'dist/' + file })
  })
  const response = await page.goto(base)
  assert.equal(response?.status(), 200)
  assert.equal(page.url(), base)
  await page.getByRole('heading', { name: '600 companies' }).waitFor()
  await page.evaluate(() => document.fonts.ready.then(() => true))
  return page
}

export async function audit(page: Page, label: string) {
  if (!await page.evaluate(() => Boolean(window.axe))) await page.addScriptTag({ path: axePath })
  const violations = await page.evaluate(async () => {
    const result = await window.axe.run({
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    })
    return result.violations.map(rule => ({
      rule: rule.id, details: rule.nodes.slice(0, 3).map(node => [node.target, node.failureSummary]),
    }))
  })
  assert.deepEqual(violations, [], label)
}

export async function checkLayout(page: Page) {
  const overflow = await page.evaluate(() =>
    Array.from(document.querySelectorAll('html, header .bar, .controls, .results .bar, .pager, .filters, .matrix, dialog[open], .directory, .tray, .tray .bar, .pair, .directory tr'))
      .filter(el => el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1)
      .map(el => el.tagName + '.' + el.className))
  assert.deepEqual(overflow, [])
}
