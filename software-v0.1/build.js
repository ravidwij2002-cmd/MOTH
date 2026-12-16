// Bundle local assets so the dashboard also works as one offline HTML file.
const fs=require('node:fs')
let html=fs.readFileSync('lab.html','utf8')
html=html.replace('<link rel="stylesheet" href="bench.css">',()=>'<style>'+fs.readFileSync('bench.css','utf8')+'</style>')
for(const name of ['core','serial','bench']){
  html=html.replace('<script src="'+name+'.js"></script>',()=>'<script>'+fs.readFileSync(name+'.js','utf8')+'</script>')
}
fs.writeFileSync('MOTH-Bench.html',html)
