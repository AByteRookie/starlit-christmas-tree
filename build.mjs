import {build} from 'esbuild'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read=x=>fs.readFileSync(x,'utf8')
const b64=x=>fs.readFileSync(x,'base64')
const wm='node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal'
const dev=process.argv.includes('--quick')
const out=dev?'demo.html':process.argv[2]||'星愿圣诞树.html'
const code=(await build({absWorkingDir:process.cwd(),entryPoints:['src/app.js'],bundle:true,write:false,minify:!dev,format:'iife',target:'es2020'})).outputFiles[0].text
const pack={'wasm':wm+'.wasm','loader':wm+'.js','model':'assets/hand_landmarker.task'}
const weights=dev?'':Object.entries(pack).map(([k,v])=>'<script type="application/octet-stream" id="'+k+'">'+b64(v)+'</script>').join('')
const rights=['node_modules/three/LICENSE','node_modules/@fontsource/great-vibes/LICENSE','assets/Apache-2.0.txt'].filter(x=>fs.existsSync(x)).map(read).join('\n')
const html=read('src/app.html').replace('@styles',()=>read('src/app.css')).replace('@fontData',()=>b64('node_modules/@fontsource/great-vibes/files/great-vibes-latin-400-normal.woff2')).replace('@landscape',()=>b64('assets/winter.png')).replace('@app',()=>code.replace(/<\/script/gi,'<\\/script')).replace('@weights',()=>weights).replace('@licenses',()=>rights)
fs.writeFileSync(out,html)
console.log(out,Math.round(html.length/1024)+' KB')
