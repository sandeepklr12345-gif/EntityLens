import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { chromium, type Browser } from 'playwright-core'
import { audit, base, checkLayout, openSite } from './site.ts'

let browser: Browser
before(async () => { browser = await chromium.launch({ channel: 'chrome' }) })
after(async () => { await browser?.close() })

const name = 'Manthan Logistics Private Limited'

for (const width of [320, 390, 768, 841, 1024, 1320]) {
  test(`browse and compare namesakes at ${width}px`, async t => {
    const page = await openSite(t, browser, width)
    const scan = width === 320 || width === 1320
    const rows = page.locator('.directory tbody tr')
    assert.equal(await rows.count(), 10)
    await checkLayout(page)
    if (scan) await audit(page, 'directory')

    await page.getByLabel('Search companies').fill(name)
    assert.equal(await rows.count(), 5)
    await page.getByLabel('State', { exact: true }).selectOption('Telangana')
    await page.getByLabel('Status', { exact: true }).selectOption('Active')
    assert.equal(await rows.count(), 2)
    assert.equal(await rows.locator('mark').count(), 2)
    await page.getByRole('checkbox', { name: /100685/ }).check()
    await page.getByRole('checkbox', { name: /157129/ }).check()
    await checkLayout(page)
    if (scan) await audit(page, 'namesakes and selection')
    const compare = page.getByRole('button', { name: 'Compare', exact: true })
    await compare.click()
    const modal = page.getByRole('dialog', { name: 'Compare companies' })
    await modal.waitFor()
    await checkLayout(page)
    if (scan) await audit(page, 'comparison')
    assert.equal(await modal.locator('tbody tr').count(), 6)
    await modal.getByLabel('Differences only').check()
    assert.equal(await modal.locator('tbody tr').count(), 4)
    const link = page.url()
    assert.ok(link.startsWith(base))
    assert.equal(new URL(link).searchParams.get('diff'), '1')
    await page.reload()
    await modal.waitFor()
    assert.equal(await modal.locator('tbody tr').count(), 4)
    await page.keyboard.press('Escape')
    await modal.waitFor({ state: 'hidden' })
    assert.equal(await rows.count(), 2)
  })
}
