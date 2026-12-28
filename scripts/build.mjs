import {build} from 'esbuild'
import {cp,rm,readFile,writeFile} from 'node:fs/promises'
import sharp from 'sharp'
await rm('dist',{recursive:true,force:true})
await cp('public','dist',{recursive:true})
const manifest=JSON.parse(await readFile('public/app.webmanifest','utf8'))
// Same app ID and scope in both languages to avoid splitting installed apps.
await writeFile('dist/app-en.webmanifest',JSON.stringify({...manifest,lang:'en'}))
const mark=await readFile('public/mark.svg','utf8')
const inner=mark.replace(/^[\s\S]*?<svg[^>]*>/,'').replace(/<\/svg>\s*$/,'')
const wrap=(body,bg='',size=128,inset=10)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="${size}" height="${size}">${bg}<svg x="${inset}" y="${(128-(128-2*inset)*128/128)/2}" width="${128-2*inset}" height="${(128-2*inset)*128/128}" viewBox="0 0 128 128">${body}</svg></svg>`
const bg='<rect width="128" height="128" fill="#14100f"/>'
for(const n of [192,512]){
 const color=wrap(inner,bg,n,11)
 await sharp(Buffer.from(color)).png().toFile('dist/icon-v4-'+n+'.png')
 await sharp(Buffer.from(color)).png().toFile('dist/icon'+n+'.png')
}
await sharp(Buffer.from(wrap(inner,bg,512,24))).png().toFile('dist/maskable-v4-512.png')
await sharp(Buffer.from(wrap(inner.replace(/#c5ff38|#fff9f3/g,'#ffffff'),'',96,9))).png().toFile('dist/badge-v4.png')
await build({entryPoints:{app:'src/main.tsx'},outdir:'dist',bundle:true,jsx:'automatic',minify:true,external:['/hero.webp','/paths.webp','/dawn.webp','/climb-ridge.webp','/launch.webp','/mountain.webp'],target:'es2022',loader:{'.woff2':'file','.woff':'file'},legalComments:'eof',define:{'process.env.NODE_ENV':'"production"'}})
if(process.env.GITHUB_ACTIONS==='true')await import('./smoke.mjs')
