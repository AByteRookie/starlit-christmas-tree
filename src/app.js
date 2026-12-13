import {makeScene,palettes} from './tree.js'
import {$,icon} from './icons.js'
import {createHands} from './hand.js'
import {makeMagic,musicBox} from './magic.js'
import {album,makeCard} from './keepsakes.js'

const panel=$('panel'),can=$('tree')
let noticeTimer
function notify(message,duration=2650){
 clearTimeout(noticeTimer)
 $('notice').textContent=message
 $('notice').classList.add('show')
 noticeTimer=setTimeout(()=>$('notice').classList.remove('show'),duration)
}
function open(symbol,title,html){
 $('notice').classList.remove('show')
 $('symbol').innerHTML=icon(symbol);$('heading').textContent=title
 $('content').innerHTML=html
 if(!panel.open)panel.showModal()
 panel.scrollTop=0
}
const close=()=>panel.close()
$('close').onclick=close
panel.onclick=e=>{if(e.target===panel)close()}
const list=rows=>'<div class="list">'+rows.map(([img,key,description])=>'<div><strong>'+icon(img)+key+'</strong><span>'+description+'</span></div>').join('')+'</div>'
const actions=html=>'<div class="actions">'+html+'</div>'
const go=(id,title,style='gold')=>'<button class="'+style+'" id="'+id+'">'+title+'</button>'
function initialize(){
 const scene=makeScene(can)
 const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches
 const magic=makeMagic($('fx'),quiet),music=musicBox()
 const pi=Math.PI,clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
 const state={time:0,turn:0,tilt:0,zoom:1,theme:0,scatter:0,love:0,gift:-1,giftAt:0}
 const aim={turn:0,tilt:0,zoom:1,scatter:0,love:0}
 let mode='tree',auto=!quiet,idle=0,last=performance.now(),lastDraw=0,lastMagic=0,slow=0,lowPower=false
 const pointers=new Map()
 function resize(){
   const dpr=Math.min(window.devicePixelRatio||1,innerWidth<700?2:1.6)
   scene.resize(innerWidth,innerHeight,lowPower?Math.min(1,dpr,Math.sqrt(1040000/(innerWidth*innerHeight))):dpr)
   magic.resize(innerWidth,innerHeight,Math.min(1.6,dpr))
   $('zoomHint').textContent=(matchMedia('(pointer:coarse)').matches||innerWidth<680)?'双指缩放':'滚轮缩放'
 }
 window.addEventListener('resize',resize);resize()
 function update(){
   const now=performance.now(),elapsed=(now-last)/1000
   last=now
   if(document.hidden||panel.open)return
   const dt=Math.min(.12,elapsed),free=!pointers.size&&!panel.open
   if(free&&auto&&now>idle&&mode==='tree')aim.turn+=dt*.054
   if(free&&auto&&mode==='love'&&now>idle)aim.turn+=Math.sin(state.time*.77)*dt*.075
   state.time+=dt*(quiet?.42:1)
   for(const key of Object.keys(aim)){
     const k=key==='scatter'||key==='love'?3.22:8
     state[key]+=(aim[key]-state[key])*(1-Math.exp(-dt*k*(quiet?3:1)))
     if(Math.abs(state[key]-aim[key])<.0001)state[key]=aim[key]
   }
   if(!lowPower){
     slow=elapsed>.055?slow+(elapsed>.125?3:1):Math.max(0,slow-.33)
     if(slow>6){lowPower=true;document.body.classList.add('light');scene.simplify();resize()}
   }
   if(!lowPower||now-lastMagic>38){
     magic.draw(state.time,Math.min(.14,(now-lastMagic)*.001));lastMagic=now
   }
   const moving=pointers.size||Math.abs(aim.turn-state.turn)>.025||Math.abs(state.love-aim.love)+Math.abs(state.scatter-aim.scatter)>.005
   if((!lastDraw||now-lastDraw>=(lowPower?(moving?92:handsActive()?320:240):quiet?60:14))&&scene.ready()){
     scene.render(state,Math.min(.25,(now-lastDraw)/1000));lastDraw=now
   }
 }
 function handsActive(){return !$('monitor').hidden}
 function frame(){update();if(lowPower)setTimeout(()=>requestAnimationFrame(frame),55);else requestAnimationFrame(frame)}
 frame()
 function shape(name){
   const isNew=mode!==name
   mode=name
   aim.scatter=+(mode==='scatter');aim.love=+(mode==='love')
   aim.turn=Math.round(state.turn/(2*pi))*2*pi;aim.tilt=0;aim.zoom=1
   idle=performance.now()+2400
   for(const key of ['scatter','love']){
     const el=$(key),picked=key===mode
     el.setAttribute('aria-pressed',String(picked))
     el.innerHTML=icon(picked?'tree':key==='love'?'heart':'spark')+'<span>'+(picked?'聚回圣诞树':key==='love'?'爱心绽放':'化作星河')+'</span>'
   }
   if(isNew)[72,76,79,84].forEach((m,i)=>music.play(m,i*.13))
 }
 function rotate(dx,dy){
   aim.turn+=dx*5.9
   aim.tilt=clamp(aim.tilt+dy*1.35,-.32,.32)
   if(mode==='tree')aim.tilt=clamp(aim.tilt,-.14,.14)
   idle=performance.now()+5000
 }
 function zoom(value){
   if(value!=null)aim.zoom=clamp(value,.62,1.85)
   return aim.zoom
 }
 function theme(i){
   state.theme=i;$('themeName').textContent=palettes[i].name
   Array.from($('swatches').children).forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)))
   music.play(74+i*3)
 }
 function sky(){
   magic.fireworks();[72,76,79,83,88].forEach((n,i)=>music.play(n,i*.37))
 }
 $('boom').onclick=sky
 $('scatter').onclick=()=>shape(mode==='scatter'?'tree':'scatter')
 $('love').onclick=()=>shape(mode==='love'?'tree':'love')
 Array.from($('swatches').children).forEach((el,i)=>el.onclick=()=>theme(i))
 const tips=['愿有一束光，刚好落在你回家的路上。','送你一场初雪，愿明天醒来就有好消息。','愿你和惦念的人，常常见面。','愿你新的一年，笑得比烟花还灿烂。','愿每个小小的心愿，都有回音。','今夜的星光，分你一半。','愿你认真生活，也记得偶尔偷懒。','祝你有热可可，也有温暖的拥抱。','愿你的冬天，有人等，有灯亮。','送你一颗勇气糖，去做想做的事吧。']
 function unwrap(i,x,y){
   state.gift=i;state.giftAt=state.time
   notify(tips[i],3800)
   if(i%4===0)magic.shower()
   if(i%4===1)magic.snow()
   if(i%4===2)magic.burst(innerWidth*.5,innerHeight*.35,1.4,true)
   if(i%4===3)sky()
   magic.sparkle(x,y,66)
   for(let k=0;k<4;k++)music.play(72+3*k,k*.12)
 }
 function card(item){
   const image=makeCard(item,()=>scene.render(state,.001))
   open('save','圣诞贺卡','<div id="preview"></div><p class="small">贺卡包含此刻的画面'+(item?'和选中的回忆':'')+'，可保存为 PNG 图片。</p>'+actions(go('back','返回','ghost')+go('download','保存图片')))
   image.className='card';image.style.maxHeight='49vh';image.style.objectFit='contain';$('preview').appendChild(image)
   $('back').onclick=close
   $('download').onclick=()=>image.toBlob(blob=>{
     if(!blob){notify('未能生成图片，请重试');return}
     const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download='星愿圣诞树-'+Date.now()+'.png'
     link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);close();notify('贺卡已生成，请查看浏览器下载记录')
   },'image/png')
 }
 const memories=album({open,close,notify,card,update:(items,reset)=>{
   scene.setCards(items);if(reset){shape('tree');magic.sparkle(innerWidth*.5,innerHeight*.45,46);idle=performance.now()+9500}
 }})
 $('photo').onclick=()=>memories.add(true);$('wish').onclick=()=>memories.add(false)
 $('save').onclick=()=>card(memories.chosen)
 function click(x,y){
   const hit=scene.hit(x/innerWidth,y/innerHeight)
   if(hit.card!=null){memories.show(hit.card);return}
   if(hit.gift>=0){unwrap(hit.gift,x,y);return}
   if(hit.star){magic.shower();sky();return}
   if(hit.ball!=null){
     music.play([72,74,76,79,81,84,86][hit.ball%7])
     magic.sparkle(x,y,45);magic.burst(x,y,.21,true)
   }else{magic.burst(x,y,.38);music.play(84)}
 }
 let moved=false,prevDistance
 function sep(){const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)}
 can.onpointerdown=e=>{
   if(e.button!==0)return
   can.setPointerCapture(e.pointerId)
   pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
   moved=pointers.size>1
   if(pointers.size===2)prevDistance=sep()
 }
 can.onpointermove=e=>{
   const p=pointers.get(e.pointerId),x=e.clientX,y=e.clientY
   if(!p)return
   const dx=x-p.x,dy=y-p.y
   if(!moved&&Math.hypot(dx,dy)<4)return
   moved=true;p.x=x;p.y=y
   if(pointers.size===2){
     const d=sep();if(prevDistance>1)zoom(aim.zoom*d/prevDistance);prevDistance=d
   }else if(pointers.size===1){rotate(dx/innerWidth,dy/innerHeight);magic.sparkle(x,y,2)}
 }
 can.onpointerup=e=>{
   if(!pointers.has(e.pointerId))return
   if(!moved&&pointers.size===1)click(e.clientX,e.clientY)
   pointers.delete(e.pointerId)
 }
 can.onlostpointercapture=can.onpointercancel=e=>pointers.delete(e.pointerId)
 can.onwheel=e=>{e.preventDefault();zoom(aim.zoom*Math.exp(-e.deltaY*.00115))}

 function guide(){
   const isLive=hands.active
   open('hand','隔空施展魔法','<p>让整只手入镜，每个动作稍停片刻。</p>'+
     list([['spark','张开手掌','散成星河'],['tree','握拳','聚回圣诞树'],['heart','比剪刀手','变成爱心'],['drag','伸出食指移动','转动视角，划出星光'],['fire','拇指与食指捏合','在指尖放烟花'],['full','双手靠近或分开','缩小或放大']])+
     '<p class="small">摄像头画面仅在本机实时处理，不录制、不上传。'+(isLive?'点击预览上的 × 即可关闭。':'开启后请允许浏览器使用摄像头。')+'</p>'+
     actions(isLive?go('endCamera','关闭手势','ghost')+go('dismiss','继续体验'):go('startCamera','开启摄像头')))
   if(isLive){$('endCamera').onclick=()=>{hands.stop();close()};$('dismiss').onclick=close}
   else $('startCamera').onclick=()=>{close();hands.start()}
 }
 const hands=createHands({
   shape,zoom,
   point(x,y,dx,dy){rotate(dx,dy);magic.sparkle(x*innerWidth,y*innerHeight,7)},
   fire(x,y){magic.burst(x*innerWidth,y*innerHeight);music.play(86)},
   error(msg){
     open('hand','摄像头暂不可用','<p>'+msg+'</p><p class="small">仍可用鼠标或触屏体验全部玩法。</p>'+actions(go('dismiss','继续体验','ghost')+go('retry','重试')))
     $('dismiss').onclick=close;$('retry').onclick=()=>{close();hands.start()}
   }
 })
 $('hands').onclick=()=>hands.active?hands.stop():guide()
 $('legend').onclick=guide
 $('help').onclick=()=>{
   open('spark','圣诞树的秘密',list([['drag','拖动或滑动','转动圣诞树'],['full','滚轮或双指','缩放画面'],['gift','点开礼盒','拆出十种祝福'],['spark','点击树顶星','召唤流星雨和烟花'],['audio','开启音乐后点彩球','弹奏八音盒'],['wish','点击照片或信封','翻看回忆，制作贺卡']])+
    '<p class="small">按空格放烟花，按 R 复位。点击下方按钮可'+(auto?'暂停':'开启')+'自动旋转。</p>'+actions(go('reset','复位','ghost')+go('auto',auto?'暂停旋转':'开启旋转','ghost'))+actions(go('handGuide','手势指南')))
   $('handGuide').onclick=guide;$('reset').onclick=()=>{shape('tree');close()}
   $('auto').onclick=()=>{auto=!auto;idle=0;close();notify(auto?'已开启自动旋转':'已暂停自动旋转')}
 }
 function changeIcon(id,name,label){
   const el=$(id);el.innerHTML=icon(name);el.title=label;el.setAttribute('aria-label',label)
 }
 $('sound').onclick=()=>{
   try{
     const on=music.toggle()
     changeIcon('sound',on?'audio':'mute',on?'关闭音乐':'开启音乐');$('sound').setAttribute('aria-pressed',String(on))
     notify(on?'正在播放《平安夜》 · 点彩球也能奏响音符':'音乐已关闭')
   }catch{notify('此浏览器无法播放音乐')}
 }
 if(!document.fullscreenEnabled)$('full').hidden=true
 $('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{notify('当前浏览器无法使用全屏')}}
 document.onfullscreenchange=()=>changeIcon('full',document.fullscreenElement?'small':'full',document.fullscreenElement?'退出全屏':'全屏')
 window.addEventListener('keydown',e=>{
   if(panel.open||e.altKey||e.ctrlKey||e.metaKey)return
   if(e.key==='Escape'&&hands.active)hands.stop()
   if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();if(!e.repeat)sky()}
   if(e.code==='KeyR')shape('tree')
   if(e.code==='ArrowLeft'||e.code==='ArrowRight')rotate(e.code==='ArrowLeft'?-.045:.045,0)
   if(e.key==='+'||e.key==='=')zoom(aim.zoom+.09)
   if(e.key==='-')zoom(aim.zoom-.09)
 })
}
try{initialize()}catch(error){
 console.error(error)
 open('tree','无法绘制圣诞树','<p>请用支持 WebGL 2 的新版 Chrome 或 Edge 打开，确认已开启浏览器的图形加速，再重新加载。</p>'+actions(go('reload','重新加载')))
 $('reload').onclick=()=>location.reload()
}
