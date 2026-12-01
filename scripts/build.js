const fs=require('node:fs');const path=require('node:path');
fs.mkdirSync('dist/assets',{recursive:true});
for(const f of fs.readdirSync('public')){if(fs.statSync(path.join('public',f)).isFile())fs.copyFileSync(path.join('public',f),path.join('dist',f));}
if(fs.existsSync('public/assets'))fs.cpSync('public/assets','dist/assets',{recursive:true});
const cloud=process.env.VERCEL==='1'||process.env.RENDER==='true'||process.env.NODE_ENV==='production';
fs.writeFileSync('dist/runtime-config.js','window.SAPAR_CONFIG='+JSON.stringify({demo:process.env.SAPAR_DEMO==='true',demoAccounts:!cloud})+';\n');
fs.copyFileSync('node_modules/vue/dist/vue.global.prod.js','dist/assets/vue.js');
console.log('Vue client built in dist');
