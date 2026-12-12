#pragma once

void init(double sample_rate);
void controls(int playing, int speed_percent, int volume_percent);
void trigger(int pad);
float phase(void);
void render(float *out, int frames);
