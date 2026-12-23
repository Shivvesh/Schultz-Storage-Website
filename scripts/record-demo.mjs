/*
 * Records demo/schultz-storage-demo.mp4 from the production build.
 * Run `npm run build` first, then `npm run demo`. Needs ffmpeg on PATH.
 */
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { serve } from './server.mjs'

const root = new URL('..', import.meta.url).pathname
const out = join(root, 'demo/schultz-storage-demo.mp4')
const frameDir = mkdtempSync(join(tmpdir(), 'schultz-demo-'))
mkdirSync(join(root, 'demo'), { recursive: true })

const { url, close } = await serve()
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
await page.goto(url, { waitUntil: 'load' })
const wait = (ms) => page.waitForTimeout(ms)

await page.evaluate(() => {
  document.documentElement.style.scrollBehavior = 'auto'
  const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)
  const tween = (ms, draw) =>
    new Promise((done) => {
      const start = performance.now()
      const tick = (now) => {
        const t = Math.min(1, Math.max(0, (now - start) / ms))
        draw(ease(t))
        t < 1 ? requestAnimationFrame(tick) : done()
      }
      requestAnimationFrame(tick)
    })

  // A popover sits in the top layer, so the pointer stays visible above the modal.
  const cursor = document.createElement('div')
  cursor.popover = 'manual'
  cursor.style.cssText =
    'position:fixed;inset:auto;left:0;top:0;margin:0;padding:0;border:0;background:none;overflow:visible;pointer-events:none;width:26px;height:26px'
  cursor.innerHTML =
    '<svg width="26" height="26" viewBox="0 0 24 24" style="filter:drop-shadow(0 2px 3px #0006)"><path d="M4 2l15 11.5-6.6.8L16 21.6l-3 1.4-3.5-7.3L4 20z" fill="#111" stroke="#fff" stroke-width="1.5"/></svg>'
  document.body.append(cursor)
  const pos = { x: 760, y: 560 }
  const place = () => (cursor.style.transform = `translate(${pos.x - 4}px,${pos.y - 2}px)`)
  place()

  window.demo = {
    position: () => ({ ...pos }),
    raise() {
      if (cursor.matches(':popover-open')) cursor.hidePopover()
      cursor.showPopover()
    },
    scroll(selector, offset, ms) {
      const from = scrollY
      const to = selector ? document.querySelector(selector).getBoundingClientRect().top + scrollY - offset : 0
      return tween(ms, (t) => scrollTo(0, from + (to - from) * t))
    },
    point(x, y, ms) {
      const from = { ...pos }
      return tween(ms, (t) => {
        pos.x = from.x + (x - from.x) * t
        pos.y = from.y + (y - from.y) * t
        place()
      })
    },
  }
})

const scroll = (selector, offset = 72, ms = 1300) => page.evaluate((a) => window.demo.scroll(...a), [selector, offset, ms])
const moveTo = async (locator, ms = 550) => {
  const b = await locator.boundingBox()
  const [x, y] = [b.x + Math.min(b.width / 2, 160), b.y + b.height / 2]
  await page.evaluate((a) => window.demo.point(...a), [x, y, ms])
  await page.mouse.move(x, y)
}
const click = async (locator, ms) => {
  await moveTo(locator, ms)
  await wait(90)
  await page.mouse.down()
  await wait(50)
  await page.mouse.up()
  await page.evaluate(() => window.demo.raise())
}
/* Moves the real pointer and the drawn one together while the button is held. */
const dragTo = async (x, y, ms) => {
  const start = await page.evaluate(() => window.demo.position())
  const drawn = page.evaluate((a) => window.demo.point(...a), [x, y, ms])
  const t0 = Date.now()
  for (let t = 0; t < 1; ) {
    t = Math.min(1, (Date.now() - t0) / ms)
    const e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2
    await page.mouse.move(start.x + (x - start.x) * e, start.y + (y - start.y) * e)
  }
  await drawn
}
const button = (name, scope = page) => scope.getByRole('button', { name })

// Warm up: load every lazy image and the map before the camera rolls.
for (const id of ['#commercial', '#units', '#amenities', '#location', '#contact']) {
  await scroll(id, 72, 200)
  await wait(id === '#location' ? 4000 : 400)
}
await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))))
await scroll(null, 0, 100)
await page.locator('#roll-door button').click()
await page.evaluate(() => window.demo.raise())
await wait(1700)

const frames = []
const cdp = await page.context().newCDPSession(page)
cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
  frames.push({ data: Buffer.from(data, 'base64'), t: metadata.timestamp })
  cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
})
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 96, maxWidth: 1440, maxHeight: 900, everyNthFrame: 1 })
const started = Date.now()
const mark = (label) => console.log(`${((Date.now() - started) / 1000).toFixed(1).padStart(5)}s  ${label}`)

