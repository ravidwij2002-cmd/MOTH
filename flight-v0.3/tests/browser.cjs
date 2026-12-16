const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {resolve}=require('node:path')
;(async()=>{
let b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
let page=await b.newPage({viewport:{width:1370,height:875}})
page.setDefaultTimeout(30000)
const errors=[]
page.on('pageerror',e=>errors.push(String(e)))
await page.goto(pathToFileURL(resolve('MOTH-Flight.html')).href)
await page.waitForSelector('canvas')
for(let i of [0,1,2,3]){
 await page.locator('#modes button').nth(i).click()
 await page.fill('#seek',['240','180','10','240'][i])
 await page.waitForTimeout(150)
 assert((await page.innerText('#live')).length>15)
}
for(const [id,expected] of [['heavy','Floor contact'],['breeze','Side limit'],['thin','Floor contact'],['base','Upper limit']]){
 await page.click('#'+id);await page.fill('#seek','1000')
 await page.waitForFunction(t=>document.getElementById('phase').textContent===t,expected)
 assert.equal(await page.inputValue('#freq'),'24')
 assert.equal(await page.inputValue('#co'),'1.3')
 console.log(id,await page.innerText('#phase'),await page.innerText('#live'))
}
await page.fill('#g0','5')
assert((await page.innerText('#metrics')).includes('31.00 g'))
await page.click('#restore')
assert((await page.innerText('#metrics')).includes('30.00 g'))
const download=page.waitForEvent('download')
await page.click('#csv');assert.equal((await download).suggestedFilename(),'MOTH-mass.csv')
await page.setViewportSize({width:380,height:835})
for(let i=0;i<4;i++){await page.locator('#modes button').nth(i).click();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),380)}
assert.deepEqual(errors,[])
console.log('PASS room presets, controls, mass, export, mobile width and 3D modes.')
}finally{await b.close()}
})()
