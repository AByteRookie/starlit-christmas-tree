const rand=Math.random, PI=Math.PI
export function makeMagic(canvas,quiet){
 const ctx=canvas.getContext('2d')
 let w,h,stars=[],trail=[],explosions=[],storm=0,meteor=0
 const sprites=[]
 for(let i=0;i<3;i++){
   const c=document.createElement('canvas')
   c.width=c.height=64
   const g=c.getContext('2d'),a=g.createRadialGradient(32,32,0,32,32,32)
   a.addColorStop(0,i===2?'#fff9d6':'white')
   a.addColorStop(i===1?.36:.17,i===2?'#ffdf78cc':'#d1edffba')
   a.addColorStop(.58,i===2?'#ffab351f':'#a5daff28')
   a.addColorStop(1,'#a6d9ff00')
   g.fillStyle=a;g.fillRect(0,0,64,64);sprites.push(c)
 }
 function resize(width,height,ratio){
  w=width;h=height;canvas.width=w*ratio;canvas.height=h*ratio;ctx.setTransform(ratio,0,0,ratio,0,0)
  stars=Array.from({length:Math.min(690,Math.floor(w*h/2400))},()=>({x:rand()*w,y:rand()*h,depth:rand()**2,seed:rand()*19}))
 }
 function burst(x,y,scale=1,heart=false){
   const color=['#ffe498','#ff6276','#78f5ff','#ff9ce4','#fffad0'][Math.floor(rand()*5)]
   const r=Math.min(h*.225,w*.24)*scale,pts=[]
   for(let i=0;i<(quiet?48:115);i++){
     const a=rand()*2*PI,k=r*(.3+.7*rand()**.58)
     let vx=Math.cos(a)*k,vy=Math.sin(a)*k
     if(heart){
       const b=(.75+.25*rand())*r/16
       vx=b*16*Math.sin(a)**3
       vy=-b*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))
     }
     pts.push({x,y,vx,vy,c:i%6?(heart?'#ff91a8':color):'#fff2ab',life:.83+rand()*.77})
   }
   explosions.push({x,y,t:0,pts})
   if(explosions.length>9)explosions.shift()
 }
 function fireworks(){
  const positions=[[.22,.32],[.79,.37],[.69,.18],[.32,.21],[.52,.24]]
  positions.forEach(([x,y],i)=>setTimeout(()=>burst(w*x,h*y,i===4?1.12:.66+rand()*.4,i===4),i*370))
 }
 function sparkle(x,y,n=4){
   for(let i=0;i<n;i++)trail.push({x,y,dx:(rand()-.5)*75,dy:(rand()-.72)*83,age:0,d:rand()*12+5})
 }
 function draw(t,dt){
   ctx.clearRect(0,0,w,h);ctx.globalCompositeOperation='lighter'
   const wind=storm>0?4.2:1
   if(storm>0)storm-=dt
   for(const s of stars){
     if(!quiet||storm>0){
      s.y+=dt*(8+s.depth*66)*wind
      s.x+=dt*(Math.sin(t*.63+s.seed)*16+9)*wind
      if(s.y>h+6)s.y=-4
      if(s.x>w+8)s.x=-6
      if(s.x<-8)s.x=w+6
     }
     ctx.globalAlpha=(.42+.24*Math.cos(t*1.24+s.seed))*(s.depth>.975?.56:1)
     const d=(s.depth>.975?19:3+s.depth*6)*(storm>0?1.35:1)
     ctx.drawImage(sprites[s.depth>.84?1:0],s.x-d*.5,s.y-d*.5,d,d)
   }
   // A passing shooting star, and a whole shower from the presents.
   for(let i=0;i<8;i++){
     const v=i===0?t%18-6:meteor-i*.3
     if(v<0||v>1.05)continue
     const x=(.31+((i*1.617)%1)*.87-v*.43)*w,y=(.05+.044*(i%3)+v*.32)*h
     const g=ctx.createLinearGradient(x,y,x+w*.14,y-h*.103)
     g.addColorStop(0,'#fff7d6');g.addColorStop(1,'#ffde7700');ctx.globalAlpha=Math.sin(v*2.99)
     ctx.strokeStyle=g;ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w*.14,y-h*.103);ctx.stroke()
     ctx.drawImage(sprites[2],x-9,y-9,18,18)
   }
   if(meteor>0)meteor=meteor>3.5?0:meteor+dt
   for(const p of trail){
     p.age+=dt;p.x+=dt*p.dx;p.y+=dt*p.dy; p.dy+=dt*78
     ctx.globalAlpha=Math.max(0,1-p.age*1.6)
     ctx.drawImage(sprites[2],p.x-p.d*.5,p.y-p.d*.5,p.d,p.d)
   }
   trail=trail.filter(p=>p.age<.625).slice(-240)
   for(const f of explosions){
     const a=f.t+=dt
     for(const p of f.pts){
       if(a>=p.life)continue
       ctx.globalAlpha=Math.min(1,1.7*(1-a/p.life))*(.76+.24*Math.cos(p.vx+a*26))
       function pt(s){return [p.x+p.vx*(1-Math.exp(-s*3.1)),p.y+p.vy*(1-Math.exp(-s*3.1))+s*s*h*.072]}
       const [x,y]=pt(a)
       ctx.beginPath();ctx.moveTo(...pt(Math.max(0,a-.047)));ctx.lineTo(x,y);ctx.strokeStyle=p.c;ctx.lineWidth=1.57;ctx.stroke()
       ctx.fillStyle=p.c;ctx.fillRect(x-1,y-1,2.3,2.3)
       ctx.drawImage(sprites[2],x-4,y-4,8,8)
     }
   }
   explosions=explosions.filter(f=>f.t<1.65)
   ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'
 }
 return {resize,draw,sparkle,burst,fireworks,snow:()=>storm=5,shower:()=>meteor=.01}
}

