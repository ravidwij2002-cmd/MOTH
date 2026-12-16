const {buildSync}=require('esbuild')
const {chromium}=require('playwright')
const fs=require('node:fs')
const {execFileSync}=require('node:child_process')
;(async()=>{
 const js=buildSync({entryPoints:['render/film.js'],write:false,bundle:true}).outputFiles[0].text
 fs.mkdirSync('render/frames',{recursive:true})
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  await page.setContent('<style>body{margin:0}#stage{width:1280px;height:720px}</style><div id="stage"></div>')
  await page.addScriptTag({content:js})
  for(let n=0;n<576;n++){
   const data=await page.evaluate(i=>window.frame(Math.floor(i/96),(i%96)/95),n)
   fs.writeFileSync('render/frames/'+String(n).padStart(4,'0')+'.jpg',Buffer.from(data,'base64'))
  }
 }finally{await browser.close()}
 execFileSync('ffmpeg',['-y','-loglevel','error','-framerate','24','-i','render/frames/%04d.jpg','-frames:v','576','-c:v','libx264','-preset','fast','-crf','17','-movflags','+faststart','-pix_fmt','yuv420p','render/MOTH-Flight.mp4'])
})()
