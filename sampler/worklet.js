class Breakbeat extends AudioWorkletProcessor {
  constructor({processorOptions}) {
    super()
    const mixer = new WebAssembly.Instance(processorOptions).exports
    mixer.init(sampleRate)
    this.mixer = mixer
    this.buffer = new Float32Array(mixer.memory.buffer, mixer.block(0), 1024)
    this.nextUpdate = 0
    this.port.onmessage = ({data: {playing, speed, volume, pad}}) => {
      mixer.controls(+playing, speed, volume)
      if (pad !== undefined) mixer.trigger(pad)
    }
  }

  process(_, outputs) {
    const channel = outputs[0][0]
    for (let offset = 0; offset < channel.length; offset += this.buffer.length) {
      const count = Math.min(channel.length - offset, this.buffer.length)
      this.mixer.block(count)
      for (let i = 0; i < count; i++) channel[offset + i] = this.buffer[i]
    }
    if (currentFrame >= this.nextUpdate) {
      this.port.postMessage(this.mixer.phase())
      this.nextUpdate = currentFrame + sampleRate / 60
    }
    return true
  }
}
registerProcessor('breakbeat', Breakbeat)
