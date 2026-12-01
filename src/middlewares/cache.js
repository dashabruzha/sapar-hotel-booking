const entries=new Map();
function cache(req,res,next){const key=req.originalUrl;const value=entries.get(key);if(value&&value.until>Date.now()){res.set('X-Cache','HIT');return res.json(value.data);}const send=res.json.bind(res);res.json=data=>{if(res.statusCode===200){if(entries.size>200)entries.clear();entries.set(key,{data,until:Date.now()+60000});res.set('X-Cache','MISS');}return send(data);};next();}
module.exports={cache,invalidate:()=>entries.clear()};
