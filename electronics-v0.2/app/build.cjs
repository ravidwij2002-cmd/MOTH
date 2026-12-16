const fs=require('node:fs'),{buildSync}=require('esbuild')
const js=buildSync({entryPoints:['app/main.js'],bundle:true,minify:true,write:false,legalComments:'none'}).outputFiles[0].text
const license=fs.readFileSync(require.resolve('three').replace(/build[\\/]three.cjs$/,'LICENSE'),'utf8')
fs.writeFileSync('Inside-MOTH.html',fs.readFileSync('app/index.html','utf8').replace('/*BUNDLE*/',()=>js.replace(/<\/script/gi,'<\\/script'))+'\n<!--\n'+license+'\n-->')
