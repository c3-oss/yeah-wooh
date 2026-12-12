import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const {instance} = await WebAssembly.instantiate(readFileSync('build/mixer.wasm'))
const mixer = instance.exports
const reference = new Float32Array(readFileSync('build/native.f32').buffer)
const out = new Float32Array(mixer.memory.buffer, mixer.block(0), 128)
mixer.init(48000)
let difference = 0
for (let block = 0; block < 3000; block++) {
  mixer.controls(1, 70 + block % 101, 100)
  if (block % 40 === 0) mixer.trigger((block / 40) % 2)
  mixer.block(128)
  out.forEach((value, i) => {
    assert(Math.abs(value) <= 1)
    difference = Math.max(difference, Math.abs(value - reference[block*128+i]))
  })
}
console.log('Max native/Wasm difference:', difference)
assert(difference < 1e-5)

function play(pads) {
  mixer.init(44100)
  mixer.controls(1, 100, 70)
  for (const pad of pads) mixer.trigger(pad)
  const samples = []
  for (let i = 0; i < 12; i++) {
    mixer.block(128)
    samples.push(...out)
  }
  return samples
}
const dry = play([])
const yeah = play([0])
const wooh = play([1])
const both = play([0, 1])
assert.notDeepEqual(dry, yeah)
assert.notDeepEqual(dry, wooh)
assert.notDeepEqual(yeah, wooh)
both.forEach((v, i) => assert(Math.abs(v + dry[i] - yeah[i] - wooh[i]) < 1e-6))
