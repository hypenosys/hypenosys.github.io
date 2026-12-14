'use strict';
// Operator-only local HTTP pilot, never a browser/session boundary or public listener.
const http=require('node:http');
const {createObservationReader}=require('./reader.cjs');
const PATH='/v1/observations/labdeck';
const denied={error:'ACCESS_DENIED'};
const unavailable={error:'OBSERVATION_UNAVAILABLE'};
function send(res,status,body){
  if(res.destroyed||res.writableEnded)return;
  const bytes=Buffer.from(JSON.stringify(body));
  res.writeHead(status,{
    'Content-Type':'application/json; charset=utf-8','Content-Length':bytes.length,
    'Cache-Control':'no-store','Pragma':'no-cache','X-Content-Type-Options':'nosniff',
    'Connection':'close',...(status===405?{'Allow':'GET'}:{})
  });
  res.end(bytes);
}
async function startLoopbackPilot({readPolicy,readLabDeck,fetcher,clock=Date.now,deadlineMs=20000}={}){
  if(!Number.isSafeInteger(deadlineMs)||deadlineMs<10||deadlineMs>20000)throw Error('invalid deadline');
  const read=createObservationReader({readPolicy,readLabDeck,fetcher,clock});
  let busy=false;
  const server=http.createServer({maxHeaderSize:4096,headersTimeout:5000,requestTimeout:5000,
    connectionsCheckingInterval:1000,keepAliveTimeout:1000},(req,res)=>{
    const headers=req.headersDistinct;
    const port=server.address().port;
    if(req.socket.remoteAddress!=='127.0.0.1'||
      headers.host?.length!==1||headers.host[0]!=='127.0.0.1:'+port||
      Object.keys(headers).some(k=>k==='origin'||k==='referer'||k==='cookie'||k==='forwarded'||
        k.startsWith('sec-fetch-')||k.startsWith('x-forwarded-'))||
      headers['transfer-encoding']||headers.expect||
      (headers['content-length']&&(headers['content-length'].length!==1||headers['content-length'][0]!=='0')))
      return send(res,403,denied);
    if(req.url!==PATH)return send(res,404,{error:'NOT_FOUND'});
    if(req.method!=='GET')return send(res,405,{error:'METHOD_NOT_ALLOWED'});
    if(headers.authorization?.length!==1||
      !/^Bearer (?:ghp_|gho_|ghu_|github_pat_)[A-Za-z0-9_]+$/.test(headers.authorization[0])||
      headers.authorization[0].length>1024)return send(res,403,denied);
    if(busy)return send(res,503,unavailable);
    busy=true;
    // Deadline limits the response, not an arbitrary uncooperative policy callback.
    // Keep the single-flight slot until the actual reader settles, even on disconnect.
    let timedOut=false;
    const timer=setTimeout(()=>{timedOut=true;send(res,503,unavailable);},deadlineMs);
    Promise.resolve().then(()=>read({workspace:'hypenosys',authorization:headers.authorization[0]}))
      .then(result=>{
        if(timedOut||res.destroyed)return;
        if(result?.status===403)return send(res,403,denied);
        if(result?.status!==200||!result.body||!Number.isFinite(Date.parse(result.body.expires_at))||
          Date.parse(result.body.expires_at)<=clock())return send(res,503,unavailable);
        if(Buffer.byteLength(JSON.stringify(result.body))>8192)return send(res,503,unavailable);
        send(res,200,result.body);
      }).catch(()=>send(res,503,unavailable)).finally(()=>{clearTimeout(timer);busy=false;});
  });
  server.maxConnections=8;
  server.maxRequestsPerSocket=1;
  server.setTimeout(25000,socket=>socket.destroy());
  server.on('checkContinue',(_req,res)=>send(res,403,denied));
  server.on('checkExpectation',(_req,res)=>send(res,403,denied));
  server.on('upgrade',(_req,socket)=>socket.destroy());
  server.on('connect',(_req,socket)=>socket.destroy());
  server.on('clientError',(_err,socket)=>socket.destroy());
  await new Promise((resolve,reject)=>{
    server.once('error',reject);server.listen({host:'127.0.0.1',port:0,exclusive:true},resolve);
  });
  return {origin:'http://127.0.0.1:'+server.address().port,
    close:()=>new Promise((resolve,reject)=>{
      server.close(err=>err?reject(err):resolve());server.closeAllConnections();
    })};
}
module.exports={startLoopbackPilot};
