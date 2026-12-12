#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>
#import <AVFoundation/AVFoundation.h>
#include <stdatomic.h>
#include "mixer.h"

static atomic_int playing, speedPercent, volumePercent, hits[2];
static _Atomic float loopPhase;

static int supplyAudio(BOOL *silent, const AudioTimeStamp *time, AVAudioFrameCount count,
                       AudioBufferList *output) {
    (void)time;
    *silent = NO;
    controls(playing, speedPercent, volumePercent);
    for (int pad = 0; pad < 2; ++pad) {
        int n = atomic_exchange(&hits[pad], 0);
        for (int i = 0; i < n; ++i) trigger(pad);
    }
    render(output->mBuffers[0].mData, count);
    loopPhase = phase();
    return noErr;
}

@interface Sampler : NSObject <NSApplicationDelegate, WKScriptMessageHandler>
@end

@implementation Sampler {
    NSWindow *window;
    WKWebView *view;
    AVAudioEngine *engine;
    NSTimer *timer;
    BOOL updating;
}

- (void)applicationDidFinishLaunching:(NSNotification *)notification {
    NSMenu *menu = [NSMenu new];
    NSMenu *app = [NSMenu new];
    NSMenuItem *item = [NSMenuItem new];
    item.submenu = app;
    [menu addItem:item];
    [app addItemWithTitle:@"Minimize" action:@selector(performMiniaturize:) keyEquivalent:@"m"];
    [app addItemWithTitle:@"Close" action:@selector(performClose:) keyEquivalent:@"w"];
    [app addItemWithTitle:@"Quit Yeah! Wooh!" action:@selector(terminate:) keyEquivalent:@"q"];
    NSApp.mainMenu = menu;

    WKWebViewConfiguration *config = [WKWebViewConfiguration new];
    [config.userContentController addScriptMessageHandler:self name:@"audio"];
    view = [[WKWebView alloc] initWithFrame:NSZeroRect configuration:config];
    window = [[NSWindow alloc] initWithContentRect:NSMakeRect(0, 0, 850, 760)
        styleMask:NSWindowStyleMaskTitled | NSWindowStyleMaskClosable |
                  NSWindowStyleMaskMiniaturizable | NSWindowStyleMaskResizable
        backing:NSBackingStoreBuffered defer:NO];
    window.title = @"Yeah! Wooh!";
    window.contentMinSize = NSMakeSize(370, 560);
    window.contentView = view;
    window.releasedWhenClosed = NO;
    [window center];
    [window makeKeyAndOrderFront:nil];
    [window makeFirstResponder:view];
    NSURL *url = [NSBundle.mainBundle URLForResource:@"desktop" withExtension:@"html"];
    [view loadFileURL:url allowingReadAccessToURL:url];
    [NSApp activateIgnoringOtherApps:YES];
    [self prepareAudio];
}

- (void)prepareAudio {
    init(44100);
    engine = [AVAudioEngine new];
    AVAudioFormat *format = [[AVAudioFormat alloc] initStandardFormatWithSampleRate:44100 channels:1];
    AVAudioSourceNode *source = [[AVAudioSourceNode alloc] initWithFormat:format
        renderBlock:^OSStatus(BOOL *silent, const AudioTimeStamp *time, AVAudioFrameCount count,
                              AudioBufferList *output) {
            return supplyAudio(silent, time, count, output);
        }];
    [engine attachNode:source];
#if __MAC_OS_X_VERSION_MAX_ALLOWED >= 270000
    if (@available(macOS 27.0, *)) {
        NSError *error = nil;
        if (![engine connect:source to:engine.mainMixerNode format:format error:&error]) {
            NSLog(@"%@", error);
            engine = nil;
            return;
        }
    } else
#endif
    {
        [engine connect:source to:engine.mainMixerNode format:format];
    }
    [engine prepare];
}

- (void)userContentController:(WKUserContentController *)controller
      didReceiveScriptMessage:(WKScriptMessage *)message {
    NSDictionary *data = message.body;
    speedPercent = [data[@"speed"] intValue];
    volumePercent = [data[@"volume"] intValue];
    playing = [data[@"playing"] boolValue];
    if (data[@"pad"]) atomic_fetch_add(&hits[[data[@"pad"] boolValue] ? 1 : 0], 1);
    if (!playing) {
        if (engine.running) {
            dispatch_after(dispatch_time(DISPATCH_TIME_NOW, 120 * NSEC_PER_MSEC),
                           dispatch_get_main_queue(), ^{
                if (playing) return;
                [self->engine pause];
                [self->timer invalidate];
                self->timer = nil;
                [self refresh];
            });
        }
        return;
    }
    if (!engine) [self prepareAudio];
    if (engine.running) return;
    NSError *error = nil;
    if (![engine startAndReturnError:&error]) {
        NSLog(@"%@", error);
        [view evaluateJavaScript:@"audioError('Core Audio')" completionHandler:nil];
        return;
    }
    [timer invalidate];
    timer = [NSTimer scheduledTimerWithTimeInterval:1.0/60 target:self selector:@selector(refresh)
                                          userInfo:nil repeats:YES];
}

- (void)refresh {
    if (updating) return;
    updating = YES;
    NSString *js = [NSString stringWithFormat:@"displayPhase(%.8f)", (float)loopPhase];
    [view evaluateJavaScript:js completionHandler:^(__unused id result, __unused NSError *error) {
        self->updating = NO;
    }];
}

- (BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication *)sender {
    return YES;
}
@end

int main(void) {
    @autoreleasepool {
        NSApplication *app = NSApplication.sharedApplication;
        __attribute__((objc_precise_lifetime)) Sampler *delegate = [Sampler new];
        app.delegate = delegate;
        [app run];
    }
    return 0;
}
