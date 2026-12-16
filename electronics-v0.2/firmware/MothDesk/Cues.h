#pragma once
#include "Pet.h"
#include <string.h>

// A tiny supervised classifier for STATIC poses, not a dynamic gesture recognizer.
// One normalized gravity-vector centroid per taught class. Training lives in RAM.
struct Pose {
  float v[3] = {};
  void set(const float *a) {
    const float g=magnitude(a);
    for(int k=0;k<3;k++) v[k]=a[k]/g;
  }
  float dist2(const Pose& b) const {
    float sum=0;
    for(int k=0;k<3;k++) { const float d=v[k]-b.v[k]; sum+=d*d; }
    return sum;
  }
};
struct Cues {
  Pose centers[4], first;
  float sum[3]={};
  unsigned mask=0;
  int slot=-1, count=0;
  const char *status="EMPTY";
  void command(char c) {
    if(c=='x'){mask=0;slot=-1;status="EMPTY";return;}
    if(c<'0'||c>'3') return;
    slot=c-'0';count=0;
    for(float &v:sum)v=0;
    status="SAMPLING";
  }
  int tick(const Reading& s) {
    const float g=magnitude(s.imu),w=magnitude(s.imu+3);
    const bool good=s.valid && s.card!=4 && s.front!=-2 && s.down!=-2 &&
      g>.94f && g<1.06f && w<6 && s.imu[2]>.90631f*g;
    if(!good) {
      if(slot>=0){status="UNSTEADY";slot=-1;}
      return -1;
    }
    Pose p;p.set(s.imu);
    if(slot>=0){
      if(!count)first=p;
      if(p.dist2(first)>.0025f){status="UNSTEADY";slot=-1;return -1;}
      for(int k=0;k<3;k++)sum[k]+=p.v[k];
      if(++count==8){
        Pose center;center.set(sum);
        for(int i=0;i<4;i++)if(i!=slot && (mask&(1u<<i)) && center.dist2(centers[i])<.0324f){
          status="TOO_CLOSE";slot=-1;return -1;
        }
        centers[slot]=center;mask|=1u<<slot;slot=-1;status="SAVED";
      }
      return -1;
    }
    if(mask!=15)return -1;
    int which=-1;float best=.0121f; // about 6.3 degrees
    for(int i=0;i<4;i++){
      const float d=p.dist2(centers[i]);
      if(d<best){best=d;which=i;}
    }
    return which;
  }
};
// Bit 0 = viewer's left light. Bit 1 = viewer's right light.
// Desk feedback only. A non-idle sensor decision overrides a taught pose.
inline int eyeBits(const char *pet,int cue) {
  if(!strcmp(pet,"LEFT"))return 1;
  if(!strcmp(pet,"RIGHT"))return 2;
  if(!strcmp(pet,"GREET"))return 3;
  if(!strcmp(pet,"IDLE") && cue>0 && cue<=3)return cue;
  return 0;
}
