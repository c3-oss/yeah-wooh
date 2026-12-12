# Build and install

[Documentation index](README.md)

Use Node.js 24 with npm. The commands below run from the repository root.
The build embeds the font, eight dance frames and three audio samples.
Once built, each app runs offline.

## Linux

The Linux app uses GTK 3 and WebKitGTK 4.1 for the window and SDL2 for audio.
Ubuntu 24.04 builds run on AMD64 and ARM64. Check your architecture with
`dpkg --print-architecture`.

![Linux ARM64 running at 143 BPM under Xvfb](images/linux.png)

### Install a package

Run the following from the directory containing the downloaded Debian package.

```sh
sudo apt install ./yeah-wooh_*_linux_"$(dpkg --print-architecture)".deb
yeah-wooh
```

For the tarball, install the shared libraries and run the executable directly.

```sh
sudo apt install libgtk-3-0t64 libwebkit2gtk-4.1-0 libsdl2-2.0-0
tar -xzf yeah-wooh_*_linux_"$(dpkg --print-architecture)".tar.gz
./yeah-wooh_*_linux_"$(dpkg --print-architecture)"/yeah-wooh
```

### Compile locally

```sh
sudo apt update
sudo apt install clang make pkg-config ffmpeg libgtk-3-dev libwebkit2gtk-4.1-dev libsdl2-dev
make linux
./dist/yeah-wooh
```

The target follows the host CPU. Run these commands on each architecture for
native builds. The [test matrix](../.github/workflows/test.yml) runs both on
GitHub-hosted Ubuntu machines.

## macOS

Use macOS 14 or newer with Xcode Command Line Tools and Homebrew.

```sh
brew install node@24 ffmpeg imagemagick
export PATH="$(brew --prefix node@24)/bin:$PATH"
make mac
open dist/Yeah-Wooh.app
```

Clang builds both Intel and Apple silicon slices. The bundle includes the
desktop interface and icon, and the build signs it locally.

## Web

With Make, FFmpeg and Node.js installed, run the following.

```sh
npm ci
make web
```

Open `dist/index.html` in Chrome or serve it over HTTPS. The file contains
the WebAssembly module, audio worklet and assets. The locked npm dependencies
provide Zig for the WebAssembly build. To select an installed compiler, use
`make web ZIG=/path/to/zig`.

## Packages

On Ubuntu, install `dpkg-dev`, `desktop-file-utils` and `zip` for packaging.
On macOS, the build uses the system archive tools.

```sh
npm ci
make package
```

Find the web archive and the host platform's packages under `dist/packages/`.
The Debian package includes the desktop entry, icon and library dependencies
derived from the executable. The tarball contains the same executable and credits.
