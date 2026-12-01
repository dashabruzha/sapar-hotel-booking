// Same-origin gateway: the Vue client uses /api, while Express stays on Render.
module.exports=async function proxy(req,res){
 res.setHeader('Cache-Control','no-store');
 const backend=process.env.BACKEND_URL;
 if(!backend)return res.status(503).json({error:'Не настроено подключение к серверу'});
 const incoming=new URL(req.url,'https://sapar.invalid');
 const endpoint=req.query?.endpoint||incoming.searchParams.get('endpoint');
 if(typeof endpoint!=='string'||!(/^(health|api\/[a-zA-Z0-9_/-]+)$/.test(endpoint))||endpoint==='api/proxy')return res.status(400).json({error:'Некорректный адрес API'});
 const base=new URL(backend);
 if(base.protocol!=='https:'&&process.env.NODE_ENV==='production')return res.status(503).json({error:'Для сервера требуется HTTPS'});
 const url=new URL('/'+endpoint,base);
 for(const [key,value]of incoming.searchParams)if(key!=='endpoint')url.searchParams.append(key,value);
 const headers={'accept':'application/json','accept-encoding':'identity'};
 for(const key of ['authorization','content-type','origin'])if(req.headers[key])headers[key]=req.headers[key];
 try{
  const response=await fetch(url,{method:req.method,headers,body:['GET','HEAD'].includes(req.method)?undefined:typeof req.body==='string'?req.body:JSON.stringify(req.body||{}),redirect:'error',signal:AbortSignal.timeout(55000)});
  res.status(response.status);
  for(const key of ['content-type','x-cache','x-content-type-options','retry-after','ratelimit-policy','ratelimit'])if(response.headers.has(key))res.setHeader(key,response.headers.get(key));
  if(req.method==='HEAD'||response.status===204)return res.end();
  return res.send(Buffer.from(await response.arrayBuffer()));
 }catch{return res.status(502).json({error:'Сервер временно недоступен. Попробуйте через минуту'});}
};
