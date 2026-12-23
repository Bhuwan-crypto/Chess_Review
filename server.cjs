'use strict'
const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const host='127.0.0.1',port=48731,origin='http://'+host+':'+port
const page=path.join(__dirname,'Chess Review.html')
const cache=new Map()
let chain=Promise.resolve()
async function chess(pathname){
 const stored=cache.get(pathname)
 if(stored&&Date.now()-stored.time<300000)return stored
 const url='https://api.chess.com/pub/player/'+pathname
 const result=await fetch(url,{headers:{'User-Agent':'ChessReview/1.0 (local public chess game viewer)','Accept':'application/json'},signal:AbortSignal.timeout(30000),redirect:'error'})
 if(!result.ok)return {status:result.status,body:'{}'}
 const body=await result.text()
 JSON.parse(body)
 const row={status:200,body,time:Date.now()}
 if(cache.size>=6)cache.delete(cache.keys().next().value)
 cache.set(pathname,row)
 return row
}
const server=http.createServer(async(req,res)=>{
 const from=req.headers.origin
 if(req.headers.host!==host+':'+port||(from&&from!=='null'&&from!==origin)){res.writeHead(403);res.end();return}
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Cache-Control','no-store')
 if(from==='null')res.setHeader('Access-Control-Allow-Origin','null')
 if(req.method==='OPTIONS'){res.writeHead(204,{'Access-Control-Allow-Methods':'GET'});res.end();return}
 if(req.method!=='GET'){res.writeHead(405);res.end();return}
 const resource=req.url.split('?')[0]
 const assets=new Map([['/sw.js','text/javascript'],['/manifest.webmanifest','application/manifest+json'],
   ...[180,192,512].map(n=>['/icon-'+n+'.png','image/png'])])
 if(assets.has(resource)){
   const file=path.join(__dirname,resource.slice(1))
   if(!fs.existsSync(file)){res.writeHead(404);res.end();return}
   res.writeHead(200,{'Content-Type':assets.get(resource)})
   fs.createReadStream(file).pipe(res);return
 }
 if(resource==='/'||resource==='/index.html'||resource==='/Chess%20Review.html'){
   if(!fs.existsSync(page)){res.writeHead(404);res.end();return}
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'})
   fs.createReadStream(page).pipe(res);return
 }
 const m=req.url.match(/^\/player\/([a-z0-9_-]{1,50}\/games\/(?:archives|\d{4}\/(?:0[1-9]|1[0-2])))$/)
 if(!m){res.writeHead(404);res.end();return}
 const task=chain.then(()=>chess(m[1]))
 chain=task.catch(()=>{})
 try{
   const result=await task
   res.writeHead(result.status,{'Content-Type':'application/json; charset=utf-8'})
   res.end(result.body)
 }catch{res.writeHead(502);res.end('{}')}
})
server.on('error',e=>{console.log(e.code==='EADDRINUSE'?'The local port is already in use.':'Could not start Chess Review. '+e.message);process.exitCode=1})
server.listen(port,host,()=>console.log('Chess Review is ready. Keep this window open while browsing profiles. Press Ctrl+C to stop.'))
