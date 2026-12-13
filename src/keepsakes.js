import {icon,$} from './icons.js'
function canvas(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')
}
function cover(ctx,img,x,y,w,h){
 const z=Math.max(w/img.width,h/img.height)
 ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip()
 ctx.drawImage(img,x+(w-img.width*z)/2,y+(h-img.height*z)/2,img.width*z,img.height*z)
 ctx.restore()
}
async function photo(file){
 if(!file||!file.type.startsWith('image/'))throw Error('请选择图片文件')
 const src=URL.createObjectURL(file)
 try{
  const img=new Image();img.src=src;await img.decode()
  const z=Math.min(1,1200/Math.max(img.width,img.height)),g=canvas(Math.max(1,img.width*z),Math.max(1,img.height*z))
  g.fillStyle='#fff5e6';g.fillRect(0,0,g.canvas.width,g.canvas.height);g.drawImage(img,0,0,g.canvas.width,g.canvas.height)
  return g.canvas
 }finally{URL.revokeObjectURL(src)}
}
function frame(photo){
 if(photo){
   const g=canvas(320,376)
   g.fillStyle='#fff8e6';g.fillRect(0,0,320,376);cover(g,photo,15,15,290,289)
   g.fillStyle='#714231';g.font='37px Vibes';g.textAlign='center';g.fillText('Christmas',160,352)
   g.fillStyle='#ce2334';g.beginPath();g.arc(160,13,10,0,Math.PI*2);g.fill()
   return g.canvas
 }
 const g=canvas(300,350)
 g.strokeStyle='#ffd268';g.lineWidth=5;g.beginPath();g.moveTo(150,10);g.lineTo(150,100);g.stroke()
 g.fillStyle='#bb0f2a';g.fillRect(8,107,284,184);g.strokeRect(8,107,284,184)
 g.fillStyle='#e01c31';g.beginPath();g.moveTo(8,107);g.lineTo(150,212);g.lineTo(292,107);g.closePath();g.fill();g.stroke()
 g.fillStyle='#ffdb88';g.beginPath();g.arc(150,198,34,0,Math.PI*2);g.fill()
 g.fillStyle='#a70b21';g.font='bold 46px serif';g.textAlign='center';g.fillText('♥',150,215)
 return g.canvas
}
export function album({open,close,notify,update,card}){
 const items=[]
 let nextKey=1,chosen
 const link=()=>items.length?'<button class="link" id="all">查看树上的回忆（'+items.length+'）</button>':''
 function show(key){
   let i=items.findIndex(a=>a.key===key)
   if(i<0)return
   const item=chosen=items[i]
   open(item.image?'photo':'wish',item.image?'圣诞相册':'我的心愿',
    '<div class="memory"><button id="prev" class="circle" aria-label="上一条">'+icon('left')+'</button><div id="item"></div><button id="next" class="circle" aria-label="下一条">'+icon('right')+'</button></div>'+
    '<div class="note" id="text"></div><div class="small">'+(i+1)+' / '+items.length+'</div>'+
    '<div class="actions"><button class="ghost" id="remove">取下</button><button class="gold" id="getcard">制成贺卡</button></div>')
   if(item.image){
     const img=document.createElement('img');img.src=item.image.toDataURL('image/jpeg',.89)
     $('item').appendChild(img)
   }else $('item').innerHTML=icon('wish')
   $('text').textContent=item.text
   if(items.length===1)$('prev').hidden=$('next').hidden=true
   $('prev').onclick=()=>show(items[(i+items.length-1)%items.length].key)
   $('next').onclick=()=>show(items[(i+1)%items.length].key)
   $('getcard').onclick=()=>card(item)
   $('remove').onclick=()=>{
     open('tree','取下这份回忆？','<p>从树上取下后，这份回忆会从当前页面删除。</p><div class="actions"><button class="ghost" id="cancel">保留</button><button class="gold" id="ok">确认取下</button></div>')
     $('cancel').onclick=()=>show(key)
     $('ok').onclick=()=>{items.splice(i,1);chosen=items[0];update(items,false);if(items.length)show(items[0].key);else{close();notify('已从树上取下')}}
   }
 }
 function add(withPhoto){
   if(items.length>=12){notify('树上已挂满 12 份回忆，可以先取下一份');show(items[0].key);return}
   open(withPhoto?'photo':'wish',withPhoto?'挂上照片':'写下心愿',
    (withPhoto?'<input id="file" type="file" hidden accept="image/*"><button class="ghost" id="browse">'+icon('photo')+'选择照片</button><div id="thumb"></div>':'')+
    '<textarea maxlength="56" rows="3" id="message" aria-label="留言" placeholder="'+(withPhoto?'给这一刻留句话吧（选填）':'这个圣诞，我希望……')+'"></textarea>'+
    '<p class="small" id="privacy">最多 56 字。回忆只留在当前页面，刷新前记得保存贺卡。</p>'+link()+
    '<div class="actions"><button class="gold" id="hang" disabled>挂到圣诞树上</button></div>')
   let image=null
   const message=$('message'),hang=$('hang')
   function ready(){hang.disabled=withPhoto?!image:!message.value.trim()}
   if($('all'))$('all').onclick=()=>show(items[0].key)
   message.oninput=ready
   if(withPhoto){
     const thumb=$('thumb'),file=$('file'),privacy=$('privacy')
     $('browse').onclick=()=>file.click()
     file.onchange=async()=>{
       if(!file.files.length)return
       image=null;ready();thumb.replaceChildren()
       try{
         image=await photo(file.files[0])
         image.style.cssText='display:block;max-height:156px;max-width:100%;margin:15px auto;border-radius:6px'
         thumb.appendChild(image);ready()
       }catch{privacy.textContent='无法读取这张照片，请重选 JPG、PNG 或 WebP 图片。'}
     }
   }else message.focus()
   hang.onclick=()=>{
     chosen={key:nextKey++,text:message.value.trim(),image,frame:frame(image)}
     items.unshift(chosen);close();update(items,true)
     notify('已挂上圣诞树，点击它可以再看')
   }
 }
 return {add,show,get chosen(){return chosen}}
}

