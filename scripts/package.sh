#!/usr/bin/env bash
set -euo pipefail
umask 022

version=$(node -p 'require("./package.json").version')
prefix="yeah-wooh_${version}"
out="$PWD/dist/packages"
mkdir -p "$out"
stage=$(mktemp -d "$PWD/build/bundle.XXXXXX")
trap 'rm -r "$stage"' EXIT
credits=(LICENSE NOTICE assets/font/OFL.txt)

zip -qj "$stage/web.zip" dist/index.html "${credits[@]}"
mv "$stage/web.zip" "$out/${prefix}_web.zip"

case $(uname -s) in
  Darwin)
    app=dist/Yeah-Wooh.app
    arches=$(lipo -archs "$app/Contents/MacOS/Yeah-Wooh")
    [[ "$arches" == *arm64* && "$arches" == *x86_64* ]]
    codesign --verify --strict "$app"
    test "$(plutil -extract CFBundleShortVersionString raw "$app/Contents/Info.plist")" = "$version"
    mkdir "$stage/mac"
    ditto "$app" "$stage/mac/Yeah-Wooh.app"
    cp "${credits[@]}" "$stage/mac/"
    ditto -c -k --norsrc "$stage/mac" "$out/${prefix}_darwin_universal.zip"
    ;;
  Linux)
    arch=$(dpkg --print-architecture)
    case "$arch" in amd64|arm64) ;; *) echo "Unsupported architecture: $arch" >&2; exit 1;; esac
    name="${prefix}_linux_${arch}"
    mkdir "$stage/$name"
    cp dist/yeah-wooh "${credits[@]}" "$stage/$name/"
    tar -C "$stage" -czf "$out/$name.tar.gz" "$name"

    root="$stage/deb"
    install -Dm755 dist/yeah-wooh "$root/usr/bin/yeah-wooh"
    install -Dm644 packaging/yeah-wooh.desktop "$root/usr/share/applications/yeah-wooh.desktop"
    desktop-file-validate "$root/usr/share/applications/yeah-wooh.desktop"
    icon="$root/usr/share/icons/hicolor/256x256/apps"
    mkdir -p "$icon" "$root/DEBIAN" "$stage/debian"
    ffmpeg -loglevel error -i assets/banana/banana_2.png -vf scale=256:256:flags=neighbor \
      -frames:v 1 "$icon/yeah-wooh.png"
    install -Dm644 -t "$root/usr/share/doc/yeah-wooh" "${credits[@]}"
    cat > "$stage/debian/control" <<CONTROL
Source: yeah-wooh
Section: sound
Priority: optional
Maintainer: C3 OSS <12755789+upsetbit@users.noreply.github.com>

Package: yeah-wooh
Architecture: $arch
Description: Play a breakbeat and trigger vocal samples
CONTROL
    deps=$(cd "$stage" && dpkg-shlibdeps -O deb/usr/bin/yeah-wooh)
    cat > "$root/DEBIAN/control" <<CONTROL
Package: yeah-wooh
Version: $version
Architecture: $arch
Section: sound
Priority: optional
Maintainer: C3 OSS <12755789+upsetbit@users.noreply.github.com>
Homepage: https://github.com/c3-oss/yeah-wooh
Depends: ${deps#shlibs:Depends=}
Description: Play a breakbeat and trigger vocal samples
CONTROL
    dpkg-deb --root-owner-group --build "$root" "$out/$name.deb"
    ;;
esac
