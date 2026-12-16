#include "../firmware/MothDesk/Cues.h"
#include <cassert>
#include <cstdio>
int main(){
 Cues model;Reading s;s.valid=true;
 auto orient=[&](float x,float y){s.imu[0]=x;s.imu[1]=y;s.imu[2]=sqrtf(1-x*x-y*y);};
 auto teach=[&](int i,float x,float y){orient(x,y);model.command('0'+i);for(int n=0;n<8;n++)model.tick(s);};
 teach(0,0,0);assert(model.mask==1);
 teach(1,.01,0);assert(model.mask==1 && !strcmp(model.status,"TOO_CLOSE"));
 teach(1,-.28,0);teach(2,.28,0);teach(3,0,.28);assert(model.mask==15);
 orient(0,.29);assert(model.tick(s)==3);
 orient(.27,0);assert(model.tick(s)==2);
 orient(-.27,0);assert(model.tick(s)==1);
 orient(0,0);assert(model.tick(s)==0);
 orient(0,-.3);assert(model.tick(s)==-1);
 model.command('0');model.tick(s);orient(0,0);model.tick(s);assert(!strcmp(model.status,"UNSTEADY"));
 s.imu[5]=20;assert(model.tick(s)==-1);s.imu[5]=0;s.valid=false;assert(model.tick(s)==-1);
 assert(eyeBits("FAULT",3)==0 && eyeBits("BLINK",2)==0);
 assert(eyeBits("LEFT",2)==1 && eyeBits("RIGHT",1)==2 && eyeBits("GREET",1)==3);
 assert(eyeBits("IDLE",2)==2 && eyeBits("IDLE",-1)==0);
 model.command('x');assert(!model.mask);
 puts("Pose classification, rejection, reset and LED priority passed.");
}
