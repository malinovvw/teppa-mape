import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {statSync} from 'node:fs'
import {build,publicDir,policy} from './build.mjs'

const types = {html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8',svg:'image/svg+xml',woff2:'font/woff2',webp:'image/webp',jpg:'image/jpeg',jpeg:'image/jpeg',avif:'image/avif',png:'image/png',txt:'text/plain; charset=utf-8'}
const port = Number(process.env.PORT || 4173)
const changed = () => statSync(new URL('content.json',import.meta.url)).mtimeMs
let previous = changed()
let files=build()
createServer(async(req,res)=>{
  try {
    if (!['GET','HEAD'].includes(req.method)) return res.writeHead(405,{'Allow':'GET, HEAD'}).end()
    const path = new URL(req.url,'http://127.0.0.1').pathname.slice(1) || 'index.html'
    const type = types[path.split('.').pop()]
    if(path.endsWith('.html') && previous!==changed()) {
      files=build()
      previous = changed()
    }
    if(!type || !files.has(path)) return res.writeHead(404).end()
    const file = await readFile(new URL(path,publicDir))
    if(path.endsWith('.html')) res.setHeader('Content-Security-Policy',policy+"; frame-ancestors 'none'")
    res.writeHead(200,{'Content-Type':type, 'Referrer-Policy':'no-referrer','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
    res.end(file)
  } catch(e) {
    if(e.code==='ENOENT') return res.writeHead(404).end()
    console.error(e.message)
    res.writeHead(500,{'Content-Type':'text/plain; charset=utf-8'}).end('Check content.json in the project.')
  }
}).listen(port,'127.0.0.1',()=>console.log('Terra & Mari   http://localhost:'+port+'/'))
