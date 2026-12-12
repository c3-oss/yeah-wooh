[![Lint][lint-shield]][lint-url]
[![Test][test-shield]][test-url]
[![Release][release-shield]][release-url]

# `yeah-wooh`

> a pocket sampler for the Amen Break, two vocal hits and one dancing banana

![Platforms](https://img.shields.io/badge/macOS%20%C2%B7%20Linux%20%C2%B7%20Web-302a44)

**[Play in your browser](https://c3-oss.github.io/yeah-wooh/)** · Press **Space** or tap **Play** to start the audio.

<p align="center">
  <a href="https://c3-oss.github.io/yeah-wooh/">
    <img src="docs/images/sampler.png" width="820" alt="Open Yeah! Wooh! and play the Amen Break at 130 BPM">
  </a>
</p>

Tap **Q** on the first beat and **W** on the next.
Hold **↑** while the loop plays. The drums and voices rise in pitch together,
and the banana keeps dancing right through the tempo change.

[lint-shield]: https://img.shields.io/github/actions/workflow/status/c3-oss/yeah-wooh/lint.yml?label=lint&logo=github&style=flat-square
[lint-url]: https://github.com/c3-oss/yeah-wooh/actions/workflows/lint.yml
[test-shield]: https://img.shields.io/github/actions/workflow/status/c3-oss/yeah-wooh/test.yml?label=test&logo=github&style=flat-square
[test-url]: https://github.com/c3-oss/yeah-wooh/actions/workflows/test.yml
[release-shield]: https://img.shields.io/github/actions/workflow/status/c3-oss/yeah-wooh/release.yml?label=release&logo=github&style=flat-square
[release-url]: https://github.com/c3-oss/yeah-wooh/actions/workflows/release.yml


## Get the sampler

Get a build from [GitHub Releases](https://github.com/c3-oss/yeah-wooh/releases)
or download an artifact from a [successful test run](https://github.com/c3-oss/yeah-wooh/actions/workflows/test.yml).
Unzip the artifact first if you downloaded it from Actions.

| Platform | Package | Start playing |
| --- | --- | --- |
| Web | `web.zip` | Extract and open `index.html` in Chrome. Everything runs offline. |
| macOS 14+ | `darwin_universal.zip` | Extract and open `Yeah-Wooh.app` on Apple silicon or Intel. |
| Ubuntu 24.04 | `linux_amd64.deb` or `linux_arm64.deb` | Install with APT and launch **Yeah! Wooh!** from the app menu. |
| Linux archive | `linux_amd64.tar.gz` or `linux_arm64.tar.gz` | Install the [runtime libraries](docs/build.md#linux), extract and run `./yeah-wooh`. |

The macOS app uses an ad hoc signature. Gatekeeper may block downloaded copies.
The [build guide](docs/build.md) covers local builds and installation.


## Play

| Keyboard | On screen | What happens |
| --- | --- | --- |
| Space | Play / Pause | Start the loop or resume from the same position. |
| Q / W | Yeah! / Wooh! | Fire either sample, stack hits or play both together. |
| ↑ / ↓ | + / − | Change speed in 0.10× steps. Drag Tempo for finer control. |
| 0 | BPM display | Return to 130 BPM. |
| M | Speaker | Mute or restore the previous volume. |

<p align="center">
  <img src="docs/images/loop.gif" width="668" alt="The playhead and eight dance poses moving in sync with the eight-beat loop">
</p>


## Under the hood

The sampler grew out of a 2024 desktop experiment. A single C mixer now drives
the native apps and a WebAssembly audio worklet. It reads between samples and
smooths speed changes over time, so even a jump from 91 to 221 BPM keeps your
place in the break.

[Build and install](docs/build.md) · [Audio and animation](docs/architecture.md) · [Development and releases](docs/development.md)


## Documentation map

[Documentation index](docs/README.md)

- [Build and install](docs/build.md)
- [Audio and animation](docs/architecture.md)
- [Development and releases](docs/development.md)


## Music credits

- **Drum loop** — Gregory Coleman played the [Amen break](https://www.reasonstudios.com/news/post/jungle-101-the-beat)
  on **The Winstons**’ 1969 recording of “Amen, Brother.”
- **Vocal pads** — **Bobby Byrd** shouts “Yeah!” (Q) and **James Brown**
  shouts “Woo!” (W) on **Lyn Collins**’ 1972 single
  [“Think (About It)”](https://splice.com/blog/one-shots-lyn-collins/).
  Brown also wrote and produced the song.


## Artwork, type and licensing

The original code and documentation use [CC0 1.0](LICENSE).
The [Dancing Banana](https://trymstene.com/dancing-banana-gif-meme/) is by Trym Stene.
[Dogica Pixel](assets/font/OFL.txt) is by Roberto Mocci.
See [NOTICE](NOTICE) for recording credits and asset terms.

[![License][cc-shield]][cc-url]

[cc-shield]: .github/assets/cc-0.svg
[cc-url]: https://creativecommons.org/publicdomain/zero/1.0/
