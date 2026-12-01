// Изолированная демонстрация СРО №3. Опубликованную базу не использует.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const mongoose=require('mongoose'),bcrypt=require('bcryptjs');
const {MongoMemoryServer}=require('mongodb-memory-server-core');
const {Hotel,User,Booking}=require('../src/models');
const OUT=path.resolve('docs/sro3');fs.mkdirSync(OUT,{recursive:true});
process.env.JWT_SECRET=require('node:crypto').randomBytes(48).toString('hex');
const results=[],steps=[];let mongo,server,viewer;
const record=(name,ok)=>{assert.ok(ok,name);results.push({name,passed:true})};
const safe=x=>JSON.parse(JSON.stringify(x));
(async()=>{
 mongo=await MongoMemoryServer.create({instance:{port:27029,dbPath:path.resolve('.local/sro3-mongo'),dbName:'sapar_sro3',storageEngine:'wiredTiger'},binary:{systemBinary:path.resolve('.local/bin/mongod.exe'),version:'7.0.24'}});
 await mongoose.connect(mongo.getUri('sapar_sro3'));await Promise.all([Hotel.init(),User.init(),Booking.init()]);
 if(await Hotel.countDocuments()===0)await Hotel.insertMany(require('../public/hotels.json'));
 const password=require('node:crypto').randomBytes(18).toString('hex');
 await User.findOneAndUpdate({email:'sro3-admin@example.com'},{name:'Администратор СРО 3',role:'admin',passwordHash:await bcrypt.hash(password,10)},{upsert:true,new:true,runValidators:true});
 server=require('../app').listen(3001,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 async function req(route,method='GET',body,token){const r=await fetch('http://127.0.0.1:3001'+route,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});return {status:r.status,body:r.status===204?null:await r.json()}}
 const login=await req('/api/auth/login','POST',{email:'sro3-admin@example.com',password});const token=login.body.token;record('Вход администратора',login.status===200);
 const baseCount=await Hotel.countDocuments();const sample={...require('../public/hotels.json')[0],_id:undefined,name:'Sapar SRO 3 '+Date.now(),price:15000,rooms:[{name:'Стандарт',capacity:2,count:3,multiplier:1}]};
 const health=await req('/health');record('Соединение Express и MongoDB',health.body.database==='connected');
 steps.push({id:'connection',title:'Подключение и коллекции',request:'GET /health',response:health,db:{database:mongoose.connection.name,collections:(await mongoose.connection.db.listCollections().toArray()).map(x=>x.name).sort(),hotelsBefore:baseCount,mongoose:mongoose.version,mongodb:(await mongoose.connection.db.admin().serverInfo()).version}});
 let r=await req('/api/hotels','POST',sample,token);record('CREATE: HTTP 201',r.status===201);const id=r.body._id;record('CREATE: документ сохранен',!!await Hotel.exists({_id:id}));steps.push({id:'create',title:'CREATE: создание отеля',request:'POST /api/hotels',input:sample,response:r,db:{exists:!!await Hotel.exists({_id:id}),count:await Hotel.countDocuments()}});
 r=await req('/api/hotels/'+id);record('READ: HTTP 200 и тот же ObjectId',r.status===200&&r.body._id===id);steps.push({id:'read',title:'READ: чтение документа',request:'GET /api/hotels/'+id,response:r,db:{sameObjectId:r.body._id===id}});
 r=await req('/api/hotels/'+id,'PUT',{...sample,price:18500},token);const saved=await Hotel.findById(id).lean();record('UPDATE: HTTP 200',r.status===200);record('UPDATE: цена 18500 в базе',saved.price===18500);steps.push({id:'update',title:'UPDATE: изменение цены',request:'PUT /api/hotels/'+id,input:{price:18500,note:'Остальные обязательные поля переданы без изменения'},response:r,db:{price:saved.price,updatedAt:saved.updatedAt}});
 const bad=await req('/api/hotels','POST',{...sample,price:-1},token);record('Неверная цена: HTTP 400',bad.status===400);const noAuth=await req('/api/hotels','POST',sample);record('Без JWT: HTTP 401',noAuth.status===401);record('Ошибочные запросы не добавили документы',await Hotel.countDocuments()===baseCount+1);
 steps.push({id:'validation',title:'Валидация и права доступа',checks:[{request:'POST /api/hotels, price: -1',response:bad},{request:'POST /api/hotels без JWT',response:noAuth}],db:{count:await Hotel.countDocuments(),expected:baseCount+1}});
 r=await req('/api/hotels/'+id,'DELETE',undefined,token);record('DELETE: HTTP 204',r.status===204);const after=await req('/api/hotels/'+id);record('DELETE: повторное чтение 404',after.status===404);record('DELETE: документа нет в MongoDB',!await Hotel.exists({_id:id}));record('Число отелей восстановлено',await Hotel.countDocuments()===baseCount);
 steps.push({id:'delete',title:'DELETE: удаление тестового отеля',request:'DELETE /api/hotels/'+id,response:r,readAfterDelete:after,db:{exists:!!await Hotel.exists({_id:id}),count:await Hotel.countDocuments(),before:baseCount}});
 const indexes=await Hotel.collection.indexes();record('Составной индекс city и price',indexes.some(x=>x.key.city===1&&x.key.price===1));const byCity=await Hotel.aggregate([{$group:{_id:'$city',hotels:{$sum:1},averagePrice:{$avg:'$price'}}},{$sort:{_id:1}}]);
 steps.push({id:'indexes',title:'Индексы и агрегация',indexes:indexes.map(x=>({name:x.name,key:x.key})),byCity});
 const report={executedAt:new Date().toISOString(),database:'sapar_sro3',uri:'mongodb://127.0.0.1:27029/sapar_sro3',api:'http://127.0.0.1:3001',results,steps:safe(steps)};fs.writeFileSync(path.join(OUT,'evidence.json'),JSON.stringify(report,null,2));
 const express=require('express'),v=express();const esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
 v.get('/',(req,res)=>{const step=steps.find(x=>x.id===req.query.step);res.send(`<!doctype html><html lang="ru"><meta charset="utf-8"><title>Sapar: протокол СРО 3</title><style>body{margin:0;background:#f3f5f6;color:#142b31;font:16px Arial}main{max-width:1050px;margin:28px auto;padding:26px;background:white;border-radius:16px}h1{font-size:27px;margin:12px 0}small{color:#52666c}nav{margin:20px 0;display:flex;gap:12px;flex-wrap:wrap}a{color:#08665f}pre{font:14px/1.45 Consolas,monospace;background:#f0f5f5;padding:16px;border-radius:10px;white-space:pre-wrap;overflow-wrap:anywhere}.ok{color:#146b46}footer{margin-top:18px;color:#52666c}</style><main><small>SAPAR · СРО №3 · Бружа Дарья, ИИ-402</small><h1>${esc(step?step.title:'MongoDB и серверное приложение')}</h1><p>Фактический протокол запросов к Express и проверок через Mongoose. Это учебная страница результатов, не MongoDB Compass.</p><nav>${steps.map(x=>`<a href="/?step=${x.id}">${x.id}</a>`).join('')}</nav>${step?`<pre>${esc(JSON.stringify(step,null,2))}</pre>`:`<p class="ok">Проверки: ${results.length} из ${results.length} успешно</p><pre>${esc(JSON.stringify({database:report.database,uri:report.uri,api:report.api,executedAt:report.executedAt,results},null,2))}</pre>`}<footer>Отдельная локальная база sapar_sro3. Данные опубликованного сайта не изменяются.</footer></main></html>`)});
 viewer=v.listen(3002,'127.0.0.1');console.log(JSON.stringify({checks:results.length,evidence:path.join(OUT,'evidence.json'),viewer:'http://127.0.0.1:3002',compass:report.uri}));
 const stop=async()=>{viewer.close();server.close();await mongoose.disconnect();await mongo.stop();process.exit(0)};process.on('SIGINT',stop);process.on('SIGTERM',stop);
})().catch(async e=>{console.error(e);await mongoose.disconnect();if(mongo)await mongo.stop();process.exit(1)});
