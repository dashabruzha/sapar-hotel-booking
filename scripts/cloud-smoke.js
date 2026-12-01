const fs=require('node:fs');
const assert=require('node:assert/strict');
const base=process.env.SMOKE_URL||'https://sapar-hotel-booking.vercel.app';
const results=[];let token,hotel,booking;
async function request(path,method='GET',body,auth=false){const r=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(90000)});return {status:r.status,headers:Object.fromEntries(r.headers),data:r.status===204?null:await r.json()};}
async function check(name,fn){await fn();results.push({name,status:'passed'});console.log('PASS '+name);}
(async()=>{
await check('Vercel health reports Atlas connected',async()=>{const r=await request('/health');assert.equal(r.status,200);assert.equal(r.data.database,'connected')});
await check('Render health reports Atlas connected',async()=>{const r=await fetch('https://sapar-hotel-booking.onrender.com/health');assert.equal(r.status,200);assert.equal((await r.json()).database,'connected')});
await check('Cloud catalog contains eight hotels',async()=>{const r=await request('/api/hotels');assert.equal(r.status,200);assert.equal(r.data.pagination.total,8);hotel=r.data.items[0]._id});
await check('Filters sorting and pagination work through Vercel',async()=>{const r=await request('/api/hotels?city='+encodeURIComponent('Алматы')+'&sort=price_asc&limit=1');assert.equal(r.data.pagination.total,2);assert.equal(r.data.items[0].price,29000)});
await check('Protected bookings reject missing JWT with 401',async()=>assert.equal((await request('/api/bookings')).status,401));
await check('Guest login returns JWT',async()=>{const r=await request('/api/auth/login','POST',{email:process.env.SMOKE_EMAIL,password:process.env.SMOKE_PASSWORD});assert.equal(r.status,200);assert.equal(r.data.user.role,'guest');token=r.data.token;assert.ok(token)});
await check('Authenticated profile excludes password hash',async()=>{const r=await request('/api/auth/profile','GET',null,true);assert.equal(r.status,200);assert.equal(r.data.passwordHash,undefined)});
await check('Guest hotel creation is forbidden with 403',async()=>assert.equal((await request('/api/hotels','POST',{},true)).status,403));
await check('Past booking dates rejected with 400',async()=>assert.equal((await request('/api/bookings','POST',{hotel,room:'Стандарт',guests:2,checkIn:'2020-01-01',checkOut:'2020-01-02'},true)).status,400));
const d=new Date();d.setUTCDate(d.getUTCDate()+35);const checkIn=d.toISOString().slice(0,10);d.setUTCDate(d.getUTCDate()+2);const checkOut=d.toISOString().slice(0,10);
await check('Cloud booking is created with server price',async()=>{const r=await request('/api/bookings','POST',{hotel,room:'Стандарт',guests:2,checkIn,checkOut,total:1},true);assert.equal(r.status,201);assert.equal(r.data.total,85000);booking=r.data._id});
await check('Booking persists in authenticated history',async()=>{const r=await request('/api/bookings','GET',null,true);assert.ok(r.data.some(b=>b._id===booking))});
await check('Cancellation is persisted in Atlas',async()=>{const r=await request('/api/bookings/'+booking+'/cancel','PATCH',undefined,true);assert.equal(r.status,200);assert.equal(r.data.status,'cancelled');const list=await request('/api/bookings','GET',null,true);assert.equal(list.data.find(b=>b._id===booking).status,'cancelled')});
const evidence={executedAt:new Date().toISOString(),frontend:base,backend:'https://sapar-hotel-booking.onrender.com',results};fs.writeFileSync('docs/cloud-test-results.json',JSON.stringify(evidence,null,2));console.log(results.length+' cloud checks passed');
})().catch(e=>{console.error(e.message);process.exitCode=1});
