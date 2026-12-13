import { HandLandmarker } from '@mediapipe/tasks-vision'
import {$} from './icons.js'
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const bound=(v,l=0,h=1)=>Math.max(l,Math.min(h,v))
const label={open:'张掌 · 星河',fist:'握拳 · 圣诞树',v:'剪刀手 · 爱心',pinch:'捏合 · 烟花',point:'食指 · 转动',two:'双手 · 缩放',wait:'请将手放入画面',neutral:'已看到你的手'}
function pose(h){
 const unit=Math.max(dist(h[0],h[9]),dist(h[5],h[17]),.001)
 const straight=[8,12,16,20].map(i=>
   dist(h[i],h[0])>dist(h[i-2],h[0])*1.13 &&
   dist(h[i],h[i-3])>dist(h[i-2],h[i-3])*1.44)
 const [index,middle,ring,little]=straight,n=straight.filter(Boolean).length
 const gap=dist(h[4],h[8])/unit
 if(gap<.31 && (middle||ring||little||dist(h[8],h[0])>unit*1.22))return 'pinch'
 if(n===0)return 'fist'
 if(n>=3&&index)return 'open'
 if(index&&middle&&!ring&&!little)return 'v'
 if(index&&!middle&&!ring&&!little)return 'point'
 return 'neutral'
}
function decode(name){
 const value=atob($(name).textContent.trim())
 const data=new Uint8Array(value.length)
 for(let i=0;i<data.length;i++)data[i]=value.charCodeAt(i)
 return data
}
async function loadModel(){
 const make=(key,type)=>URL.createObjectURL(new Blob([decode(key)],{type}))
 const wasmLoaderPath=make('loader','text/javascript')
 const wasmBinaryPath=make('wasm','application/wasm')
 try{
  return await HandLandmarker.createFromOptions({wasmLoaderPath,wasmBinaryPath},{
   baseOptions:{modelAssetBuffer:decode('model'),delegate:'CPU'},
   runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.55,minHandPresenceConfidence:.52,minTrackingConfidence:.48
  })
 }finally{URL.revokeObjectURL(wasmLoaderPath);URL.revokeObjectURL(wasmBinaryPath)}
}
export function createHands(actions){
 const video=$('camera'),panel=$('monitor'),message=$('tracking'),ctx=$('skeleton').getContext('2d')
 let session=0,modelPromise,stream,raf,active=false
 function stop(){
   active=false;session++
   cancelAnimationFrame(raf)
   if(stream)stream.getTracks().forEach(t=>t.stop())
   video.srcObject=stream=null
   panel.hidden=true;$('hands').setAttribute('aria-pressed','false')
   $('hands').querySelector('span').textContent='开启手势'
   ctx.clearRect(0,0,320,240)
 }
 $('stop').onclick=stop
 window.addEventListener('pagehide',stop)
 function fail(error){
   console.warn(error); stop()
   const errors={NotAllowedError:'没有获得摄像头权限。请在浏览器的网站权限中允许使用摄像头，再试一次。',NotFoundError:'没有找到摄像头。请连接摄像头后重试。',NotReadableError:'摄像头可能正被其他程序使用。请关闭占用它的程序后重试。',unsupported:'请用新版 Chrome 或 Edge 直接打开本地文件，或使用 HTTPS、localhost 访问。'}
   actions.error(errors[error.name]||'手势识别未能启动。请在新版 Chrome 或 Edge 中重试。')
 }
 function draw(hands){
   ctx.clearRect(0,0,320,240)
   for(const h of hands){
     ctx.lineWidth=2;ctx.strokeStyle='#ffdc8e'
     ctx.beginPath()
     for(const {start,end} of HandLandmarker.HAND_CONNECTIONS){
       ctx.moveTo(h[start].x*320,h[start].y*240);ctx.lineTo(h[end].x*320,h[end].y*240)
     }
     ctx.stroke();ctx.fillStyle='#fffadb'
     for(const p of h){ctx.beginPath();ctx.arc(p.x*320,p.y*240,3.4,0,Math.PI*2);ctx.fill()}
   }
 }
 async function start(){
  if(active)return
  active=true
  const token=++session
  panel.hidden=false
  $('hands').setAttribute('aria-pressed','true')
  $('hands').querySelector('span').textContent='关闭手势'
  message.textContent='等待摄像头授权'
  try{
    if(!navigator.mediaDevices?.getUserMedia)throw {name:'unsupported'}
    const camera=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:640},height:{ideal:480},frameRate:{ideal:24}}})
    if(token!==session){camera.getTracks().forEach(t=>t.stop());return}
    stream=camera
    stream.getVideoTracks()[0].onended=()=>{if(token===session)stop()}
    video.srcObject=camera;await video.play()
    if(token!==session)return
    message.textContent='正在载入本地模型'
    modelPromise??=loadModel().catch(e=>{modelPromise=null;throw e})
    const model=await modelPromise
    if(token!==session)return
    let last=-1,at=-1,kind='',since=0,held='',lastShot=-2000,px,py,gap,reference,count=0
    const loop=now=>{
      if(token!==session)return
      raf=requestAnimationFrame(loop)
      if(document.hidden||video.readyState<2||now-at<62||video.currentTime===last)return
      last=video.currentTime;at=now
      try{
        const hands=model.detectForVideo(video,performance.now()).landmarks
        draw(hands)
        if($('panel').open){px=py=gap=null;return}
        const h=hands[0],cmd=!h?'wait':hands.length===2?'two':pose(h)
        if(kind!==cmd){kind=cmd;since=now;count=1;px=py=gap=null}else count++
        if(count<2||now-since<(cmd==='pinch'?75:155))return
        message.textContent=label[cmd]
        const x=h?bound((.91-h[8].x)/.82):.5,y=h?bound((h[8].y-.05)/.84):.5
        if(cmd==='point'){
          if(px==null){px=x;py=y}
          const dx=(x-px)*.44,dy=(y-py)*.44;px+=dx;py+=dy
          actions.point(px,py,dx,dy)
        }
        if(cmd==='two'){
          const d=dist(h[9],hands[1][9])
          if(!gap){gap=Math.max(.09,d);reference=actions.zoom()}
          actions.zoom(reference*d/gap)
        }
        if(held===cmd)return
        held=cmd
        if(cmd==='pinch'&&now-lastShot>700){actions.fire(x,y);lastShot=now}
        if(cmd==='open'||cmd==='fist'||cmd==='v')actions.shape({open:'scatter',fist:'tree',v:'love'}[cmd])
      }catch(err){fail(err)}
    }
    raf=requestAnimationFrame(loop)
  }catch(error){if(token===session)fail(error)}
 }
 return {start,stop,get active(){return active}}
}
