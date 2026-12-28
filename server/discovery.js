// Public assets have no account data. Never proxy an arbitrary private path.
const files=new Set([
 '/', '/index.html', '/app.js', '/app.css', '/app.webmanifest','/app-en.webmanifest', '/sw.js',
 '/brand.svg','/mark.svg','/icon192.png','/icon512.png','/robots.txt',
 '/hero.webp','/launch.webp','/paths.webp','/mountain.webp','/dawn.webp','/climb-ridge.webp'
])
export function discovery(req,env){
 const {origin,protocol,pathname}=new URL(req.url)
 if(env.MODE!=='private'||!['off','managed'].includes(env.SALES)||protocol!=='https:'||
    !env.PUBLIC_ORIGIN||origin!==env.PUBLIC_ORIGIN||!['GET','HEAD'].includes(req.method))return null
 if(files.has(pathname)||/^\/[a-zA-Z0-9._-]+\.woff2?$/.test(pathname))return 'asset'
 return pathname==='/api/me'?'guest':null
}
export function guest(){
 return {local:true,private:false,profile:null,sales:false,admin:false,mail:false,info:{},capacity:{full:false,limit:25}}
}
