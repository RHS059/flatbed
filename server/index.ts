import {z} from 'zod'
import {type Env, identity, FlatbedError, createProject, getBoard, addPage, listProjects, nameSchema, project, missing} from './core'
import {assets} from 'virtual:flatbed-assets'
import {handleMCP} from './mcp'
import {enabled,connectionInput,issueConnection,listConnections,revokeConnection,visibleComponent} from './publishing'
import {sharingEnabled,shareStatus,publishShare,revokeShare,publicShare} from './sharing'
import {frameCSP,frameDocument,storeContent} from './content'
const security={
 'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
 'Permissions-Policy':'camera=(), microphone=(), geolocation=()',
 'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self'; frame-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'",
}
const json=(value:unknown,status=200)=>Response.json(value,{status,headers:security})
function redirect(path:string){return new Response(null,{status:303,headers:{...security,Location:path}})}
function htmlAsset(path:string){
 const item=assets[path];if(!item)throw missing()
 return new Response(Uint8Array.from(atob(item.value),x=>x.charCodeAt(0)),{headers:{...security,'Content-Type':item.type}})
}
async function body(request:Request,url:URL){
 if(request.headers.get('origin')!==url.origin||request.headers.get('x-flatbed-request')!=='1'||request.headers.get('content-type')?.split(';')[0]!=='application/json')throw new FlatbedError(403,'origin','Request rejected.')
 if(!request.body)throw new FlatbedError(400,'invalid_input','Expected a JSON body.')
 const reader=request.body.getReader();const decoder=new TextDecoder();let total=0,value=''
 while(true){const r=await reader.read();if(r.done)break;total+=r.value.length;if(total>8192){await reader.cancel();throw new FlatbedError(413,'too_large','This request exceeds 8 KB.')}value+=decoder.decode(r.value,{stream:true})}
 try{return JSON.parse(value+decoder.decode())}catch{throw new FlatbedError(400,'invalid_input','Expected valid JSON.')}
}
const requestName=z.object({name:nameSchema}).strict()
const optionalName=z.object({name:nameSchema.optional()}).strict()
export default {async fetch(request:Request,env:Env){
 try{
  const url=new URL(request.url),path=url.pathname,method=request.method;
  if(path==='/healthz'&&method==='GET')return json({status:'ok',build:'foundation'})
  if(path.startsWith('/assets/')&&method==='GET')return htmlAsset(path)
  if(path==='/mcp'){
   if(!enabled(env))return json({code:'not_available',message:'Agent connections are not enabled on this build.'},503)
   if(method==='GET')return new Response(null,{status:405,headers:{...security,Allow:'POST'}})
   const reply=await handleMCP(request,env), headers=new Headers(reply.headers)
   for(const [key,val] of Object.entries(security))headers.set(key,val)
   return new Response(reply.body,{status:reply.status,headers})
  }
  const share=path.match(/^\/share\/([a-f0-9]{48})(?:\/(item)\/(\d{1,2})|(\/data))?$/)
  if(share&&method==='GET'){
   const shared=await publicShare(env,share[1])
   const robots={'X-Robots-Tag':'noindex, nofollow, noarchive'}
   if(share[2]){
    const c=shared.components[Number(share[3])]
    if(!c||c.type!=='html')throw missing()
    return new Response(frameDocument(storeContent('html',c.source).source),{headers:{...security,...robots,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':frameCSP}})
   }
   if(share[4])return Response.json({...shared,components:shared.components.map(({source,...m},i)=>({...m,...(m.type==='note'?{source}:{url:'/share/'+share[1]+'/item/'+i})}))},{headers:{...security,...robots}})
   const page=htmlAsset('/index.html'), headers=new Headers(page.headers)
   for(const [k,v] of Object.entries(robots))headers.set(k,v)
   return new Response(page.body,{status:200,headers})
  }
  if(path.startsWith('/api/')){
   const a=await identity(request,env)
   if(!a)throw new FlatbedError(env.FLATBED_IDENTITY_ENABLED==='true'?401:503,'sign_in_required','ChatGPT sign-in is required; this build may still be in setup.')
   if(method==='GET'&&path==='/api/account')return json({id:a.id,email:a.email,name:a.name})
   if(method==='GET'&&path==='/api/publishing/status')return json({enabled:enabled(env),native:env.FLATBED_NATIVE_MCP_ENABLED==='true',publicSharing:sharingEnabled(env)})
   if(enabled(env)){
    if(path==='/api/connections'&&method==='GET')return json(await listConnections(env,a))
    if(path==='/api/connections'&&method==='POST')return json(await issueConnection(env,a,connectionInput.parse(await body(request,url))),201)
    const revocation=path.match(/^\/api\/connections\/([^/]+)\/revoke$/)
    if(revocation&&method==='POST'){await body(request,url);return json(await revokeConnection(env,a,revocation[1]))}
    const component=path.match(/^\/api\/components\/([^/]+)(\/(?:document|download))?$/)
    if(component&&method==='GET'){
     const rev=url.searchParams.get('rev')
     const revision=rev===null?undefined:z.coerce.number().int().positive().parse(rev)
     const c=await visibleComponent(env,a,url.searchParams.get('project')??'',component[1],revision)
     if(!component[2]){const {source,...meta}=c;return json({...meta,source:c.type==='note'?source:null})}
     if(component[2]==='/download'){
      const html=c.type==='html'
      const name=(c.name.replace(/[^a-zA-Z0-9_-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,80)||'mockup')+'-r'+c.revision
      const doc=html?frameDocument(storeContent('html',c.source).source).replace('</head>',`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'"></head>`):c.source
      return new Response(doc,{headers:{...security,'Content-Type':html?'text/html; charset=utf-8':'text/plain; charset=utf-8','Content-Disposition':'attachment; filename="'+name+(html?'.html':'.txt')+'"'}})
     }
     if(c.type!=='html')throw missing()
     return new Response(frameDocument(storeContent('html',c.source).source),{headers:{...security,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':frameCSP}})
    }
   }
   const boards=path.match(/^\/api\/projects\/([^/]+)\/artboards\/([^/]+)\/share$/)
   if(sharingEnabled(env)&&boards){
    if(method==='GET')return json(await shareStatus(env,a,boards[1],boards[2]))
    if(method==='POST'){
     const input=z.object({action:z.enum(['publish','private'])}).strict().parse(await body(request,url))
     return json(await (input.action==='publish'?publishShare(env,a,boards[1],boards[2]):revokeShare(env,a,boards[1],boards[2])))
    }
   }
   if(method==='GET'&&path==='/api/projects')return json(await listProjects(env,a))
   if(method==='POST'&&path==='/api/projects')return json(await createProject(env,a,requestName.parse(await body(request,url)).name),201)
   const p=path.match(/^\/api\/projects\/([^/]+)\/(board|pages|sync)$/)
   if(p){
    if(method==='GET'&&p[2]==='board')return json(await getBoard(env,a,p[1],url.searchParams.get('page')??undefined))
    if(method==='GET'&&p[2]==='sync'){const x=await project(env,a,p[1]);return json({revision:x.revision,updated_at:x.updated_at})}
    if(method==='POST'&&p[2]==='pages')return json(await addPage(env,a,p[1],optionalName.parse(await body(request,url)).name),201)
   }
   throw missing()
  }
  if(method==='GET'&&(path==='/'||path==='/guide'||path==='/demo'||path.startsWith('/demo/')||path.startsWith('/p/')||path.startsWith('/settings/'))){
   if((path.startsWith('/p/')||path.startsWith('/settings/'))&&env.FLATBED_IDENTITY_ENABLED==='true'&&!await identity(request,env)){
    return redirect('/signin-with-chatgpt?return_to='+encodeURIComponent(path+url.search))
   }
   return htmlAsset('/index.html')
  }
  throw missing()
 }catch(err){
  if(err instanceof FlatbedError){
   if(err.status===401&&new URL(request.url).pathname==='/mcp')return Response.json({code:err.code,message:err.message},{status:401,headers:{...security,'WWW-Authenticate':'Bearer realm="Flatbed"'}})
   return json({code:err.code,message:err.message},err.status)
  }
  if(err instanceof z.ZodError)return json({code:'invalid_input',message:'Check the required fields and their length.'},400)
  console.error('Flatbed request failed');return json({code:'unexpected',message:'Flatbed could not complete the request.'},500)
 }
}}
