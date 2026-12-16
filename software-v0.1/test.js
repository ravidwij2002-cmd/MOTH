const {observe,decide}=require('./core')
const assert=require('node:assert/strict')
const base={ageMs:10,charge:80,frontCm:80,downCm:5,tiltDeg:0,rpm:0,flowOK:true,link:true,target:0}
const cases=[[{},'GREET'],[{ageMs:201},'FAULT'],[{link:false},'PAUSE'],[{charge:20},'REST'],[{frontCm:29},'BLINK'],[{downCm:11},'PAUSE'],[{target:null},'IDLE'],[{target:-.7},'LOOK LEFT'],[{target:.7},'LOOK RIGHT'],[{rpm:1},'PAUSE'],[{flowOK:false},'PAUSE'],[{tiltDeg:-30},'PAUSE'],[{charge:NaN},'FAULT'],[{frontCm:-1},'FAULT'],[{link:false,charge:10},'PAUSE']]
for(const [patch,mode] of cases)assert.equal(decide({...base,...patch}).mode,mode)
let frame=new Uint8ClampedArray(400)
assert.equal(observe(frame,10,10),null)
for(let i=0;i<10;i++)frame[40*i]=220
assert.equal(observe(frame,10,10),-1)
console.log(cases.length+2,'checks passed')
