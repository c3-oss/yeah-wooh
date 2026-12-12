#include "mixer.h"
#include "samples.h"

typedef struct {
    const short *pcm;
    int length;
    double position;
} Voice;

enum { POLYPHONY = 16 };
static Voice voices[POLYPHONY];
static double cursor, speed, target, ratio, slew;
static float gain, level, gate, fade;
static int running;

void init(double sample_rate) {
    ratio = 44100.0 / sample_rate;
    slew = 1.0 / (0.012 * sample_rate);
    fade = 1.0 / (0.004 * sample_rate);
    speed = target = 1;
    cursor = gain = gate = running = 0;
    for (int i = 0; i < POLYPHONY; ++i) voices[i].length = 0;
}

void controls(int playing, int speed_percent, int volume_percent) {
    running = playing;
    target = speed_percent * 0.01;
    if (gate == 0) speed = target;
    level = volume_percent * 0.01f;
}

void trigger(int pad) {
    for (int i = 0; i < POLYPHONY; ++i) {
        if (voices[i].length) continue;
        voices[i] = pad ? (Voice){wooh, WOOH_LENGTH, 0} : (Voice){yeah, YEAH_LENGTH, 0};
        return;
    }
}

float phase(void) {
    return cursor / AMEN_LENGTH;
}

// Four-point cubic interpolation. The PCM arrays include guard samples at both ends.
static inline float read_pcm(const short *pcm, double position) {
    int i = (int)position;
    float t = position - i;
    float a = pcm[i], b = pcm[i+1], c = pcm[i+2], d = pcm[i+3];
    return (b + 0.5f*t*((c-a) + t*((2*a-5*b+4*c-d) + t*(3*(b-c)+d-a)))) / 32768;
}

static inline float limit(float x) {
    float peak = __builtin_fabsf(x);
    if (peak <= 0.8f) return x;
    float excess = peak - 0.8f;
    return __builtin_copysignf(0.8f + excess / (1 + 5 * excess), x);
}

void render(float *out, int frames) {
    for (int i = 0; i < frames; ++i) {
        gain += (level - gain) * slew;
        if (!running && gate == 0) {
            out[i] = 0;
            continue;
        }
        gate += running ? fade : -fade;
        if (gate > 1) gate = 1;
        if (gate < 0) gate = 0;
        speed += (target - speed) * slew;
        double step = speed * ratio;
        float mix = read_pcm(amen, cursor);
        cursor += step;
        if (cursor >= AMEN_LENGTH) cursor -= AMEN_LENGTH;
        for (int j = 0; j < POLYPHONY; ++j) {
            Voice *v = &voices[j];
            if (!v->length) continue;
            mix += 1.45f * read_pcm(v->pcm, v->position);
            v->position += step;
            if (v->position >= v->length) v->length = 0;
        }
        out[i] = limit(mix * gain * gate);
    }
}

#ifdef __wasm__
float *block(int frames) {
    static float buffer[1024];
    if (frames > 1024) return 0;
    render(buffer, frames);
    return buffer;
}
#endif
