import { chromium } from 'playwright-core'
import path from 'node:path'
import fs from 'node:fs/promises'

const outDir = process.env.SMOKE_OUT ?? path.resolve(process.cwd(), '..', '.smoke')
const baseUrl = process.env.SMOKE_URL ?? 'http://127.0.0.1:5173'

const browser = await chromium.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
})

const errors = []
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } })
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(`[console] ${message.text()}`)
})
page.on('pageerror', (error) => errors.push(`[pageerror] ${error.message}`))

await fs.mkdir(outDir, { recursive: true })
const report = {}

await page.goto(`${baseUrl}/peta`, { waitUntil: 'networkidle' })
await page.waitForSelector('.gs-marker', { timeout: 15000 })
await page.waitForTimeout(1500)
report.markers = await page.locator('.gs-marker').count()
report.tilesLoaded = await page.locator('.leaflet-tile-loaded').count()
report.imagesLoaded = await page.evaluate(() =>
  Array.from(document.images).filter((img) => img.complete && img.naturalWidth > 0).length,
)
await page.screenshot({ path: path.join(outDir, 'peta.png') })

await page.locator('#sidebar-panel label').filter({ hasText: 'Halte Transit' }).click()
await page.waitForTimeout(500)
report.markersAfterHalteOff = await page.locator('.gs-marker').count()
await page.locator('#sidebar-panel').getByTitle('Reset filter').click()
await page.waitForTimeout(500)
report.markersAfterReset = await page.locator('.gs-marker').count()

await page.locator('.gs-marker-wrap').first().click()
await page.getByText('Detail Titik', { exact: false }).first().waitFor({ timeout: 5000 })
report.inspectorVisible = await page.getByText('Detail Titik', { exact: false }).first().isVisible()
await page.screenshot({ path: path.join(outDir, 'peta-inspector.png') })

await page.getByRole('button', { name: 'Lihat Foto' }).click()
await page.getByRole('dialog').waitFor({ timeout: 5000 })
report.lightboxVisible = await page.getByRole('dialog').isVisible()
await page.screenshot({ path: path.join(outDir, 'peta-lightbox.png') })
await page.getByRole('button', { name: 'Tutup foto' }).click()

await page.goto(`${baseUrl}/peta?focus=HLT-01`, { waitUntil: 'networkidle' })
await page.waitForTimeout(2500)
report.focusInspector = await page.getByText('HALTE MENARA DANG MERDU', { exact: false }).first().isVisible()
report.focusTiles = await page.locator('.leaflet-tile-loaded').count()
await page.screenshot({ path: path.join(outDir, 'peta-focus.png') })

await page.goto(`${baseUrl}/katalog`, { waitUntil: 'networkidle' })
await page.waitForSelector('tbody tr')
await page.waitForTimeout(500)
report.catalogRows = await page.locator('tbody tr').count()
report.catalogThumbs = await page.locator('tbody tr img').count()
await page.screenshot({ path: path.join(outDir, 'katalog.png') })

await page.getByPlaceholder('Cari nama fasilitas, kawasan, kategori, atau ID…').fill('zebra')
await page.waitForTimeout(300)
report.searchRows = await page.locator('tbody tr').count()
await page.getByRole('button', { name: 'Reset Filter' }).click()

await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' })
await page.waitForTimeout(1500)
report.homeMarkers = await page.locator('.leaflet-overlay-pane path').count()
report.homeText = await page.getByText('Pemetaan Walkability', { exact: false }).first().isVisible()
await page.screenshot({ path: path.join(outDir, 'beranda.png') })

await page.goto(`${baseUrl}/tentang`, { waitUntil: 'networkidle' })
await page.waitForTimeout(300)
report.aboutText = await page.getByText('Tentang & Metodologi', { exact: true }).first().isVisible()
await page.screenshot({ path: path.join(outDir, 'tentang.png') })

const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } })
mobile.on('console', (message) => {
  if (message.type() === 'error') errors.push(`[mobile console] ${message.text()}`)
})
mobile.on('pageerror', (error) => errors.push(`[mobile pageerror] ${error.message}`))
await mobile.goto(`${baseUrl}/peta`, { waitUntil: 'networkidle' })
await mobile.waitForSelector('.gs-marker', { timeout: 15000 })
await mobile.waitForTimeout(1200)
report.mobileSidebarHidden = !(await mobile.locator('#sidebar-panel').isVisible())
report.mobileOverflowPeta = await mobile.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
await mobile.screenshot({ path: path.join(outDir, 'mobile-peta.png') })

await mobile.getByRole('button', { name: 'Buka menu navigasi' }).click()
report.mobileMenu = await mobile.getByRole('link', { name: 'Katalog & Analisis Data' }).isVisible()
await mobile.screenshot({ path: path.join(outDir, 'mobile-menu.png') })
await mobile.getByRole('link', { name: 'Katalog & Analisis Data' }).click()
await mobile.waitForTimeout(400)

await mobile.getByRole('button', { name: 'Buka menu navigasi' }).click().catch(() => {})
await mobile.goto(`${baseUrl}/peta`, { waitUntil: 'networkidle' })
await mobile.waitForTimeout(800)
await mobile.getByRole('button', { name: 'Buka panel filter' }).click()
report.mobileSidebarOpen = await mobile.locator('#sidebar-panel').isVisible()
await mobile.screenshot({ path: path.join(outDir, 'mobile-sidebar.png') })
await mobile.getByRole('button', { name: 'Ciutkan panel filter' }).click()

await mobile.goto(`${baseUrl}/katalog`, { waitUntil: 'networkidle' })
await mobile.waitForTimeout(500)
report.mobileOverflowKatalog = await mobile.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
await mobile.screenshot({ path: path.join(outDir, 'mobile-katalog.png') })

report.errors = errors
console.log(JSON.stringify(report, null, 2))
await browser.close()
if (errors.length) process.exitCode = 1

