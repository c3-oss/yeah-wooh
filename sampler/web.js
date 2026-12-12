const binary = Uint8Array.from(atob('{{WASM}}'), c => c.charCodeAt(0))
const compiled = WebAssembly.compile(binary)
let context, nodeReady, suspendTimer

async function connect(ctx) {
  await ctx.audioWorklet.addModule('data:text/javascript;base64,' + '{{WORKLET}}')
  const node = new AudioWorkletNode(ctx, 'breakbeat', {
    numberOfInputs: 0, outputChannelCount: [1], processorOptions: await compiled
  })
  node.port.onmessage = e => displayPhase(e.data)
  node.onprocessorerror = audioError
  node.connect(ctx.destination)
  return node
}

async function send(state) {
  if (!state.playing && !context) return
  try {
    if (!context) {
      context = new AudioContext({latencyHint: 'interactive'})
      nodeReady = connect(context)
    }
    clearTimeout(suspendTimer)
    if (state.playing) {
      if (context.state !== 'running') context.resume().catch(audioError)
    } else {
      suspendTimer = setTimeout(() => context.suspend(), 120)
    }
    const node = await nodeReady
    node.port.postMessage(state)
  } catch (error) {
    audioError(error)
  }
}
