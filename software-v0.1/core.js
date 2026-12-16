// Inputs are engineering units. Outputs describe intent only.
function observe(pixels,w,h){
  let sum=0,count=0
  for(let i=0;i<w*h;i++){
    const [r,g,b]=pixels.subarray(i*4,i*4+3)
    if(r>135 && r>1.65*g && r>1.65*b){sum+=i%w;count++}
  }
  if(count<w*h*.015)return null
  return sum/count/(w-1)*2-1
}
function decide(s){
  const result=(mode,why)=>({mode,why})
  const valid=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b
  if(!s || !valid(s.ageMs,0,200)||!valid(s.charge,0,100)||
     !valid(s.frontCm,0,400)||!valid(s.downCm,0,400)||
     !valid(s.tiltDeg,-180,180)||!valid(s.rpm,0,100000)||
     typeof s.flowOK!=='boolean'||typeof s.link!=='boolean')
    return result('FAULT','Invalid or stale sensor data')
  if(!s.link)return result('PAUSE','Operator link lost')
  if(s.charge<=20)return result('REST','Low battery estimate')
  if(s.rpm>0)return result('PAUSE','Bench interaction requires a stationary crank')
  if(Math.abs(s.tiltDeg)>25)return result('PAUSE','Body tilted')
  if(s.downCm>10)return result('PAUSE','Check support under body')
  if(s.frontCm<30)return result('BLINK','Something is close')
  if(!s.flowOK)return result('PAUSE','Floor texture unreliable')
  if(!valid(s.target,-1,1))return result('IDLE','Show a red card')
  if(Math.abs(s.target)<.2)return result('GREET','Red centered')
  return result(s.target<0?'LOOK LEFT':'LOOK RIGHT','Red detected in camera coordinates')
}
if(typeof module!=='undefined')module.exports={observe,decide}
