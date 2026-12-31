// Bridge Fetch Request/Response to the same application handler tested locally.
// Only /api/* and /healthz are accepted; never serve backend source files.
export function edgeHandler(handler){
 return async function(req){
  const url=new URL(req.url),match=url.pathname.match(/(?:^|\/)mahesh-api(\/.*)$/),route=match?match[1]:url.pathname;
  if(route!=='/healthz'&&!route.startsWith('/api/'))return Response.json({error:'Not found.'},{status:404});
  if(!['GET','POST'].includes(req.method))return Response.json({error:'Method not allowed.'},{status:405});
  const headers=Object.fromEntries(req.headers),out=new Headers(),chunks=[];
  const raw={method:req.method,url:route+url.search,headers,socket:{remoteAddress:'edge'},async *[Symbol.asyncIterator](){if(req.body){const reader=req.body.getReader();try{while(true){const {done,value}=await reader.read();if(done)break;yield value;}}finally{await reader.cancel().catch(()=>{});reader.releaseLock();}}}};
  const res={status:200,headersSent:false,setHeader(k,v){out.set(k,String(v));},writeHead(status,values={}){this.status=status;this.headersSent=true;for(const [k,v] of Object.entries(values))out.set(k,String(v));},end(value){this.headersSent=true;if(value!==undefined)chunks.push(value);}};
  await handler(raw,res);return new Response(chunks[0]??null,{status:res.status,headers:out});
 };
}
