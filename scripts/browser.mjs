import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

const url = pathToFileURL('dist/index.html').href
const desktop = {width: 1040, height: 804}
const mobile = {width: 390, height: 740}
const browser = await chromium.launch({channel: process.env.CHROME_CHANNEL})
const errors = []

async function open(viewport, scale = 1) {
  const page = await browser.newPage({viewport, deviceScaleFactor: scale, hasTouch: true})
  page.on('pageerror', error => errors.push(error.message))
  page.on('request', req => {
    if (req.url().startsWith('http')) errors.push(req.url())
  })
  await page.goto(url)
  await page.evaluate(() => document.fonts.ready)
  await page.waitForFunction(() => document.querySelector('#banana').getContext('2d')
    .getImageData(250, 250, 1, 1).data[3] !== 0)
  return page
}

async function test() {
  const p = await open(desktop)
  const key = k => p.keyboard.press(k)
  const bpm = () => p.locator('#bpm').innerText()
  assert.equal(await p.locator('html').getAttribute('lang'), 'en-US')
  await p.getByRole('button', {name: 'Play', exact: true}).click()
  await p.waitForFunction(() => parseFloat(document.querySelector('#needle').style.left) > 1)
  for (let i = 0; i < 8; i++) await key('ArrowUp')
  assert.equal(await bpm(), '221')
  for (let i = 0; i < 11; i++) await key('ArrowDown')
  assert.equal(await bpm(), '91')
  await key('0')
  assert.equal(await bpm(), '130')
  await key('q')
  assert.equal(await p.locator('#shout').textContent(), 'YEAH!')
  await p.setViewportSize(mobile)
  await p.locator('.pad').last().tap()
  assert.equal(await p.locator('#shout').textContent(), 'WOOH!')
  await key('Space')
  await p.waitForFunction(() => context.state === 'suspended')
  const paused = await p.locator('#needle').getAttribute('style')
  await key('m')
  assert.equal(await p.locator('#volume').inputValue(), '0')
  await key('m')
  assert.equal(await p.locator('#volume').inputValue(), '70')
  assert.equal(await p.locator('#needle').getAttribute('style'), paused)
  await key('w')
  await p.waitForFunction(before => document.querySelector('#needle').getAttribute('style') !== before, paused)
  assert.equal(await p.locator('#error').isVisible(), false)
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await p.close()
  console.log('Offline playback, controls, touch and pause/resume passed.')
}

async function capture() {
  mkdirSync('docs/images', {recursive: true})
  mkdirSync('build/frames', {recursive: true})
  const p = await open(desktop, 2)
  // Drive the actual UI with a fixed transport position for repeatable captures.
  await p.evaluate(() => { window.send = () => {} })
  await p.keyboard.press('Space')
  await p.evaluate(() => displayPhase(0.5))
  await p.locator('#play.hit').waitFor({state:'detached'})
  await p.screenshot({path:'docs/images/sampler.png'})
  for (const [name, key, phase] of [['yeah', 'q', 0.25], ['wooh', 'w', 0.84375]]) {
    if (key === 'w') await p.setViewportSize(mobile)
    await p.keyboard.press('ArrowUp')
    await p.keyboard.press(key)
    await p.evaluate(pos => {
      displayPhase(pos)
      document.querySelector('#shout').getAnimations()[0].pause()
    }, phase)
    const target = key === 'q' ? p.locator('.bezel') : p
    await target.screenshot({path:'docs/images/' + name + '.png'})
  }
  await p.close()

  const loop = await open(desktop)
  const clip = await loop.locator('.bezel').boundingBox()
  for (let i = 0; i < 64; i++) {
    await loop.evaluate(pos => displayPhase(pos), i / 64)
    await loop.screenshot({clip, path:'build/frames/' + i + '.png'})
  }
  await loop.close()
  execFileSync('ffmpeg', ['-v','error','-y','-framerate','52/3','-i','build/frames/%d.png',
    '-filter_complex','split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=none',
    '-loop','0','docs/images/loop.gif'])
}

try {
  if (process.argv.includes('--capture')) await capture()
  else await test()
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
