import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { basename } from 'node:path'

const encode = path => readFileSync(path, 'base64')
const text = path => readFileSync(path, 'utf8')

function samples() {
  const header = []
  for (const [name, start] of [['amen', 0], ['yeah', 4100], ['wooh', 3640]]) {
    const raw = execFileSync('ffmpeg', [
      '-v', 'error', '-i', 'assets/sample/' + name + '.mp3',
      '-ar', '44100', '-ac', '1', '-f', 's16le', '-'
    ])
    const pcm = new Int16Array(raw.buffer, raw.byteOffset, raw.length / 2).subarray(start)
    const edge = name === 'amen' ? 64 : 220
    for (let i = 0; i < edge; i++) {
      const tail = pcm.length - 1 - i
      pcm[i] = Math.round(pcm[i] * i / edge)
      pcm[tail] = Math.round(pcm[tail] * i / edge)
    }
    if (name === 'amen') {
      const width = 160
      const peaks = Array.from({length: width}, (_, i) => {
        const span = pcm.subarray(i * pcm.length / width, (i+1) * pcm.length / width)
        return span.reduce((peak, value) => Math.max(peak, Math.abs(value)), 0)
      })
      writeFileSync('build/peaks.json', JSON.stringify(peaks))
    }
    header.push('#define ' + name.toUpperCase() + '_LENGTH ' + pcm.length)
    header.push('static const short ' + name + '[] = {0,')
    for (let i = 0; i < pcm.length; i += 20) header.push(pcm.subarray(i, i+20).join(',') + ',')
    header.push('0,0};')
  }
  writeFileSync('build/samples.h', header.join('\n'))
}

function bundle(output) {
  const desktop = basename(output) === 'desktop.html'
  const frames = Array.from({length: 8}, (_, i) =>
    'data:image/png;base64,' + encode('assets/banana/banana_' + i + '.png'))
  const values = {
    CSS: text('sampler/style.css'),
    UI: text('sampler/ui.js'),
    FONT: encode('assets/font/dogicapixel.ttf'),
    FRAMES: JSON.stringify(frames),
    PEAKS: text('build/peaks.json'),
    AUDIO: text(desktop ? 'sampler/desktop.js' : 'sampler/web.js')
  }
  if (!desktop) {
    values.WASM = encode('build/mixer.wasm')
    values.WORKLET = encode('sampler/worklet.js')
  }
  let html = text('sampler/index.html')
  for (const [key, value] of Object.entries(values)) {
    html = html.replaceAll('{{' + key + '}}', () => value)
  }
  writeFileSync(output, html)
}

if (process.argv[2] === 'samples') samples()
else bundle(process.argv[2])
