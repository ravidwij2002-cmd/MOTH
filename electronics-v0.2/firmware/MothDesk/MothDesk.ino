// PETRONE MOTH | USB desk prototype | XIAO ESP32S3 Sense, Arduino-ESP32 3.x
// No drive outputs. No Wi-Fi, microphone, SD card or battery required.
#ifndef USE_RANGES
#define USE_RANGES 0    // 1 after wiring BOTH Pololu 3415 carriers
#endif
#ifndef USE_CAMERA
#define USE_CAMERA 0    // 1 to acquire local frames as soon as the board boots
#endif
#include <Arduino.h>
#include <Wire.h>
#include "Pet.h"
#include "Cues.h"
Cues cues;
const int leftLED=4, rightLED=44;  // XIAO D3,D7 / use native USB CDC only

#if USE_RANGES
#include <VL53L1X.h>
VL53L1X ranges[2];
const int shutdownPins[2] = {1,2};  // D0 front, D1 floor
bool pairOK = false;
#endif
#if USE_CAMERA
#include "esp_camera.h"
bool camOK = false;
#endif

uint8_t imuAddr = 0;
bool imuOK = false;
bool readBlock(uint8_t reg, uint8_t* dst, size_t n) {
  Wire.beginTransmission(imuAddr);
  Wire.write(reg);
  if (Wire.endTransmission(false)!=0 || Wire.requestFrom(imuAddr,n)!=n) return false;
  for (size_t i=0;i<n;i++) dst[i]=Wire.read();
  return true;
}
bool writeReg(uint8_t reg, uint8_t value) {
  Wire.beginTransmission(imuAddr); Wire.write(reg); Wire.write(value);
  return Wire.endTransmission()==0;
}
bool beginIMU() {
  uint8_t id=0;
  for (imuAddr=0x6a;imuAddr<=0x6b;imuAddr++) {
    if (readBlock(0x0f,&id,1) && id==0x6c) {
      // LSM6DSOX, block data update + auto increment. 104 Hz, 2 g, 250 dps.
      return writeReg(0x12,0x44) && writeReg(0x10,0x40) && writeReg(0x11,0x40);
    }
  }
  return false;
}
bool sampleIMU(float* out) {
  uint8_t status=0, b[12];
  if (!imuOK || !readBlock(0x1e,&status,1) || (status&3)!=3) return false;
  if (!readBlock(0x22,b,12)) return false;
  for(int i=0;i<6;i++) {
    int16_t raw=int16_t(uint16_t(b[2*i]) | (uint16_t(b[2*i+1])<<8));
    out[(i+3)%6]=raw*(i<3?.00875f:.000061f);
  }
  return true;
}
#if USE_RANGES
bool beginPair() {
  for(int pin:shutdownPins){digitalWrite(pin,LOW);pinMode(pin,OUTPUT);digitalWrite(pin,LOW);}
  delay(10);
  for(unsigned i=0;i<2;i++){
    pinMode(shutdownPins[i],INPUT); // release to the carrier pull-up, never drive high
    delay(10);
    auto& r=ranges[i];
    r.setTimeout(80);
    if (!r.init()) return false;
    r.setAddress(0x30+i);
    if (r.last_status!=0 || !r.setDistanceMode(VL53L1X::Short) ||
        !r.setMeasurementTimingBudget(33000)) return false;
    r.startContinuous(50);
  }
  return true;
}
int rangeMM(unsigned i) {
  if (!pairOK) return -2;
  auto& r=ranges[i];
  unsigned mm=r.read();
  if (r.timeoutOccurred() || r.last_status!=0 ||
      r.ranging_data.range_status!=VL53L1X::RangeValid || mm==0 || mm>4000) return -2;
  return int(mm);
}
#endif
#if USE_CAMERA
bool beginCamera(){
  camera_config_t c={};
  c.ledc_channel=LEDC_CHANNEL_0; c.ledc_timer=LEDC_TIMER_0;
  c.pin_d0=15; c.pin_d1=17; c.pin_d2=18; c.pin_d3=16;
  c.pin_d4=14; c.pin_d5=12; c.pin_d6=11; c.pin_d7=48;
  c.pin_xclk=10; c.pin_pclk=13; c.pin_vsync=38; c.pin_href=47;
  c.pin_sccb_sda=40; c.pin_sccb_scl=39; c.pin_pwdn=-1; c.pin_reset=-1;
  c.xclk_freq_hz=20000000; c.pixel_format=PIXFORMAT_RGB565;
  c.frame_size=FRAMESIZE_QQVGA; c.fb_count=1; c.fb_location=CAMERA_FB_IN_PSRAM;
  c.grab_mode=CAMERA_GRAB_WHEN_EMPTY;
  return psramFound() && esp_camera_init(&c)==ESP_OK;
}
float captureCard(){
  camera_fb_t *frame=camOK?esp_camera_fb_get():nullptr;
  if (!frame) return 4;
  float x=4;
  if(frame->format==PIXFORMAT_RGB565 && frame->width==160 && frame->height==120 &&
     frame->len==38400) x=redCard(frame->buf,160,120);
  esp_camera_fb_return(frame);
  return x;
}
#endif
void emitRange(int mm) {
  if(mm==-1) Serial.print("null");
  else if(mm<0) Serial.print("\"err\"");
  else Serial.print(mm);
}
void setup() {
  pinMode(leftLED,OUTPUT);pinMode(rightLED,OUTPUT);
  digitalWrite(leftLED,LOW);digitalWrite(rightLED,LOW);
  Serial.begin(115200);
  delay(300);
  Wire.begin(5,6,400000); // D4 / D5, I2C bus 0
  imuOK=beginIMU();
#if USE_RANGES
  pairOK=beginPair();
#endif
#if USE_CAMERA
  camOK=beginCamera();
#endif
  delay(150);
}
void loop() {
  const uint32_t start=millis();
  Reading s;
  if(Serial.available()) cues.command(char(Serial.read()));
#if USE_CAMERA
  s.card=captureCard();
#endif
#if USE_RANGES
  s.front=rangeMM(0); s.down=rangeMM(1);
#endif
  s.valid=sampleIMU(s.imu);
  if(millis()-start>200) s.valid=false;
  const char* pet=expression(s);
  const int cue=cues.tick(s);
  const int bits=eyeBits(pet,cue);
  digitalWrite(leftLED,(bits&1)?HIGH:LOW);
  digitalWrite(rightLED,(bits&2)?HIGH:LOW);
  Serial.printf("{\"v\":1,\"t\":%lu,\"imu\":",(unsigned long)millis());
  if(s.valid){
    Serial.print("[");
    for(int i=0;i<6;i++){if(i)Serial.print(","); Serial.print(s.imu[i],5);}
    Serial.print("]");
  } else Serial.print("null");
  Serial.print(",\"front\":"); emitRange(s.front);
  Serial.print(",\"down\":"); emitRange(s.down);
  Serial.print(",\"card\":");
  if(s.card==4) Serial.print("\"err\"");
  else if(s.card==3) Serial.print("null");
  else if(s.card==2) Serial.print("\"none\"");
  else Serial.print(s.card,5);
  Serial.printf(R"(,"pet":"%s","cue":%d,"eyes":%d,"mask":%u,"train":"%s"})" "\n",
                pet,cue,bits,cues.mask,cues.status);
  uint32_t elapsed=millis()-start;
  if(elapsed<100)delay(100-elapsed);
}
