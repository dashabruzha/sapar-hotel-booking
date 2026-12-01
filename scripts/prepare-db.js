const fs=require('node:fs'),zlib=require('node:zlib');
const url='https://fastdl.mongodb.org/windows/mongodb-windows-x86_64-7.0.24.zip';
async function range(start,end){const r=await fetch(url,{headers:{Range:`bytes=${start}-${end}`},signal:AbortSignal.timeout(120000)});if(r.status!==206)throw Error('Сервер загрузки не поддержал частичное скачивание: '+r.status);return Buffer.from(await r.arrayBuffer());}
async function prepare(){
 if(process.platform!=='win32'){console.log('На этой ОС MongoDB загрузится автоматически при запуске');return;}
 if(fs.existsSync('.local/bin/mongod.exe')){console.log('Локальный MongoDB уже готов');return;}
 console.log('Загрузка локального MongoDB 7.0.24 с официального сервера...');
 fs.mkdirSync('.local/bin',{recursive:true});
 const head=await fetch(url,{method:'HEAD',signal:AbortSignal.timeout(30000)});if(!head.ok)throw Error('MongoDB download '+head.status);
 const total=+head.headers.get('content-length');const b=await range(total-65536,total-1);let entry;
 for(let i=0;i<b.length-46;i++)if(b.readUInt32LE(i)===0x02014b50){const name=b.subarray(i+46,i+46+b.readUInt16LE(i+28)).toString();if(name.endsWith('/bin/mongod.exe')){entry={size:b.readUInt32LE(i+20),offset:b.readUInt32LE(i+42)};break;}}
 if(!entry)throw Error('Не найден mongod.exe');
 const header=await range(entry.offset,entry.offset+1023);const start=entry.offset+30+header.readUInt16LE(26)+header.readUInt16LE(28),chunk=4*1024*1024,jobs=[];
 for(let i=0;i<entry.size;i+=chunk)jobs.push(range(start+i,start+Math.min(i+chunk,entry.size)-1));
 const exe=zlib.inflateRawSync(Buffer.concat(await Promise.all(jobs)));fs.writeFileSync('.local/bin/mongod.exe',exe);console.log('MongoDB готов. Локальные данные сохраняются в .local/mongo');
}
module.exports=prepare;
if(require.main===module)prepare().catch(e=>{console.error(e.message);console.error('Альтернатива: укажите MONGODB_URI в .env для установленного MongoDB или Atlas.');process.exit(1)});
