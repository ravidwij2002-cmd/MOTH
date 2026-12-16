#include "../firmware/MothDesk/Pet.h"
#include <cassert>
#include <cstring>
#include <cstdio>
int main() {
  Reading s;
  auto check=[&](const char* wanted){assert(!strcmp(expression(s),wanted));};
  check("FAULT"); s.valid=true; check("MOVING");
  s.imu[2]=1; check("IDLE"); s.imu[4]=16; check("MOVING"); s.imu[4]=0;
  s.imu[2]=-1; check("TILT"); s.imu[2]=1; s.down=101; check("RAISED");
  s.down=80; s.front=299; check("BLINK"); s.front=300; s.card=0; check("GREET");
  s.card=-1; check("LEFT"); s.card=.6; check("RIGHT"); s.card=4; check("FAULT");
  s.card=2; check("IDLE"); s.front=-2; check("FAULT");
  uint8_t pix[200]={};
  assert(redCard(pix,10,10)==2);
  pix[0]=248;assert(redCard(pix,10,10)==2);
  pix[20]=248;assert(redCard(pix,10,10)==-1);
  pix[18]=pix[38]=248;assert(redCard(pix,10,10)==0);
  pix[0]=pix[20]=0;assert(redCard(pix,10,10)==1);
  pix[18]=pix[38]=0; pix[19]=pix[39]=31;assert(redCard(pix,10,10)==2);
  puts("19 C++ checks passed");
}
