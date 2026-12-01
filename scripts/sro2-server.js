// Локальный стенд СРО №2. Облачную базу и настройки сайта не использует.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const mongoose=require('mongoose'),bcrypt=require('bcryptjs'),{MongoMemoryServer}=require('mongodb-memory-server-core');
const {Hotel,User,Booking}=require('../src/models');
const dir=path.resolve('docs/sro2');fs.mkdirSync(dir,{recursive:true});fs.mkdirSync('.local/sro2-mongo',{recursive:true});
process.env.JWT_SECRET=crypto.randomBytes(48).toString('hex');
let mongo,api,viewer;
(async()=>{
 mongo=await MongoMemoryServer.create({instance:{port:27030,dbPath:path.resolve('.local/sro2-mongo'),dbName:'sapar_sro2',storageEngine:'wiredTiger'},binary:{version:'7.0.24',systemBinary:path.resolve('.local/bin/mongod.exe')}});
 await mongoose.connect(mongo.getUri('sapar_sro2'));await Promise.all([Hotel.init(),User.init(),Booking.init()]);
 if(await Hotel.countDocuments()===0)await Hotel.insertMany(require('../public/hotels.json'));
 const password=crypto.randomBytes(18).toString('hex');
 await User.findOneAndUpdate({email:'sro2-guest@example.com'},{name:'Гость СРО 2',role:'guest',passwordHash:await bcrypt.hash(password,10)},{upsert:true,new:true,runValidators:true});
 fs.writeFileSync('.local/sro2.postman_environment.json',JSON.stringify({name:'Sapar SRO 2 local only',values:[{key:'base',value:'http://127.0.0.1:3003',enabled:true},{key:'email',value:'sro2-guest@example.com',enabled:true},{key:'password',value:password,enabled:true}]}));
 const app=require('../app');api=app.listen(3003,'127.0.0.1');
 const express=require('express'),v=express();const esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
 v.get('/',(req,res)=>{
  const file=path.join(dir,'evidence.json');if(!fs.existsSync(file))return res.send('Ожидается запуск коллекции Postman CLI.');
  const e=JSON.parse(fs.readFileSync(file));const key=req.query.part||'summary';
  const groups={summary:e.summary,routes:e.executions.filter(x=>['Health','Student','About','Catalog','Hotel detail'].includes(x.name)),access:e.executions.filter(x=>['No JWT','Profile','Guest cannot create'].includes(x.name)),errors:e.executions.filter(x=>['Invalid id','Missing hotel','Invalid query','Malformed JSON','Unknown route'].includes(x.name)),middleware:e.executions.filter(x=>['Security headers','Cache first','Cache second','Static site'].includes(x.name))};
  const data=req.query.request!==undefined?e.executions[Number(req.query.request)]:(groups[key]||e.summary);
  res.send(`<!doctype html><html lang="ru"><meta charset="utf-8"><title>Sapar: Postman CLI, СРО 2</title><style>body{margin:0;background:#f3f3f3;font:16px Arial;color:#111}main{max-width:1050px;margin:24px auto;padding:26px;background:#fff;border:1px solid #222}h1{font-size:26px}nav{display:flex;gap:20px;margin:20px 0}a{color:#111}pre{font:15px/1.4 Consolas,monospace;background:#f4f4f4;padding:16px;white-space:pre-wrap;overflow-wrap:anywhere}small{color:#333}</style><main><small>SAPAR · СРО №2 · Бружа Дарья, ИИ-402</small><h1>Тестирование API в Postman CLI</h1><p>Реальный результат запуска коллекции Postman. Страница отображает сохраненный протокол CLI, а не окно настольного Postman.</p><nav>${Object.keys(groups).map(x=>`<a href="/?part=${x}">${x}</a>`).join('')}</nav><h2>${esc(key)}</h2><pre>${esc(JSON.stringify(data,null,2))}</pre><small>API http://127.0.0.1:3003. Отдельная учебная база sapar_sro2.</small></main></html>`);
 });viewer=v.listen(3004,'127.0.0.1');
 console.log(JSON.stringify({api:'http://127.0.0.1:3003',viewer:'http://127.0.0.1:3004',database:'sapar_sro2',node:process.version,express:require('express/package.json').version}));
 const stop=async()=>{viewer.close();api.close();await mongoose.disconnect();await mongo.stop();process.exit(0)};process.on('SIGINT',stop);process.on('SIGTERM',stop);
})().catch(e=>{console.error(e.message);process.exit(1)});