export function musicBox(){
 let audio,active=false,repeat,master
 function play(midi,offset=0,loud=.12,duration=2){
   if(!active||!audio)return
   const start=audio.currentTime+offset
   for(const [multiple,level] of [[1,1],[2,.24],[3.01,.085]]){
    const osc=audio.createOscillator(),gain=audio.createGain()
    osc.frequency.value=440*2**((midi-69)/12)*multiple
    gain.gain.setValueAtTime(.0001,start)
    gain.gain.linearRampToValueAtTime(loud*level,start+.015)
    gain.gain.exponentialRampToValueAtTime(.0001,start+duration/Math.sqrt(multiple))
    osc.connect(gain);gain.connect(master);osc.start(start);osc.stop(start+duration+.1)
   }
 }
 function carol(){
   if(!active)return
   // Music box arrangement of the traditional carol Silent Night.
   const melody=[[67,3],[69,1],[67,2],[64,6],[67,3],[69,1],[67,2],[64,6],[74,4],[74,2],[71,6],[72,4],[72,2],[67,6],[69,4],[69,2],[72,3],[71,1],[69,2],[67,3],[69,1],[67,2],[64,6],[69,4],[69,2],[72,3],[71,1],[69,2],[67,3],[69,1],[67,2],[64,6],[74,4],[74,2],[77,3],[74,1],[71,2],[72,6],[76,6],[72,2],[67,2],[64,2],[67,3],[65,1],[62,2],[60,12]]
   const step=.325
   let beat=0
   for(const [n,len] of melody){play(n+12,beat*step,.083,2.8);beat+=len}
   const bass=[48,48,48,48,43,43,48,48,41,41,48,48,41,41,48,48,43,43,48,48,48,43,48,48]
   bass.forEach((root,i)=>[0,7,16,12,16,7].forEach((d,j)=>play(root+d,(i*6+j)*step,.034,2.1)))
   repeat=setTimeout(carol,(beat*step+1)*1000)
 }
 return {play,toggle(){
   if(active){master.gain.setTargetAtTime(0,audio.currentTime,.08);clearTimeout(repeat);active=false;const old=audio;setTimeout(()=>old.close(),600)}
   else{
    audio=new (window.AudioContext||window.webkitAudioContext)()
    master=audio.createGain();master.gain.value=.58;master.connect(audio.destination);audio.resume()
    active=true;carol()
   }
   return active
 }}
}
