import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const PI=Math.PI, tau=2*PI, {sin,cos,sqrt,pow}=Math
let seed=29112
function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296}
const R=(a,b)=>a+rnd()*(b-a), pick=a=>a[Math.floor(rnd()*a.length)]
const V=(x,y,z)=>new T.Vector3(x,y,z)
const rgb=c=>new T.Color(c).convertLinearToSRGB()
const polar=(a,r,y)=>[r*sin(a),y,r*cos(a)]
const tip=4.55, base=-3.87, span=tip-base
const radius=t=>.13+3.19*pow(t,.91)
export const palettes=[
 {name:'鎏金圣诞',fir:0x18816b,edge:0x91dbba,main:0xf9142f,second:0xffb323,third:0xffefbd,bulb:0xffb536,halo:0xff8414},
 {name:'冰雪蓝调',fir:0x268bbc,edge:0xe1ffff,main:0x168fff,second:0x82fcff,third:0xf1f9ff,bulb:0x8fe6ff,halo:0x378eff},
 {name:'玫瑰星梦',fir:0xa44372,edge:0xffd0ea,main:0xff2867,second:0xffaecc,third:0xffebc2,bulb:0xffb7d9,halo:0xff4588},
]
const shared=`
 uniform float tm, px, galaxyScale;
 uniform vec2 morph;
 uniform vec3 fir,edge,mainCol,second,third,bulb,halo;
 vec3 tint(float id){
   if(id<0.5)return fir;
   if(id<1.5)return mainCol;
   if(id<2.5)return second;
   if(id<3.5)return third;
   if(id<4.5)return bulb;
   return halo;
 }
 mat2 rot(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
`
// Each star has a permanent address in all three constellations.
export function galaxy(u=rnd(),a=rnd()*tau,d=rnd()){
 const r=pow(u,.66)*7.36
 const theta=Math.floor(a*4/tau)*tau/4 + Math.log(1+r)*2.85 + (a*4%tau-PI)*(.045+.17*d*d)
 const z=(d-.5)*(.55+u)+(.5-u)*cos(theta)
 return [r*cos(theta),r*sin(theta),z]
}
export function heart(a=rnd()*tau,d=rnd(),k=rnd()){
 const s=(.98-.62*pow(d,3))*.252
 return [16*pow(sin(a),3)*s,(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))*s+.48,(k-.5)*sqrt(d)*3.4]
}
function makePoints(scene,uniforms,arr,kind){
 const g=new T.BufferGeometry()
 const attrs={position:3,away:3,love:3,info:4}
 for(const [name,count] of Object.entries(attrs))g.setAttribute(name,new T.Float32BufferAttribute(arr[name],count))
 const vertexShader=shared+`
 attribute vec4 info;
 attribute vec3 away,love;
 varying vec3 col;
 varying float b,fade,id,part,tw;
 void main(){
   part=morph.x+morph.y;
   vec3 gal=away;
   gal.xy=rot(tm*.13)*gal.xy;
   float orbit=length(gal.xy);
   gal=vec3(gal.x,gal.y*.51+gal.x*.235,gal.z+gal.y*.72)*galaxyScale;
   vec3 h=love*(1.+.025*pow(.5+.5*cos(tm*4.),4.));
   vec3 p=position*(1.-part)+gal*morph.x+h*morph.y;
   p.xz=rot(sin(part*3.14159)*(.5+info.w))*p.xz;
   p.y+=sin(tm*1.07+info.w*65.)*(.009+part*.078);
   vec4 v=modelViewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*v;
   tw=sin(tm*(1.+2.2*info.w)+info.w*953.13);
   id=info.y;
   col=tint(id);
   b=info.z;
   fade=smoothstep(-4.,1.7,v.z+24.);
   float sz=info.x;
   #ifdef MIST
     b*=.7+.3*tw;
     sz*=1.+tw*.15;
     if(info.y<.5){
       col=mix(fir,edge,info.w*.57);
       col=mix(col,mix(bulb,third,info.w),part*.92);
       b*=.47+part*.66;
     }
     col=mix(col,vec3(1.,.055,.19)+pow(info.w,4.)*vec3(0.,.66,.66),morph.y*.94);
     vec3 galCol=mix(vec3(1.,.72,.28),vec3(.32,.58,1.),smoothstep(1.5,5.,orbit));
     col=mix(col,galCol,morph.x*.87);
     b*=1.-morph.y*.24;
   #endif
   #ifdef DECOR
     sz*=1.-part*.37;
   #endif
   #ifdef FLARE
     sz*=1.+tw*.17;
     b*=.78+.24*tw;
     col=mix(col,vec3(1.,.12,.25),morph.y*.83);
     col=mix(col,vec3(.37,.54,1.),smoothstep(1.3,5.,orbit)*morph.x);
     b*=1.-.24*part;
   #endif
   gl_PointSize=max(1.,sz*px/-v.z);
 }`
 const fragmentShader=shared+`
 varying vec3 col;
 varying float b,fade,id,part,tw;
 void main(){
   vec2 q=(gl_PointCoord-.5)*2.;
   float r=length(q);
   if(r>1.)discard;
   #ifdef DECOR
     // The narrow top of each point is the little brass cap.
     vec2 p=vec2(q.x,q.y-.105)/.885;
     float r2=dot(p,p);
     if(r2>1.){
       if(abs(q.x)>.174 || q.y>-.61)discard;
       gl_FragColor=vec4(vec3(1.,.71,.28)*(.75+.25*cos(q.x*69.)),1.);return;
     }
     vec3 n=vec3(p.x,-p.y,sqrt(1.-r2));
     float up=dot(n,vec3(-.42,.74,.52));
     float rim=pow(1.-n.z,2.);
     vec3 c=col*(.32+.78*max(0.,up)+.2*n.z+.18*n.y);
     c+=col*vec3(1.,.7,.45)*smoothstep(.55,.83,p.y)*.8;
     c+=vec3(.86,.65,.42)*rim*.95;
     float l=length(p-vec2(-.33,-.46));
     c+=vec3(1.,.94,.77)*(.92*exp(-l*l*68.)+.33*exp(-l*l*12.));
     c+=vec3(.86,.94,1.)*exp(-140.*pow(length(p-vec2(.5,-.31)),2.));
     c+=vec3(1.,.77,.4)*smoothstep(.96,1.,sin(11.*p.x+2.))*exp(-130.*pow(abs(p.y-.14+.25*p.x*p.x),2.))*.72;
     c+=pow(r2,4.)*.18;
     gl_FragColor=vec4(c*b,1.);
   #endif
   #ifdef MIST
     float f=1.-smoothstep(.45,1.,r);
     gl_FragColor=vec4(col,b*f*(.58+.49*fade));
   #endif
   #ifdef FLARE
     float a=exp(-r*r*6.)*.24+exp(-r*9.)*.89;
     vec3 c=col;
     if(id<4.5){
       a+=2.9*exp(-r*r*121.);
       c=mix(c,vec3(1.,1.,.91),exp(-r*r*100.));
       if(id>2.5&&id<3.5){
         vec2 d=abs(q);
         a+=pow(1.-r,2.)*exp(-min(d.x,d.y)*88.)*1.9;
         a+=pow(1.-r,4.)*exp(-abs(d.x-d.y)*56.)*.8;
       }
     }
     gl_FragColor=vec4(c,a*b*mix(.52,1.,fade));
   #endif
 }`
 const solid=kind==='DECOR'
 const m=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,defines:{[kind]:1},
 transparent:!solid,depthWrite:solid,blending:solid?T.NormalBlending:T.AdditiveBlending})
 const obj=new T.Points(g,m);obj.frustumCulled=false; obj.renderOrder=solid?1:kind==='MIST'?2:3
 scene.add(obj);return obj
}
const bucket=()=>({position:[],away:[],love:[],info:[]})
function dot(data,p,size,id,b=1,away=galaxy(),love=heart()){
 data.position.push(...p);data.away.push(...away);data.love.push(...love);data.info.push(size,id,b,rnd())
}
function forest(root,U){
 const mist=bucket(),glow=bucket(),balls=bucket()
 const pos=[],tone=[]
 function blade(x,y,z,dx,dy,dz,w,l,c){
   const a=rnd()*tau,wx=w*cos(a),wz=w*sin(a)
   pos.push(x-wx,y-w*.5,z-wz, x+wx,y+w*.5,z+wz, x+dx,y+dy,z+dz)
   tone.push(l*.5,c,l*.55,c,l,c)
 }
 // Tiers of uneven, upswept fir boughs with radiating needle clusters.
 for(let layer=0;layer<19;layer++){
   const t=(layer+.48)/19
   const n=Math.round(8+22*t)
   for(let j=0;j<n;j++){
     const angle=tau*(j+rnd()*.62)/n+layer*2.4
     const length=radius(t)*R(.84,1.045), y0=tip-t*span+R(-.14,.14)
     const count=Math.round(12+length*15)
     const light=R(.66,1.12)
     for(let k=0;k<count;k++){
       const u=R(.12,1),a=angle+R(-.125,.125)
       const x=u*length*sin(a),z=u*length*cos(a)
       const y=y0+(.5-u*u*.85)*(.47+t*.52)+R(-.15,.15)
       const phi=a+R(-1.22,1.22), scale=(.6+.46*t)*R(.61,1.29)
       const s=R(.19,.53)*scale, rise=R(-.25,.37)*scale
       const l=light*(.15+u*u*.87)*R(.59,1.14)
       const snow=(rnd()<.115&&u>.65)?R(.25,.8):0
       blade(x,y,z,s*sin(phi),rise,s*cos(phi),.042,l,0)
       for(let h=0;h<13;h++){
         const d=rnd(),b=phi+R(-1.4,1.4),w=R(.085,.28)*scale
         const X=x+d*s*sin(phi),Y=y+rise*d,Z=z+d*s*cos(phi)
         blade(X,Y,Z,w*sin(b),R(-.089,.192)*scale+rise*.25,w*cos(b),R(.012,.034)*scale,l*R(.68,1.47),snow)
         if(h%4===0)dot(mist,[X,Y,Z],R(.016,.066),0,l*R(.4,1.2))
       }
     }
   }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('tone',new T.Float32BufferAttribute(tone,2))
 const pine=new T.Mesh(geo,new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,vertexShader:shared+`
 attribute vec2 tone;
 varying vec3 c;
 void main(){
   float life=1.-smoothstep(.0,.62,morph.x+morph.y);
   vec3 p=position;
   p.xz*=life;
   p.y*=.45+.55*life;
   vec4 v=modelViewMatrix*vec4(p,1.);
   c=mix(fir,edge,tone.y)*tone.x*(.75+.25*life)*(.76+.24*smoothstep(-2.2,1.,v.z+24.));
   gl_Position=projectionMatrix*v;
 }`,fragmentShader:`varying vec3 c; void main(){gl_FragColor=vec4(c,1.);}`}))
 root.add(pine)
 for(let i=0;i<5150;i++){
   const t=sqrt(rnd()), a=tau*rnd(),r=radius(t)*R(.76,1.14)
   const p=polar(a,r,tip-span*t+R(-.1,.15))
   const type=pick([2,2,2,3,3,4])
   dot(mist,p,R(.013,.047),type,R(.57,1.85))
   if(i%10===0){
     dot(glow,p,R(.22,.49),4,R(.67,1.22))
     dot(glow,p,R(.7,1.53),5,R(.14,.44))
   }
   if(i%58===0)dot(glow,p,R(.6,1.17),3,R(.66,1.4))
 }
 // A fine ribbon of glowing dust, three threads crossing along one helix.
 const strand=t=>{
   const a=4.77*tau*t+.4
   return [a,radius(t)*1.12+.19+.06*sin(a*3),tip-.12-t*span+.095*sin(a*2)]
 }
 for(let i=0;i<8100;i++){
   const t=sqrt(rnd()),[a,r,y]=strand(t)
   const f=i%3,off=(f-1)*.079*cos(a*1.53)+.04*sin(a*3+f)
   const e=i%4?R(.009,.025):R(.036,.136)
   const p=polar(a,r+off+R(-e,e),y+off+R(-e,e))
   dot(mist,p,R(.013,.043),i%5?4:3,R(.59,1.51))
   if(i%31===0)dot(glow,p,R(.26,.53),4,R(.48,.98))
   if(i%104===0)dot(glow,p,R(.36,.81),3,R(.71,1.22))
 }
 // Loosely staggered baubles stay apart as the viewer circles the tree.
 for(let row=0;row<11;row++){
   const t=(row+.67)/11,n=4+Math.round(t*16)
   for(let j=0;j<n;j++){
     const a=(j+R(-.22,.22))*tau/n+row*2.43
     const size=R(.19,.43)*(.7+.45*t)*(j%4===0?1.24:1)
     const p=polar(a,radius(t)+R(.028,.19),tip-t*span+R(-.2,.22))
     const id=[1,2,1,3,2,1,1,2,3][(row+j)%9]
     dot(balls,p,size,id,R(.88,1.09))
   }
 }
 for(let i=0;i<1120;i++){
   const t=rnd(),a=tau*rnd(),r=radius(t)+.12+pow(rnd(),2.4)*1.09
   const p=polar(a,r,tip-t*span+R(-.4,.4))
   dot(mist,p,R(.012,.039),pick([2,3,4]),R(.4,1.38))
   if(i%25===0)dot(glow,p,R(.25,.68),3,R(.4,1.1))
 }
 makePoints(root,U,mist,'MIST')
 makePoints(root,U,glow,'FLARE')
 const ornaments=makePoints(root,U,balls,'DECOR')
 return {pine,ornaments}
}

