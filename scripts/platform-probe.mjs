const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"};
export default {async fetch(request,env){
 const path=new URL(request.url).pathname;
 if(request.method!=='GET'||!['/','/check','/healthz'].includes(path))return new Response('Not found',{status:404,headers});
 if(path==='/healthz')return Response.json({status:'ok',build:'m0'},{headers});
 const detected={id:request.headers.has('oai-authenticated-user-id'),email:request.headers.has('oai-authenticated-user-email'),authorization:request.headers.has('authorization')};
 let d1=false,r2=false,fts5=false,batch=false;
 try{d1=(await env.DB.prepare('SELECT 1 AS ok').first()).ok===1;}catch{}
 try{batch=(await env.DB.batch([env.DB.prepare('SELECT 1 AS ok'),env.DB.prepare('SELECT 2 AS ok')])).every(result=>result.success);}catch{}
 try{fts5=(await env.DB.prepare('SELECT fts5_source_id() AS value').first()).value.length>0;}catch{}
 try{r2=!(await env.ASSETS.head('nonexistent-flatbed-m0-probe'));}catch{}
 return Response.json({detected,d1,batch,fts5,r2},{headers});
}};