mark('hero: roll the door up, search')
await wait(500)
const door = await page.locator('#roll-door').boundingBox()
const [dx, dy] = [door.x + door.width / 2, door.y + door.height * 0.74]
await page.evaluate((p) => window.demo.point(...p), [dx, dy, 600])
await page.mouse.move(dx, dy)
await page.mouse.down()
await dragTo(dx, dy - 390, 1100)
await page.mouse.up()
await wait(700)
await click(page.locator('#need'), 600)
await page.keyboard.type('38 ft RV', { delay: 60 })
await wait(1000)
await page.keyboard.press('Escape')
await moveTo(page.locator('#trust li').nth(1), 450)

mark('commercial spotlight')
await scroll('#commercial', 60, 1100)
await wait(500)
await click(button('Request a Commercial Tour'), 450)
const dialog = page.locator('dialog')
await wait(1100)
await click(button('Close', dialog), 450)
await wait(150)

mark('space planner')
await scroll('#planner', 96, 900)
await click(button('Landscaper'), 400)
await wait(450)
const mower = page.locator('.planner-item').nth(1)
await moveTo(mower, 400)
const m = await mower.boundingBox()
const from = [m.x + m.width / 2, m.y + m.height / 2]
await page.mouse.move(...from)
await page.mouse.down()
await dragTo(from[0] - 330, from[1] + 20, 800)
await wait(350)
await dragTo(from[0] + 10, from[1] + 4, 650)
await page.mouse.up()
await click(page.locator('#planner').getByRole('button', { name: "50'", exact: true }), 450)
await wait(800)

mark('unit explorer')
await scroll('#units', 72, 1100)
await wait(350)
await scroll('#unit-tabs', 76, 800)
const tabs = page.getByRole('group', { name: 'Filter units by type' })
for (const label of ['Commercial Warehouse', 'Enclosed Boat & RV', 'Self Storage Vaults', 'Open Parking', 'All']) {
  await click(tabs.getByRole('button', { name: label, exact: true }), 300)
  await wait(label === 'All' ? 300 : 620)
}
await click(button('Compare sizes'), 450)
await wait(1000)

mark('property, location, FAQ')
await scroll('#amenities', 90, 1100)
await wait(700)
await click(button(/View photo: Backing/), 400)
await wait(650)
await click(button('Next photo', dialog), 400)
await wait(500)
await click(button('Close', dialog), 250)
await scroll('#amenities', -330, 800)
await wait(600)
await scroll('#location', 90, 900)
await wait(700)
await scroll('#faq', 110, 800)
await click(button('Will my RV or boat fit?'), 350)
await wait(900)

mark('assistant')
await click(button(/^Ask about/), 450)
const bot = page.getByRole('dialog', { name: 'Storage assistant' })
await wait(350)
await page.keyboard.type("Do you have a 14'x40' commercial unit?", { delay: 26 })
await click(button('Send question', bot), 300)
await bot.getByLabel('Name').waitFor()
await wait(1200)
await click(bot.getByLabel('Name'), 350)
await page.keyboard.type('Sam Ortiz', { delay: 30 })
await click(bot.getByLabel('Phone or email'), 250)
await page.keyboard.type('281-555-0142', { delay: 30 })
await bot.locator('[role=log]').evaluate((el) => el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }))
await wait(450)
await click(button('Request a callback', bot), 350)
await bot.getByTestId('lead-result').waitFor()
await wait(1500)
mark('end')

await cdp.send('Page.stopScreencast')
const ended = frames.at(-1).t
await browser.close()
await close()

// Frames arrive only when the page changes, so each keeps its real on-screen duration.
const gaps = frames.slice(1).map((f, i) => f.t - frames[i].t)
const moving = gaps.filter((g) => g < 0.1).sort((a, b) => a - b)
console.log(`${frames.length} frames; while moving: median ${(moving[moving.length >> 1] * 1000).toFixed(1)}ms, p95 ${(moving[(moving.length * 0.95) | 0] * 1000).toFixed(1)}ms`)
const list = frames.map((f, i) => {
  const file = `${String(i).padStart(5, '0')}.jpg`
  writeFileSync(join(frameDir, file), f.data)
  const next = frames[i + 1]?.t ?? ended + 1.2
  return `file '${file}'\nduration ${Math.max(0.001, next - f.t).toFixed(6)}`
})
list.push(`file '${String(frames.length - 1).padStart(5, '0')}.jpg'`)
writeFileSync(join(frameDir, 'list.txt'), list.join('\n'))

execFileSync(
  'ffmpeg',
  ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', join(frameDir, 'list.txt')]
    .concat(['-vf', 'fps=60,scale=1440:900:flags=lanczos:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p'])
    .concat(['-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-profile:v', 'high'])
    .concat(['-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', '-an', out]),
  { stdio: 'inherit' },
)
rmSync(frameDir, { recursive: true, force: true })
console.log(`Saved ${out}`)
