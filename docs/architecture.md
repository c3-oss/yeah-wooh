# Audio and animation

[Documentation index](README.md)

The drum loop is eight beats long. Each beat contains one complete eight-frame
dance. The audio cursor drives the playhead, beat lights and banana, so the
screen can skip a frame without losing its place in the bar.

![The Yeah! pad at 143 BPM](images/yeah.png)

## Signal path

1. At build time, FFmpeg decodes the three recordings to mono, 44.1 kHz,
   signed 16-bit PCM. The packer trims the quiet lead-in on each voice, fades
   the sample edges and adds guard samples for interpolation.
2. The [mixer](../sampler/mixer.c) advances a fractional cursor by the speed
   multiplier times the ratio of source rate to output rate. A four-point
   cubic interpolator reads each waveform at that position.
3. Speed converges to the target with a 12 ms time constant. The loop wraps
   at its exact sample count. Up to 16 overlapping voices share the same
   playback rate, so pitch and tempo move together.
4. A short gain envelope smooths play and pause. A soft limiter controls peaks
   when the pads overlap. The UI reads the normalized loop position.

## Platform adapters

| Host | Controls and audio | Display |
| --- | --- | --- |
| Browser | A message port sends control changes to an AudioWorklet that renders WebAssembly blocks. | The worklet posts the loop phase to the page. |
| macOS | WebKit sends controls to the host. The AVAudioSourceNode callback reads the atomic controls and renders PCM. | A timer forwards the latest phase to WebKit. |
| Linux | WebKitGTK forwards controls to SDL2. The host locks the device briefly for control changes. | GTK reads the atomic phase from the audio callback. |

## One interface

<p align="center">
  <img src="images/wooh.png" width="360" alt="The mobile layout playing Wooh! at 156 BPM">
</p>

The same HTML, CSS and JavaScript serve all three hosts. The mobile layout
gives Tempo its own row. Pad hits start on pointer down, so two fingers can
play the samples together.

The [Dancing Banana](https://trymstene.com/dancing-banana-gif-meme/) frames
preserve the original 500 × 500 transparent artwork. The display uses nearest
pixel scaling. Frame 2 supplies the opening pose and the desktop icons.
