const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {resolve}=require('node:path')
const {pathToFileURL}=require('node:url')
;(async()=>{
let b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try {
let p=await b.newPage({viewport:{width:1370,height:875}})
p.setDefaultTimeout(4500)
const errors=[]
p.on('pageerror',e=>errors.push(String(e)))
await p.addInitScript(()=>{
 window.sent=[]
 Object.defineProperty(navigator,'serial',{value:{requestPort:async()=>({open:async()=>{},close:async()=>{},
 writable:new WritableStream({write(val){window.sent.push(new TextDecoder().decode(val))}}),
 readable:new ReadableStream({start(c){window.sendPacket=line=>c.enqueue(new TextEncoder().encode(line))}})
 })}})
})
await p.goto(pathToFileURL(resolve('Inside-MOTH.html')).href)
await p.waitForSelector('#scene canvas')
for(let i=0;i<9;i++){
 await p.locator('#list button').nth(i).click()
 assert((await p.innerText('#dims')).includes('×'))
}
for(let i of [1,2,3,4,0])await p.locator('#views button').nth(i).click()
await p.fill('#spread','0');await p.check('#zones');await p.check('#boxes')
await p.click('#reset')
assert.equal(await p.inputValue('#spread'),'65')
await p.click('[data-tab="wires"]');assert.equal(await p.locator('tbody tr').count(),8)
await p.click('[data-tab="learn"]')
assert.equal(await p.innerText('#result'),'Left wink')
await p.click('#flat');assert.equal(await p.innerText('#result'),'Rest')
const doTrain=async n=>p.locator('#teach button').nth(n).click()
await doTrain(4)
for(const [i,x,y] of [[0,0,0],[1,-16,0],[2,16,0],[3,0,16]]){
 await p.fill('#tx',String(x));await p.fill('#ty',String(y));await doTrain(i)
}
assert.equal(await p.innerText('#result'),'Both eyes')
await p.fill('#ty','-16');assert.equal(await p.innerText('#result'),'Unknown pose')
await p.click('#usb');await p.waitForFunction(()=>window.sendPacket!==undefined)
const packet=JSON.stringify({v:1,t:123,eyes:1,cue:1,mask:15,pet:'IDLE',train:'SAVED'})+'\n'
await p.evaluate(line=>{window.sendPacket(line.slice(0,14));window.sendPacket(line.slice(14))},packet)
await p.waitForFunction(()=>document.querySelector('#result').textContent==='Left wink')
await doTrain(2);assert.deepEqual(await p.evaluate(()=>window.sent),['2'])
await p.waitForFunction(()=>document.querySelector('#result').textContent==='No fresh packet')
await p.click('#sim')
await p.setViewportSize({width:375,height:840})
for(const tab of ['learn','wires','model']){
 await p.click('[data-tab="'+tab+'"]')
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),375)
}
assert.deepEqual(errors,[])
console.log('Passed: 9 components, views, wiring, pose teaching, mock serial read/write, timeout and mobile tabs.')
}finally{await b.close()}
})()
