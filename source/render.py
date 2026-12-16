from pathlib import Path as P
from playwright.sync_api import sync_playwright
import subprocess,base64
s=P('moth.js').read_text().replace('requestAnimationFrame(render)','').replace('choose(2);requestAnimationFrame(render)','choose(2);')
s+="""
let frameCanvas=document.createElement('canvas');frameCanvas.width=960;frameCanvas.height=540;let c=frameCanvas.getContext('2d')
window.shot=(i,t,which,note,serial)=>{
choose(i);running=false;time=t;$('air').checked=i===2&&which===3;$('forces').checked=i>=2&&which!==2&&which!==3;$('trail').checked=i===2;
cam.aspect=960/540;cam.updateProjectionMatrix();gl.setSize(960,540,false);view(which);cam.position.multiplyScalar(which===2?1.1:1.035);render(0);
let bg=c.createRadialGradient(480,220,10,480,250,600);bg.addColorStop(0,'#fffef9');bg.addColorStop(1,'#c9dedb');c.fillStyle=bg;c.fillRect(0,0,960,540);c.drawImage(gl.domElement,0,0)
c.fillStyle='#153737';c.font='bold 16px Arial';c.fillText('PETRONE    /    MOTH',24,32);c.font='14px Arial';c.fillText('CONCEPT MOTION    •    SLOW STUDY',674,32)
c.fillStyle='#103537';c.fillRect(0,462,960,78);c.fillStyle='#8de7cd';c.font='bold 19px Arial';c.fillText('0'+serial+'   '+cards[i][0].toUpperCase(),24,508);c.fillStyle='white';c.font='19px Arial';c.fillText(note,192,508)
return frameCanvas.toDataURL('image/jpeg',.91).split(',')[1]}
"""
P('film.js').write_text(s)
subprocess.run('node_modules/.bin/esbuild film.js --bundle --minify --outfile=film.min.js',shell=True,check=True)
with sync_playwright() as p:
 b=p.chromium.launch(args=['--no-sandbox','--enable-unsafe-swiftshader'])
 t=b.new_page(viewport={'width':960,'height':540});t.on('pageerror',lambda e: print(str(e)[:150]));t.set_content(P('index.in').read_text().replace('CODE',P('film.min.js').read_text()))
 t.evaluate('document.querySelector("#scene").style.cssText="width:960px;height:540px;flex:none"')
 out=subprocess.Popen('ffmpeg -loglevel error -y -f image2pipe -framerate 15 -vcodec mjpeg -i - -c:v libx264 -pix_fmt yuv420p -crf 18 -movflags +faststart PETRONE-Flight.mp4'.split(),stdin=subprocess.PIPE)
 for j,(i,view,secs,note) in enumerate([(0,0,1,'The feet support the body. Wings fold along the sides.'),(1,0,2,'Both wings unfold before the first full stroke.'),(3,1,3,'Upward force briefly exceeds weight to initiate the climb.'),(2,2,3,'From above, the gold tips sweep forward and back.'),(2,3,3,'The wing flips pitch at each reversal. Air moves downward.'),(2,1,3,'In hover, average lift (green) balances weight (orange).'),(4,1,3,'Unequal strokes initiate a bank. Tilt redirects the force.'),(5,0,4,'Slow the descent, touch down, then fold the wings.')]):
  for k in range(secs*15):
   if i or not k:
    frame=base64.b64decode(t.evaluate('a=>window.shot(...a)',[i,k/(secs*15-1),view,note,j+1]))
   if k==secs*7:P(f'shot{j}.jpg').write_bytes(frame)
   out.stdin.write(frame)
  print(j,flush=True)
 out.stdin.close();out.wait();b.close()
