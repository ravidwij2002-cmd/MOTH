const assert=require('node:assert/strict')
const {parsePacket,sampleAt,lineReceiver,sensorStats}=require('../serial')
const line=JSON.stringify(sampleAt(0))
for(let i=0;i<150;i++){
  const p=sampleAt(i);assert.deepEqual(parsePacket(JSON.stringify(p)),p)
}
for(const patch of [{v:3},{t:-1},{t:2.5},{imu:[0,0,1]},{imu:[0,0,'1',0,0,0]},
 {card:2},{down:-10},{front:9000},{pet:'invalid'}]){
  assert.throws(()=>parsePacket(JSON.stringify({...sampleAt(0),...patch})))
}
assert.throws(()=>parsePacket(line,0))
assert.throws(()=>parsePacket(line,100))
assert.equal(parsePacket(line,4294967290).t,0)
assert.equal(sensorStats(sampleAt(0)).tilt,0)
assert.equal(parsePacket(JSON.stringify({...sampleAt(0),imu:null})).pet,'FAULT')
assert.equal(parsePacket(JSON.stringify({...sampleAt(0),down:'err'})).pet,'FAULT')
const got=[],errors=[]
const feed=lineReceiver(x=>got.push(x),x=>errors.push(x))
feed(line.slice(0,20));feed(line.slice(20)+'\r\n'+line+'\n')
feed('Z'.repeat(600)+'\n'+line+'\n')
assert.deepEqual(got,[line,line,line]);assert.equal(errors.length,1)
console.log('150 replay packets and 17 serial checks passed')
