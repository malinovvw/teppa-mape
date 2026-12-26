import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {statSync} from 'node:fs'
import {build} from './build.mjs'

const types = {html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8',svg:'image/svg+xml',woff2:'font/woff2',webp:'image/webp',jpg:'image/jpeg',jpeg:'image/jpeg',avif:'image/avif',png:'image/png',txt:'text/plain; charset=utf-8'}
const port = Number(process.env.PORT || 4173)
const changed = () => statSync(new URL('content.json',import.meta.url)).mtimeMs
let previous = changed()
build()
createServer(async(req,res)=>{
  try {
    const path = new URL(req.url,'http://127.0.0.1').pathname.slice(1) || 'index.html'
    const type = types[path.split('.').pop()]
    if(!type || !/^(?:index\.html|(?:tokens|style)\.css|site\.js|assets\/[\w/-]+\.[a-z0-9]+)$/.test(path)) {
      res.writeHead(404).end()
      return
    }
    if(path==='index.html' && previous!==changed()) {
      build()
      previous = changed()
    }
    const file = await readFile(new URL(path,import.meta.url))
    res.writeHead(200,{'Content-Type':type, 'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
    res.end(file)
  } catch(e) {
    if(e.code==='ENOENT') return res.writeHead(404).end()
    console.error(e.message)
    res.writeHead(500,{'Content-Type':'text/plain; charset=utf-8'}).end('Check content.json in the project.')
  }
}).listen(port,'127.0.0.1',()=>console.log('Terra & Mari   http://localhost:'+port+'/'))
