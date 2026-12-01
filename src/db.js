const mongoose=require('mongoose');
const fs=require('node:fs');
const path=require('node:path');
let local;
async function connectDB(){
 let uri=process.env.MONGODB_URI;
 if(process.env.NODE_ENV==='production'&&!uri)throw Error('MONGODB_URI is required in production');
 if(!uri){
  const {MongoMemoryServer}=require('mongodb-memory-server-core');
  const dbPath=path.resolve('.local/mongo');fs.mkdirSync(dbPath,{recursive:true});
  const systemBinary=path.resolve('.local/bin/mongod.exe');
  if(process.platform==='win32'&&!fs.existsSync(systemBinary))await require('../scripts/prepare-db')();
  local=await MongoMemoryServer.create({instance:{port:27028,dbPath,storageEngine:'wiredTiger',dbName:'sapar'},binary:{version:'7.0.24',...(fs.existsSync(systemBinary)?{systemBinary}:{})}});
  uri=local.getUri('sapar');
 }
 await mongoose.connect(uri,{serverSelectionTimeoutMS:15000});
 console.log('MongoDB подключена: '+mongoose.connection.name);
 return uri;
}
async function closeDB(){await mongoose.disconnect();if(local)await local.stop();}
module.exports={connectDB,closeDB};
