// Сохраняет в документацию только безопасные результаты Postman CLI.
const fs=require('node:fs');const report=JSON.parse(fs.readFileSync('.local/sro2-run.json'));
const executions=report.run.executions.map(e=>{
 const status=e.response?.code;let body;try{body=JSON.parse(Buffer.from(e.response.stream.data||e.response.stream).toString())}catch{body='HTML или пустое тело'}
 if(body&&typeof body==='object'&&body.token)body.token='[JWT скрыт]';
 const headers=Object.fromEntries((e.response?.headers||[]).filter(h=>['content-type','x-content-type-options','x-cache','access-control-allow-origin','content-encoding'].includes(h.key.toLowerCase())).map(h=>[h.key,h.value]));
 const result={name:e.requestExecuted.name,method:e.requestExecuted.method,url:'http://127.0.0.1:3003/'+e.requestExecuted.url.path.join('/')+(e.requestExecuted.url.query.length?'?'+new URLSearchParams(e.requestExecuted.url.query.map(x=>[x.key,decodeURIComponent(x.value)])):''),status,ms:e.response?.responseTime,assertions:(e.tests||[]).map(a=>({name:a.name,passed:a.status==='passed'})),headers};
 if(['Health','Student','About','Invalid id','Missing hotel','Invalid query','Malformed JSON','Unknown route','No JWT','Profile','Guest cannot create'].includes(e.requestExecuted.name))result.body=body;
 if(e.requestExecuted.name==='Catalog')result.body={items:body.items.map(x=>({name:x.name,city:x.city,price:x.price})),pagination:body.pagination};
 if(e.requestExecuted.name==='Hotel detail')result.body={_id:body._id,name:body.name,city:body.city,price:body.price};
 return result;
});
const summary={runner:'Postman CLI',executedAt:new Date(report.run.meta.started).toISOString(),requests:report.run.summary.executedRequests,assertions:report.run.summary.tests,failures:report.run.summary.tests.failed,database:'sapar_sro2',api:'http://127.0.0.1:3003',node:process.version,express:require('express/package.json').version};
if(summary.failures||summary.assertions.failed)throw Error('Коллекция содержит ошибки');
fs.writeFileSync('docs/sro2/evidence.json',JSON.stringify({summary,executions},null,2));console.log(JSON.stringify(summary));


