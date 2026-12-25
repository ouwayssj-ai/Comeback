import {build} from 'esbuild'
import {cp,rm} from 'node:fs/promises'
await rm('dist',{recursive:true,force:true})
await cp('public','dist',{recursive:true})
await build({entryPoints:{app:'src/main.tsx'},outdir:'dist',bundle:true,jsx:'automatic',minify:true,external:['/hero.webp','/paths.webp','/dawn.webp'],target:'es2022',loader:{'.woff2':'file','.woff':'file'},legalComments:'eof',define:{'process.env.NODE_ENV':'"production"'}})