function sprite(draw,size=256){
 const cn=document.createElement('canvas');cn.width=cn.height=size
 draw(cn.getContext('2d'),size)
 const tex=new T.CanvasTexture(cn);tex.colorSpace=T.SRGBColorSpace
 return new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
}
function star(group){
 const obj=new T.Group(), p=[],color=[]
 function vertex(i){let a=i*PI/5,r=i%2?.44:1;return [r*sin(a),r*cos(a),0]}
 for(let i=0;i<10;i++){
   let a=vertex(i),b=vertex(i+1)
   p.push(0,0,.38,...a,...b)
   const side=i%2
   color.push(1,1,.93, 1,side?.54:.88,side?.07:.37, 1,side?.32:.81,side?.014:.28)
 }
 let geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(color,3))
 const body=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));obj.add(body)
 const outline=new T.LineLoop(new T.BufferGeometry().setFromPoints(Array.from({length:10},(_,i)=>V(...vertex(i)))),new T.LineBasicMaterial({color:0xfff8b9}));obj.add(outline)
 const glow=sprite((ctx,n)=>{
   const r=n/2,g=ctx.createRadialGradient(r,r,0,r,r,r)
   for(const [off,col] of [[0,'#fffed3'],[.12,'#ffca4aee'],[.28,'#ffae2666'],[.55,'#ff9e1422'],[1,'#ff841400']])g.addColorStop(off,col)
   ctx.fillStyle=g;ctx.fillRect(0,0,n,n)
   ctx.translate(r,r)
   for(let i=0;i<50;i++){
     ctx.rotate(R(.08,.16));ctx.fillStyle='rgba(255,210,120,'+R(.06,.26)+')'
     ctx.beginPath();ctx.moveTo(-1,0);ctx.lineTo(0,R(45,126));ctx.lineTo(1,0);ctx.fill()
   }
 },512)
 glow.scale.setScalar(6.9);glow.position.z=-.08;obj.add(glow)
 const glint=sprite((ctx,n)=>{
   ctx.translate(n/2,n/2)
   for(let i=0;i<8;i++){
     ctx.rotate(PI/4);ctx.fillStyle='#fff5bd'
     ctx.beginPath();ctx.moveTo(-2,0);ctx.lineTo(0,i%2?124:56);ctx.lineTo(2,0);ctx.fill()
   }
 })
 glint.scale.setScalar(3.9);glint.position.z=.45;obj.add(glint)
 group.add(obj)
 return {obj,body,glint,glow}
}

