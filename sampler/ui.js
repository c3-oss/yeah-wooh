const $ = id => document.getElementById(id)
const pads = [...document.querySelectorAll('.pad')]
const banana = $('banana')
const ctx = banana.getContext('2d')
let playing = false, speed = 100, volume = 70, savedVolume = 70, current = 2

function dance(index) {
  current = index
  ctx.clearRect(0, 0, banana.width, banana.height)
  ctx.drawImage(sprites[index], 0, 0)
}

const sprites = frames.map(src => {
  const img = new Image()
  img.src = src
  return img
})
Promise.all(sprites.map(img => img.decode())).then(() => dance(current))

const beats = Array.from({length:8}, () => $('beats').appendChild(document.createElement('i')))
const max = Math.max(...peaks)
const bars = peaks.map((peak, i) => {
  const height = Math.max(2, Math.round(24 * (peak/max)**0.72))
  return 'M'+(4*i+1)+' '+(26-height)+'h2v'+(2*height)+'h-2z'
}).join('')
$('bars').setAttribute('d', bars)
$('played').setAttribute('d', bars)

function displayPhase(phase) {
  const percent = phase * 100 + '%'
  $('needle').style.left = percent
  $('played').style.clipPath = 'inset(0 '+(100-phase*100)+'% 0 0)'
  const beat = Math.floor(8 * phase) % 8
  beats.forEach((el, i) => el.classList.toggle('on', i === beat))
  const next = (2 + Math.floor(64 * phase)) % 8
  if (next !== current) dance(next)
}

function setSlider(name, value) {
  const slider = $(name)
  slider.value = value
  slider.style.setProperty('--value', (value-slider.min)/(slider.max-slider.min)*100 + '%')
}

function update(pad) {
  $('play').classList.toggle('playing', playing)
  $('play').querySelector('span').textContent = playing ? 'PAUSE' : 'PLAY'
  $('play').setAttribute('aria-label', playing ? 'Pause' : 'Play')
  $('bpm').textContent = Math.round(1.3 * speed)
  $('rate').textContent = (speed/100).toFixed(2) + 'x'
  $('mute').classList.toggle('muted', volume === 0)
  $('mute').setAttribute('aria-pressed', volume === 0)
  setSlider('speed', speed)
  setSlider('volume', volume)
  const state = {playing, speed, volume}
  if (pad !== undefined) state.pad = pad
  send(state)
}

function audioError(error) {
  console.error(error)
  playing = false
  $('error').hidden = false
  $('error').textContent = 'Audio unavailable. Check your output device and reopen the app.'
  $('play').classList.remove('playing')
  $('play').querySelector('span').textContent = 'PLAY'
}

function flash(button) {
  clearTimeout(button.release)
  button.classList.add('hit')
  button.release = setTimeout(() => button.classList.remove('hit'), 120)
}

function hit(pad) {
  playing = true
  update(pad)
  flash(pads[pad])
  const shout = $('shout')
  shout.textContent = pad ? 'WOOH!' : 'YEAH!'
  shout.className = pad ? 'right' : 'left'
  shout.getAnimations().forEach(a => a.cancel())
  shout.animate([{opacity:1,offset:0}, {opacity:1,offset:0.75}, {opacity:0}], 36000/speed)
}

pads.forEach((button, pad) => {
  button.onpointerdown = e => { if (!e.button) hit(pad) }
  button.onclick = e => { if (!e.detail) hit(pad) }
})
$('play').onclick = () => {
  playing = !playing
  flash($('play'))
  update()
}
$('speed').oninput = e => { speed = +e.target.value; update() }
$('volume').oninput = e => { volume = +e.target.value; update() }
$('mute').onclick = () => {
  if (volume) { savedVolume = volume; volume = 0 }
  else volume = savedVolume
  update()
}
$('reset').onclick = $('speed').ondblclick = () => { speed = 100; update() }
$('slower').onclick = () => { speed = Math.max(70, speed-10); flash($('slower')); update() }
$('faster').onclick = () => { speed = Math.min(170, speed+10); flash($('faster')); update() }

const shortcuts = {
  Space:'play', ArrowUp:'faster', ArrowDown:'slower', Digit0:'reset', KeyM:'mute',
}
document.addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey) return
  if (e.code === 'KeyQ' || e.code === 'KeyW') {
    if (!e.repeat) hit(e.code === 'KeyW' ? 1 : 0)
  } else if (shortcuts[e.code]) {
    e.preventDefault()
    if (!e.repeat || e.code.startsWith('Arrow')) $(shortcuts[e.code]).click()
  }
})
document.addEventListener('keyup', e => {
  if (e.code === 'Space') e.preventDefault()
})
displayPhase(0)
update()
