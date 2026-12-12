# Development and releases

[Documentation index](README.md)

Start with the [build dependencies](build.md) for your platform and Node.js 24.
Write code, documentation and commit messages in US English. Use
[Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) and keep
each commit focused on one change.

## Local checks

Install actionlint and ShellCheck on your PATH. Then run the following.

```sh
npm ci
npx playwright install --only-shell chromium
make lint
make test
npm test
```

On Linux, use `npx playwright install --with-deps --only-shell chromium` to
install the browser's system libraries as well.

- `make lint` builds the host app and web page with compiler warnings treated
  as errors. It checks the JavaScript, CSS, bundled HTML, Markdown, shell and workflows.
- `make test` exercises the mixer at 44.1 and 48 kHz, including loop boundaries,
  pause, resume, rapid speed changes and overlapping samples. It compares
  384,000 output samples from the native and WebAssembly builds. Both builds
  use the same decoded PCM.
- `npm test` opens the standalone page in Chromium and tests keyboard, touch,
  tempo bounds, pause, resume and mute with offline assets.

## Screenshots

`make screenshots` captures the live interface at fixed playback positions
and encodes one full loop as a GIF with FFmpeg. The images go to `docs/images/`.

To capture the Linux window and check that the playhead advances and pauses,
run the following on Ubuntu.

```sh
sudo apt install xvfb xauth xdotool x11-apps dbus-x11 fonts-dejavu-core
make linux
dbus-run-session -- xvfb-run -a bash scripts/linux-smoke.sh
cp build/linux.png docs/images/linux.png
```

The smoke test uses the SDL dummy audio driver. Listening on a real device
remains useful for checking output latency, volume and clicks during tempo changes.

## GitHub Pages

The Lint and Test workflows run on pull requests and pushes to `master`.
The Test workflow uploads packages for each platform. Artifacts remain available
for seven days.

After Test succeeds on the latest push to `master`, the [Pages workflow](../.github/workflows/pages.yml)
publishes the tested web package at [c3-oss.github.io/yeah-wooh](https://c3-oss.github.io/yeah-wooh/).
The site serves the standalone HTML, [credits](https://c3-oss.github.io/yeah-wooh/NOTICE.txt)
and license files over HTTPS. Click **Play** or press **Space** to start the audio.

## Release process

1. Set the same semantic version in `package.json` and the macOS
   `CFBundleShortVersionString`. Refresh the lockfile with `npm install --package-lock-only`.
2. Run Release manually on the candidate commit. This runs the checks, collects
   six packages and produces a preview artifact with SHA-256 checksums.
3. Verify the unpacked bundle with `sha256sum --check checksums.txt` on Linux
   or `shasum -a 256 -c checksums.txt` on macOS.
4. Push a matching tag in the form `vX.Y.Z` to publish. The tag triggers fresh
   checks and the release job publishes the verified files and generated notes.

Only the publishing job has write access to repository contents.