// Wrap presents with raised lids, crossing satin bands and two curved loops.
function presents(root){
 const arr=[]
 function wrapping(color,pattern){
   const c=document.createElement('canvas');c.width=c.height=256
   const g=c.getContext('2d'),wash=g.createLinearGradient(0,0,80,260)
   g.fillStyle='#'+color.toString(16).padStart(6,'0');g.fillRect(0,0,256,256)
   for(const [k,v] of [[0,'#0800189c'],[.105,'#2d000539'],[.36,'#fff7d719'],[.65,'#21001011'],[1,'#1c00167c']])wash.addColorStop(k,v)
   g.fillStyle=wash;g.fillRect(0,0,256,256)
   if(pattern){
     g.fillStyle='#ffdd9eab'
     for(let row=0;row<8;row++)for(let j=0;j<7;j++){
       const x=(j+.5*(row%2))*39,y=row*34+7
       g.beginPath();g.moveTo(x-7,y);g.lineTo(x-1,y-1);g.lineTo(x,y-9);g.lineTo(x+1,y-1);g.lineTo(x+7,y);g.lineTo(x+1,y+1);g.lineTo(x,y+9);g.lineTo(x-1,y+1);g.fill()
     }
   }else{
     g.strokeStyle='#ffd78344';g.lineWidth=2
     for(let j=-256;j<256;j+=26){g.beginPath();g.moveTo(j,0);g.lineTo(j+256,256);g.stroke()}
   }
   const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
 }
 function box(x,y,z,w,h,d){return new T.BoxGeometry(w,h,d).translate(x,y,z)}
 function gift(x,z,s,col,band,turn,ratio){
   const group=new T.Group(),h=s*ratio, d=s*.83, w=s*.162
   const paper=new T.Mesh(mergeGeometries([box(0,h*.43,0,s,h*.86,d),box(0,h*.92,0,s*1.056,h*.18,d*1.06)]),new T.MeshStandardMaterial({map:wrapping(col,arr.length%3!==1),roughness:.44,metalness:.19}))
   const parts=[box(0,h*.51,0,w,h*1.03,d*1.074),box(0,h*.51,0,s*1.07,h*1.027,w)]
   for(let m of [-1,1]){
     const curve=new T.CatmullRomCurve3([[0,.02,0],[.12,.24,.01],[.3,.23,.01],[.32,.12,0],[.2,.061,0],[0,.02,0]].map(([a,b,c])=>V(m*a*s,b*s+h,c*s)))
     const path=curve.getPoints(18)
     for(let i=0;i<18;i++){
       let p=path[i],q=path[i+1]
       parts.push(new T.BoxGeometry(q.distanceTo(p)+.005,.024*s,w*.92).rotateZ(Math.atan2(q.y-p.y,q.x-p.x)).translate((p.x+q.x)/2,(p.y+q.y)/2,p.z))
     }
   }
   parts.push(new T.SphereGeometry(.084*s,10,8).translate(0,h+.065*s,0))
   const ribbon=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({color:band,roughness:.33,metalness:.38}))
   group.add(paper,ribbon)
   const front=Math.sqrt(Math.max(0,3.61**2-x*x))
   group.position.set(x,-4.32,Math.max(z,front-.14));group.rotation.y=turn;root.add(group)
   const shade=sprite((ctx,n)=>{let g=ctx.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);g.addColorStop(0,'#000514');g.addColorStop(.52,'#000617bb');g.addColorStop(1,'#01051400');ctx.fillStyle=g;ctx.fillRect(0,0,n,n)})
   shade.material.blending=T.NormalBlending;shade.scale.set(2.18*s,.49*s,1);shade.position.copy(group.position);shade.position.y+=.018;shade.position.z-=.04;root.add(shade)
   arr.push({group,shade,paper,ribbon})
 }
 const red=0xc50921,gold=0xffbc41,ivory=0xffebbf,teal=0x037066
 gift(-3.35,.25,.93,red,gold,-.33,1.04)
 gift(-2.62,1.32,.76,ivory,red,.21,.81)
 gift(-3.65,1.52,.53,teal,gold,-.18,.84)
 gift(-1.82,1.89,.59,red,gold,-.34,.74)
 gift(3.04,.35,.94,teal,gold,.24,1.05)
 gift(3.61,1.09,.69,gold,red,-.23,.96)
 gift(2.56,1.76,.95,red,gold,.18,.63)
 gift(1.77,2.05,.52,ivory,red,-.32,.75)
 gift(-.9,2.58,.63,teal,gold,-.37,.7)
 gift(.33,2.79,.83,red,gold,.24,.65)
 return arr
}
export function makeScene(canvas){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
 const camera=new T.PerspectiveCamera(32,1,.1,80)
 camera.position.z=24
 const scene=new T.Scene(),world=new T.Group(),root=new T.Group(),floor=new T.Group()
 scene.add(world);world.add(root,floor)
 const U={tm:{value:0},px:{value:1},galaxyScale:{value:1},morph:{value:new T.Vector2()}}
 for(const [k,v] of Object.entries(palettes[0]))if(k!=='name')U[k==='main'?'mainCol':k]={value:rgb(v)}
 const {pine,ornaments}=forest(root,U)
 const top=star(world),gifts=presents(floor)
 const light=new T.DirectionalLight(0xffedd5,2.74);light.position.set(-4,7,4)
 const light2=new T.DirectionalLight(0xffe1a6,1.96);light2.position.set(3,2,0)
 scene.add(light,light2,new T.HemisphereLight(0xffebd7,0xa6afdf,1.65))
 // A pool of gold in the snow, with a spinning ring of sparks.
 const pool=sprite((ctx,n)=>{
   const g=ctx.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2)
   g.addColorStop(0,'#ffa633cf');g.addColorStop(.45,'#ffae4b87');g.addColorStop(1,'#ff820000')
   ctx.fillStyle=g;ctx.fillRect(0,0,n,n)
 })
 pool.scale.set(11,1.69,1);pool.position.set(0,-4.23,.08);pool.renderOrder=-3;floor.add(pool)
 const dust=bucket(),glows=bucket()
 for(let i=0;i<2250;i++){
   let a=R(0,tau),r=R(2.66,4.68)+R(-.43,.43)
   let p=polar(a,r,-4.26+R(-.08,.12))
   dot(dust,p,R(.012,.041),pick([2,3,4]),R(.25,1.44),p,p)
   if(i%37===0)dot(glows,p,R(.22,.55),3,R(.28,1.21),p,p)
 }
 const fU={...U,morph:{value:new T.Vector2()}}
 makePoints(floor,fU,dust,'MIST');makePoints(floor,fU,glows,'FLARE')
 const photoGroup=new T.Group();root.add(photoGroup)
 let height=13.9,offset=0
 function simplify(){
   // Keep every bough but thin out the individual needles on slow devices.
   const count=pine.geometry.attributes.position.count
   const index=[]
   for(let i=0;i<count;i+=3)if(i%6===0)index.push(i,i+1,i+2)
   pine.geometry.setIndex(index)
 }
 function resize(w,h,dpr){
   const bottom=w<681?(h<610?115:173):(h<611?74:h<721?118:144)
   const room=Math.max(.55,1-bottom/h-.056)
   height=Math.max(14.18,10.7/room,9.15*h/w)
   offset=height*(bottom/h-.056)*.46
   if(w<681)offset=height*Math.min((bottom/h-.118)*.5,.11)
   renderer.setPixelRatio(dpr); renderer.setSize(w,h,false)
   camera.aspect=w/h;camera.fov=2*Math.atan(height/48)*180/PI;camera.updateProjectionMatrix()
   U.px.value=h*dpr*24/height
   U.galaxyScale.value=Math.min(1,.061*w/h*height)
 }
 const ray=new T.Raycaster()
 function hit(x,y){
   const mouse=new T.Vector2(x*2-1,1-y*2)
   ray.setFromCamera(mouse,camera)
   const card=ray.intersectObjects(photoGroup.children,false).find(hit=>hit.point.z>-.12||U.morph.value.length()>.5)
   if(card)return {card:card.object.userData.key}
   const box=ray.intersectObjects(floor.children.filter(o=>o.isGroup),true)[0]
   if(box)return {gift:gifts.findIndex(g=>g.group===box.object.parent)}
   if(top.obj.visible&&ray.intersectObject(top.body).length)return {star:true}
   if(U.morph.value.length()<.25){
     const q=V(0,0,0),list=ornaments.geometry.attributes.position
     let nearest=Infinity,index=-1
     for(let i=0;i<list.count;i++){
       q.fromBufferAttribute(list,i).applyMatrix4(root.matrixWorld)
       if(q.z<-.3)continue
       q.project(camera)
       const dist=Math.hypot((q.x-mouse.x)*camera.aspect,q.y-mouse.y)
       if(dist<nearest){index=i;nearest=dist}
     }
     if(nearest<.044)return {ball:index}
   }
   return {}
 }
 function setCards(memories){
   for(const child of [...photoGroup.children]){
     child.material.map.dispose();child.material.dispose();photoGroup.remove(child)
   }
   for(let i=0;i<memories.length;i++){
     const item=memories[i],tex=new T.CanvasTexture(item.frame)
     tex.colorSpace=T.SRGBColorSpace
     const obj=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,alphaTest:.1}))
     obj.userData={key:item.key}
     obj.renderOrder=7
     obj.material.rotation=.105*sin(4*i+1)
     photoGroup.add(obj)
   }
 }
 const gl=renderer.getContext()
 let fence=null
 function ready(){
   if(!fence)return true
   if(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED)return false
   gl.deleteSync(fence);fence=null
   return true
 }
 function render(s,dt){
   const {time,turn,tilt,zoom,scatter,love,theme}=s
   const part=scatter+love
   U.tm.value=time;U.morph.value.set(scatter,love)
   for(const [k,v] of Object.entries(palettes[theme]))if(k!=='name')U[k==='main'?'mainCol':k].value.lerp(rgb(v),1-Math.exp(-dt*5))
   world.position.y=offset
   world.scale.setScalar(zoom)
   root.rotation.order='XYZ'
   root.rotation.y=turn;root.rotation.x=tilt
   pine.visible=part<.62
   top.obj.position.set(0,4.99*cos(tilt),4.99*sin(tilt))
   top.obj.scale.setScalar(.68*(1-Math.min(1,part*1.5)))
   top.obj.visible=part<.665
   top.glint.material.rotation=time*.08;top.glow.material.opacity=.92+.08*sin(time*2.6)
   top.body.rotation.y=sin(time*1.14)*.24
   floor.scale.setScalar(1-.1*part)
   pool.material.color.copy(U.bulb.value)
   for(let i=0;i<gifts.length;i++){
     const g=gifts[i],active=(i===s.gift&&time-s.giftAt<1)
     const hop=active?Math.sin((time-s.giftAt)*PI):0
     g.group.position.y=-4.32+hop*.42; g.group.rotation.z=hop*.2
     g.group.scale.setScalar(1+.14*hop)
   }
   const N=photoGroup.children.length
   photoGroup.children.forEach((obj,i)=>{
     const t=[.52,.7,.32,.84,.59,.43,.74,.85,.5,.34,.65,.78][i]
     let a=[0,-.86,.7,.49,1.36,-1.36,2.06,-2.07,3,2.2,-2.78,2.98][i]
     const p=polar(a,radius(t)+.53,tip-span*t)
     let b=i*tau/N
     const r=N===1?0:3.65
     obj.position.set(p[0]*(1-part)+r*sin(b)*part, p[1]*(1-part)+(.4+2.95*cos(b)*(N>1))*part,p[2]*(1-part)+3.55*part)
     const size=(memoriesScale(obj)+part*.49)*(1+.018*sin(time*2+i))
     obj.scale.set(size,size*1.17,1)
   })
   renderer.render(scene,camera)
   if(fence)gl.deleteSync(fence)
   fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
 }
 function memoriesScale(obj){return obj.material.map.image.width===320?1.08:.93}
 return {resize,render,hit,setCards,ready,simplify}
}
