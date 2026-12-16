const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']})
 try{
 const page=await b.newPage({viewport:{width:1250,height:940}})
 const errors=[]
 page.on('pageerror',err=>errors.push(String(err)))
 await page.addInitScript(()=>{
   Object.defineProperty(navigator,'serial',{value:{requestPort:async()=>({
     open:async()=>{},close:async()=>{},
     readable:new ReadableStream({start(controller){window.inject=text=>controller.enqueue(new TextEncoder().encode(text))}})
   })}})
 })
 await page.goto(pathToFileURL(path.resolve('MOTH-Bench.html')).href)
 const mode=async s=>page.waitForFunction(s=>document.getElementById('mode').textContent===s,s,{timeout:3000})
 await mode('GREET')
 if(process.env.SHOTS)await page.screenshot({path:'/tmp/moth-test.png',fullPage:true})
 for(const [name,want] of [['Look left','LOOK LEFT'],['Near hand','BLINK'],['Low charge','REST'],['Stale data','FAULT']]){
   await page.getByText(name,{exact:true}).first().click();await mode(want)
 }
 await page.click('#reset');await mode('GREET')
 await page.click('#cam');await page.waitForSelector('canvas:visible',{timeout:4500})
 await page.click('#stop');await page.waitForSelector('canvas',{state:'hidden'})
 await page.click('#demo');await mode('IDLE');await mode('LEFT')
 await page.click('#usb');await page.waitForFunction(()=>window.inject!==undefined)
 const line=JSON.stringify(require('../serial').sampleAt(45))+'\n'
 await page.evaluate(line=>window.inject(line),line);await mode('RIGHT')
 await mode('FAULT')
 await page.evaluate(line=>window.inject(line),JSON.stringify(require('../serial').sampleAt(46))+'\n')
 await mode('RIGHT')
 await page.click('#disconnect');await mode('GREET')
 await page.click('#pins button:nth-child(3)')
 assert.match(await page.innerText('#partTitle'),/Motion/)
 await page.setViewportSize({width:375,height:820})
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),375)
 assert.deepEqual(errors,[])
 console.log('Browser passed: simulator, mock camera, replay, mock USB, stale data, recovery, sensor map and mobile width')
 }finally{await b.close()}
})()
