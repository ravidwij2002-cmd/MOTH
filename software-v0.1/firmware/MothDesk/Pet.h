#pragma once
#include <stdint.h>
#include <math.h>

// Physical measurements for a stationary desk prototype only.
// IMU in g and degrees/s. Ranges in mm. -1 = absent, -2 = read error.
// Card x in [-1,1], 2 = no red, 3 = camera absent, 4 = error.
struct Reading {
  bool valid = false;
  float imu[6] = {};
  int front = -1, down = -1;
  float card = 3;
};

inline float magnitude(const float *v) {
  return sqrtf(v[0]*v[0]+v[1]*v[1]+v[2]*v[2]);
}
inline const char* expression(const Reading &s) {
  if (!s.valid || s.front < -1 || s.down < -1 || s.card == 4) return "FAULT";
  const float g = magnitude(s.imu);
  if (!isfinite(g) || !isfinite(magnitude(s.imu+3))) return "FAULT";
  if (g < .85f || g > 1.15f || magnitude(s.imu+3)>15) return "MOVING";
  // Positive Z faces up. The static tilt estimate is unreliable in motion.
  if (s.imu[2] < .9063078f*g) return "TILT";
  if (s.down > 100) return "RAISED";
  if (s.front >= 0 && s.front < 300) return "BLINK";
  if (s.card == 3 || s.card == 2) return "IDLE";
  if (!isfinite(s.card) || fabsf(s.card)>1) return "FAULT";
  return fabsf(s.card)<.2f ? "GREET" : (s.card<0 ? "LEFT" : "RIGHT");
}

// RGB565 in camera byte order, high byte first. Returns the mean red
// column mapped to [-1,1]. One red object and a neutral background assumed.
inline float redCard(const uint8_t* buf, unsigned w, unsigned h) {
  if (!buf || w<2 || !h || w>320 || h>240) return 4;
  uint32_t count=0, sum=0;
  for (unsigned y=0;y<h;y++) {
    for (unsigned x=0;x<w;x++){
      const unsigned hi=*buf++, lo=*buf++;
      const unsigned r=hi & 248, g=((hi & 7)<<5) | ((lo & 224)>>3), b=(lo & 31)<<3;
      if (r>135 && 100*r>165*g && 100*r>165*b) {count++; sum+=x;}
    }
  }
  if (count*1000u < 15u*w*h) return 2;
  return 2.f*sum/(count*(w-1))-1.f;
}
