PLATFORM := $(shell uname -s)
DESKTOP := $(if $(filter Darwin,$(PLATFORM)),mac,linux)
ZIG ?= $(if $(wildcard node_modules/.bin/zig),node_modules/.bin/zig,zig)
UI = sampler/index.html sampler/style.css sampler/ui.js sampler/pack.mjs $(wildcard assets/banana/*.png) assets/font/dogicapixel.ttf
MIXER = sampler/mixer.c sampler/mixer.h build/samples.h
APP = dist/Yeah-Wooh.app/Contents
CFLAGS = -std=c11 -Wall -Wextra -Werror -O3 -Ibuild
LINUX_LIBS = gtk+-3.0 webkit2gtk-4.1 sdl2

.PHONY: all web mac linux test lint package screenshots
all: web $(DESKTOP)
web: dist/index.html
mac: $(APP)/MacOS/Yeah-Wooh
linux: dist/yeah-wooh

build/samples.h: sampler/pack.mjs $(wildcard assets/sample/*.mp3)
	mkdir -p build
	node sampler/pack.mjs samples

build/mixer.wasm: $(MIXER) Makefile
	$(ZIG) cc -target wasm32-freestanding -O3 -nostdlib -Ibuild sampler/mixer.c \
		-Wl,--no-entry,--export=init,--export=controls,--export=trigger,--export=phase,--export=block -o $@

dist/index.html: $(UI) sampler/web.js sampler/worklet.js build/mixer.wasm
	mkdir -p dist
	node sampler/pack.mjs $@

build/desktop.html: $(UI) sampler/desktop.js build/samples.h
	node sampler/pack.mjs $@

build/desktop.h: build/desktop.html
	node -e 'console.log("static const char desktop_html[] = " + JSON.stringify(require("fs").readFileSync("$<", "utf8")) + ";")' > $@

dist/yeah-wooh: sampler/linux.c build/desktop.h $(MIXER) Makefile
	mkdir -p dist
	clang $(CFLAGS) -Wl,--as-needed sampler/linux.c sampler/mixer.c $$(pkg-config --cflags --libs $(LINUX_LIBS)) -o $@

$(APP)/MacOS/Yeah-Wooh: build/desktop.html $(MIXER) sampler/mac.m sampler/Info.plist build/banana.icns Makefile
	mkdir -p $(APP)/MacOS $(APP)/Resources
	cp build/desktop.html build/banana.icns $(APP)/Resources/
	cp sampler/Info.plist $(APP)/
	clang $(CFLAGS) -mmacosx-version-min=14 -arch arm64 -arch x86_64 -fobjc-arc \
		-framework Cocoa -framework WebKit -framework AVFoundation sampler/mac.m sampler/mixer.c -o $@
	codesign --force --sign - dist/Yeah-Wooh.app

build/banana.icns: assets/banana/banana_2.png Makefile
	mkdir -p build/banana.iconset
	magick $< -sample x850 build/sprite.png
	magick -size 1024x1024 xc:none -fill '#ff754a' -draw 'roundrectangle 58,58 966,966 202,202' \
		build/sprite.png -gravity center -composite build/icon.png
	for n in 16 32 128 256 512; do \
		magick build/icon.png -resize $$n build/banana.iconset/icon_$$n'x'$$n.png; \
		magick build/icon.png -resize $$((2*n)) build/banana.iconset/icon_$$n'x'$$n@2x.png; \
	done
	iconutil -c icns build/banana.iconset -o $@

test: web
	clang $(CFLAGS) sampler/test.c sampler/mixer.c -o build/test
	build/test
	node sampler/test.mjs

lint: all
	clang $(CFLAGS) -fsyntax-only sampler/mixer.c sampler/test.c
	npm run lint
	shellcheck scripts/*.sh
	actionlint

package: all
	bash scripts/package.sh

screenshots: web
	npm run screenshots
