// One complete line per device sample. Optional fields stay absent in USB mode.
const petLabels={
  FAULT:'Sensor unavailable or invalid. Check wiring, range status and settings.',
  MOVING:'Hold the IMU still before interpreting tilt.',
  TILT:'The board is more than 25° from upright.',
  RAISED:'The downward sensor reads over 100 mm.',
  BLINK:'The front sensor sees a return within 300 mm.',
  IDLE:'Level and still. No red target reported.',
  GREET:'The red target is near the center.',
  LEFT:'Red appears on the left of the image.',
  RIGHT:'Red appears on the right of the image.'
}
function parsePacket(line,previous){
  const x=JSON.parse(line)
  const mm=n=>n===null||n==='err'||(Number.isInteger(n)&&n>=1&&n<=4000)
  if(!x||x.v!==1||!Number.isInteger(x.t)||x.t<0||x.t>4294967295||
    !(x.imu===null || (Array.isArray(x.imu)&&x.imu.length===6 &&
      x.imu.every((v,i)=>Number.isFinite(v)&&Math.abs(v)<(i<3?2.1:300))))||
    !mm(x.front)||!mm(x.down)||!(x.card===null||x.card==='err'||x.card==='none'||
      (Number.isFinite(x.card)&&Math.abs(x.card)<=1))||
    typeof x.pet!=='string'|| !Object.hasOwn(petLabels,x.pet))throw Error('Invalid packet')
  if(previous!==undefined && ((x.t-previous)>>>0)>=2147483648)throw Error('Clock reversed. Reconnect USB.')
  if(previous===x.t)throw Error('Duplicate timestamp')
  if(x.imu===null || [x.front,x.down,x.card].includes('err'))x.pet='FAULT'
  return x
}
function lineReceiver(accept,reject){
  let pending='',discard=false
  return chunk=>{
    for(const c of chunk){
      if(c==='\n'){
        if(!discard && pending.trim())accept(pending.trim())
        pending='';discard=false
      }else if(!discard){
        if(pending.length>=512){pending='';discard=true;reject('Oversized serial line')}
        else pending+=c
      }
    }
  }
}
function sensorStats(p){
  if(!p?.imu)return {tilt:null,spin:null,g:null}
  const [x,y,z,a,b,c]=p.imu
  return {tilt:Math.atan2(Math.hypot(x,y),z)*180/Math.PI,spin:Math.hypot(a,b,c),g:Math.hypot(x,y,z)}
}
// Synthetic script. Values and device expressions are examples, not measurements.
const scenes=[
  ['IDLE',[0,0,1,0,0,0],700,65,'none'],
  ['LEFT',[0,0,1,0,0,0],650,64,-.67],
  ['GREET',[0,0,1,0,0,0],600,65,.04],
  ['RIGHT',[0,0,1,0,0,0],540,65,.71],
  ['BLINK',[0,0,1,0,0,0],185,65,.71],
  ['MOVING',[.1,0,.98,0,62,0],620,65,'none'],
  ['TILT',[.6,0,.8,0,0,0],620,81,'none'],
  ['RAISED',[0,0,1,0,0,0],625,245,'none'],
  ['FAULT',null,625,65,'none'],
  ['GREET',[0,0,1,0,0,0],625,65,0]
]
function sampleAt(i){
 const [pet,imu,front,down,card]=scenes[Math.floor(i/15)%scenes.length]
 return {v:1,t:(i*100)>>>0,imu,front,down,card,pet}
}
if(typeof module!=='undefined')module.exports={parsePacket,lineReceiver,sensorStats,sampleAt}