export function makeCard(item,redraw){
 const w=innerWidth,h=innerHeight,scale=Math.min(3,Math.max(1,2160/Math.max(w,h)))
 const c=canvas(Math.round(w*scale),Math.round(h*scale))
 c.scale(scale,scale)
 const bg=$('land')
 if(getComputedStyle(bg).objectFit==='cover')cover(c,bg,0,0,w,h)
 else c.drawImage(bg,0,0,w,h)
 redraw()
 c.drawImage($('tree'),0,0,w,h);c.drawImage($('fx'),0,0,w,h)
 const sh=c.createLinearGradient(0,h*.72,0,h);sh.addColorStop(0,'#01081800');sh.addColorStop(1,'#03091ce6')
 c.fillStyle=sh;c.fillRect(0,0,w,h)
 const margin=Math.min(w,h)*.018
 c.strokeStyle='#ffdf9c8c';c.lineWidth=1;c.strokeRect(margin,margin,w-2*margin,h-2*margin)
 const phone=w/h<.95
 const size=Math.min(h*.06,w*.071)
 c.textAlign=phone?'center':'left';c.font=size+'px Vibes';c.fillStyle='#ffe2a1'
 c.shadowColor='#07132b';c.shadowBlur=5
 c.fillText('Merry Christmas',phone?w/2:w*.041,phone?h*.086:h*.112)
 if(item?.image){
   const fw=Math.min(w*.21,h*.235)
   c.save();c.translate(w-(fw*.76+margin),h*(phone?.76:.71));c.rotate(.095)
   c.fillStyle='#fff7e2';c.fillRect(-fw*.56,-fw*.56,fw*1.12,fw*1.18)
   const g=Math.min(fw/item.image.width,fw/item.image.height)
   const a=g*item.image.width,b=g*item.image.height
   c.drawImage(item.image,-a*.5,-b*.5,a,b);c.restore()
 }
 const text=item?.text||'愿你岁岁平安，所愿皆成真'
 const font=Math.min(h*.032,w*.041,h*2.4/Math.max(1,text.length))
 c.font=font+'px "Songti SC","SimSun",serif';c.textAlign='center';c.fillStyle='#ffefca'
 const rows=['']
 for(const ch of text.replace(/\s+/g,' ')){
    if(c.measureText(rows.at(-1)+ch).width>w*.82)rows.push(ch)
    else rows[rows.length-1]+=ch
 }
 rows.forEach((row,i)=>c.fillText(row,w/2,h*.926+(i-(rows.length-1)*.5)*font*1.48))
 return c.canvas
}
