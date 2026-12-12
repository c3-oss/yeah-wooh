#include "mixer.h"
#include <assert.h>
#include <math.h>
#include <stdio.h>

static void sweep(int sample_rate) {
    const double length = 162831;
    const double ratio = 44100.0 / sample_rate;
    double speed = 0.7, expected = 0;
    float out[128];
    init(sample_rate);
    int wraps = 0;
    for (int block = 0; block < 5000; ++block) {
        int percent = block % 52 < 26 ? 70 : 170;
        controls(1, percent, 100);
        render(out, 128);
        double energy = 0;
        for (int i = 0; i < 128; ++i) {
            speed += (percent * 0.01 - speed) / (0.012 * sample_rate);
            expected += speed * ratio;
            if (expected >= length) {
                expected -= length;
                ++wraps;
                assert(fabs(out[i]) < 0.005);
            }
            energy += out[i] * out[i];
        }
        assert(fabs(phase() - expected / length) < 1e-6);
        assert(energy > 0);
    }
    assert(wraps >= 2);
    controls(0, 100, 90);
    for (int i = 0; i < 6; ++i) render(out, 128);
    float paused = phase();
    render(out, 128);
    assert(phase() == paused);
    for (int i = 0; i < 128; ++i) assert(out[i] == 0);
    controls(1, 100, 90);
    render(out, 128);
    assert(fabs(phase() - paused - 128 * ratio / length) < 1e-6);
}

int main(void) {
    sweep(44100);
    sweep(48000);
    FILE *reference = fopen("build/native.f32", "wb");
    assert(reference);
    init(48000);
    for (int block = 0; block < 3000; ++block) {
        float out[128];
        controls(1, 70 + block % 101, 100);
        if (!(block % 40)) trigger((block / 40) % 2);
        render(out, 128);
        assert(fwrite(out, sizeof(float), 128, reference) == 128);
    }
    fclose(reference);
}
