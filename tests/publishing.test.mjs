import {expect,test} from 'vitest'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync,existsSync} from 'node:fs'
import {identity,createProject} from '../server/core'
import {createArtboard,issueConnection,putComponent,agentIdentity,revokeConnection,visibleComponent} from '../server/publishing'
import {frameCSP,storeContent} from '../server/content'
import {handleMCP} from '../server/mcp'
import {publishShare,publicShare,revokeShare} from '../server/sharing'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js'
const site='https://flatbed.example.test'
const request=(id='owner')=>new Request(site,{headers:{'oai-authenticated-user-id':id,'oai-authenticated-user-email':id+'@example.test'}})
async function setup(){
 const sql=new DatabaseSync(':memory:')
 for(const p of ['0000_foundation.sql','0001_agent_publishing.sql','0002_artboard_public_shares.sql'])sql.exec(readFileSync(new URL('../drizzle/'+p,import.meta.url),'utf8'))
 const env={DB:{prepare(statement){return {bind(...args){return {
  async first(){return sql.prepare(statement).get(...args)??null},
  async run(){return {meta:{changes:Number(sql.prepare(statement).run(...args).changes)}}},
  async all(){return {results:sql.prepare(statement).all(...args)}}
 }}}},async batch(q){sql.exec('BEGIN');try{const r=[];for(const x of q)r.push(await x.run());sql.exec('COMMIT');return r}catch(e){sql.exec('ROLLBACK');throw e}}},
 FLATBED_IDENTITY_ENABLED:'true',FLATBED_MCP_ENABLED:'true',FLATBED_ALLOWED_EMAILS:'owner@example.test,guest@example.test'}
 const user=await identity(request(),env)
 const guest=await identity(request('guest'),env)
 const p=await createProject(env,user,'Checkout')
 const q=await createProject(env,user,'Invisible to connection')
 const connection=await issueConnection(env,user,{project_id:p.id,name:'Writer fixture',scope:'write',days:90})
 const bearer=new Request(site+'/mcp',{headers:{authorization:'Bearer '+connection.token}})
 const a=await agentIdentity(bearer,env)
 return {env,sql,user,guest,p,q,connection,bearer,a}
}
const art=(p)=>({project_id:p.id,page_id:p.pageId,key:'cart',name:'Cart',color:'teal',description:''})
const sample=(p,ab)=>({project_id:p.id,artboard_id:ab,name:'Editorial',key:'edit',description:'Checkout example',type:'html',source:'<!doctype html><html><head><style>body.checkout{margin:0;background:#fff}.card{display:grid;grid-template-columns:1fr 2fr;gap:16px}@media (max-width:600px){.card{grid-template-columns:1fr}}</style></head><body class="checkout"><main class="card"><h1>Checkout</h1><button>Confirm order</button></main></body></html>',width:480,height:440})
const rpc=async(env,token,m,params={})=>{
 const req=new Request(site+'/mcp',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json',accept:'application/json, text/event-stream','mcp-protocol-version':'2025-06-18'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:m,params})})
 let response=await handleMCP(req,env)
 expect(response.status).toBe(200)
 return (await response.json()).result
}
const call=async(env,token,name,args={})=>{
 const r=await rpc(env,token,'tools/call',{name,arguments:args})
 return {error:r.isError,data:JSON.parse(r.content[0].text)}
}
test('static filtering keeps legible content and supported inline styling; frames are deny-by-default',()=>{
 const raw='<main style="color:#334455; padding:16px"><h1>Checkout</h1><script>ignored</script><iframe src="https://example.test"></iframe><style>ignored</style><img src="https://example.test/a.png"></main>'
 const r=storeContent('html',raw)
 expect(r.source).toContain('Checkout');expect(r.source).toContain('padding:16px');expect(r.source).not.toMatch(/script|iframe|img|example\.test|ignored/)
 expect(r.warnings).toHaveLength(1);expect(frameCSP).toMatch(/^sandbox; default-src 'none'/)
})
test('full documents preserve class-based layout and responsive breakpoints, while controls stay inert',()=>{
 const html=sample({id:'fixture'},'example').source
 const first=storeContent('html',html)
 expect(first.source).toContain('<body class="checkout">')
 expect(first.source).toContain('@media (max-width:600px)')
 expect(first.source).toMatch(/<button[^>]*disabled[^>]*>Confirm order/)
 expect(storeContent('html',first.source).source).toBe(first.source)
 const noRemote=storeContent('html','<style>@import "https://example.test/design.css"; .card{color:#334455; background:url(https://example.test/icon.png)}</style><main class="card">Checkout</main>')
 expect(noRemote.source).toContain('color:#334455')
 expect(noRemote.source).not.toContain('example.test')
})
test('project connection cannot write in another project or survive membership removal and revocation',async()=>{
 const {env,sql,user,guest,p,q,a,bearer,connection}=await setup()
 expect(sql.prepare('SELECT digest FROM connections').get().digest).not.toBe(connection.token)
 await expect(createArtboard(env,a,art(q))).rejects.toMatchObject({code:'not_found'})
 sql.prepare("INSERT INTO members VALUES(?,?,'viewer')").run(p.id,guest.email)
 await expect(issueConnection(env,guest,{project_id:p.id,name:'Invalid',scope:'write',days:90})).rejects.toMatchObject({code:'read_only'})
 const read=await issueConnection(env,guest,{project_id:p.id,name:'Viewer',scope:'read',days:90})
 const request=new Request(site+'/mcp',{headers:{authorization:'Bearer '+read.token}})
 await expect(createArtboard(env,await agentIdentity(request,env),art(p))).rejects.toMatchObject({code:'read_only'})
 sql.prepare('DELETE FROM members WHERE project_id=? AND email=?').run(p.id,guest.email)
 await expect(agentIdentity(request,env)).rejects.toMatchObject({status:401})
 await revokeConnection(env,user,connection.id)
 await expect(agentIdentity(bearer,env)).rejects.toMatchObject({status:401})
 await expect(createArtboard(env,a,art(p))).rejects.toMatchObject({code:'conflict'})
})
test('real SDK MCP publish round trip: create, revise, fetch exact prior content, and retry without duplication',async()=>{
 const {env,sql,p,connection}=await setup(), t=connection.token
 const hello=await rpc(env,t,'initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'test-client',version:'1.0'}})
 expect(hello.serverInfo.name).toBe('flatbed')
 expect((await call(env,t,'list_projects')).data.map(x=>x.id)).toEqual([p.id])
 const {data:ab}=await call(env,t,'create_artboard',art(p))
 expect(ab.url).toContain('/p/'+p.id+'/')
 expect((await call(env,t,'create_artboard',art(p))).data).toMatchObject({id:ab.id,created:false})
 const x=sample(p,ab.id)
 const first=await call(env,t,'put_component',x)
 expect(first.error).toBeUndefined()
 expect(first.data.component.revision).toBe(1)
 expect((await call(env,t,'put_component',x)).data.component.revision).toBe(1)
 const next=await call(env,t,'put_component',{...x,source:'<h1>Review order</h1>',if_revision:1,note:'Tighten headline'})
 expect(next.data.component.revision).toBe(2)
 const id=next.data.component.id
 expect(next.data.component.revision_url).toContain('&rev=2')
 const read=await call(env,t,'get_component',{project_id:p.id,component_id:id,revision:1})
 expect(read.data.source).toContain('Checkout');expect(read.data.source).toContain('.card{display:grid;');expect(read.data.source).toContain('class="checkout"');expect(read.data.source).not.toContain('Review order')
 const stale=await call(env,t,'put_component',{...x,source:'<h1>Try again</h1>',if_revision:1})
 expect(stale).toMatchObject({error:true,data:{code:'conflict'}})
 expect(sql.prepare('SELECT COUNT(*) AS n FROM revisions').get().n).toBe(2)
 expect(sql.prepare("SELECT COUNT(*) AS n FROM events WHERE item_id=?").get(id).n).toBe(2)
 expect(sql.prepare("SELECT revision FROM projects WHERE id=?").get(p.id).revision).toBe(4)
})
test('chat-shaped checkout flow: publish several static screens, find the flow, then inspect a screen',async()=>{
 const {env,p,connection}=await setup(),t=connection.token
 const {data:board}=await call(env,t,'create_artboard',{...art(p),key:'checkout-flow',name:'Checkout flow'})
 for(const name of ['Cart','Delivery','Review']){
  const item=await call(env,t,'put_component',{...sample(p,board.id),key:name.toLowerCase(),name,description:'Checkout flow / '+name,source:'<style>main{display:grid;gap:16px}</style><main><h1>'+name+'</h1></main>'})
  expect(item.data.component.revision_url).toContain('&rev=1')
 }
 const {data:hits}=await call(env,t,'find',{project_id:p.id,query:'checkout flow'})
 expect(hits.map(x=>x.name)).toEqual(['Cart','Checkout flow','Delivery','Review'])
 const picked=hits.find(x=>x.name==='Delivery')
 const {data:screen}=await call(env,t,'get_component',{project_id:p.id,component_id:picked.id})
 expect(screen.source).toContain('display:grid')
 expect(screen.source).toContain('<h1>Delivery</h1>')
})
test('notes remain text and source retrieval always checks project scope',async()=>{
 const {env,p,q,a,user}=await setup();const b=await createArtboard(env,a,art(p))
 const {component}=await putComponent(env,a,{...sample(p,b.id),type:'note',source:'Compare the left and right variations.'})
 expect((await visibleComponent(env,user,p.id,component.id)).source).toBe('Compare the left and right variations.')
 await expect(visibleComponent(env,a,q.id,component.id)).rejects.toMatchObject({status:404})
})
test.skipIf(!existsSync('dist/server/index.js'))('packaged Worker enforces activation flags and serves frames with sandbox CSP',async()=>{
 const {env,p,a,connection}=await setup(), b=await createArtboard(env,a,art(p)),{component}=await putComponent(env,a,sample(p,b.id))
 const {default:worker}=await import('../dist/server/index.js')
 const off=await worker.fetch(new Request(site+'/mcp',{method:'POST'}),{...env,FLATBED_MCP_ENABLED:'false'})
 expect(off.status).toBe(503)
 expect((await worker.fetch(new Request(site+'/mcp',{method:'POST'}),env)).status).toBe(401)
 const transport=new StreamableHTTPClientTransport(new URL(site+'/mcp'),{requestInit:{headers:{authorization:'Bearer '+connection.token}},fetch:(input,init)=>worker.fetch(new Request(input,init),env)})
 const client=new Client({name:'flatbed-workflow-fixture',version:'1'})
 try{
  await client.connect(transport)
  expect((await client.listTools()).tools.map(x=>x.name)).toContain('put_component')
  const result=await client.callTool({name:'get_component',arguments:{project_id:p.id,component_id:component.id,revision:1}})
  expect(JSON.parse(result.content[0].text).source).toContain('Checkout')
 }finally{await client.close()}
 const frame=site+'/api/components/'+component.id+'/document?project='+p.id+'&rev=1'
 const r=await worker.fetch(new Request(frame,{headers:request().headers}),env)
 expect(r.status).toBe(200);expect(r.headers.get('content-security-policy')).toBe(frameCSP);const html=await r.text();expect(html).toContain('<body class="checkout">');expect(html).toContain('grid-template-columns:1fr 2fr');expect(html).toContain('disabled')
 expect((await worker.fetch(new Request(frame,{headers:request('guest').headers}),env)).status).toBe(404)
})

test('public snapshots are owner-only to publish, anonymously readable, scoped to one artboard, and revocable',async()=>{
 const {env,sql,user,guest,p,a}=await setup()
 env.FLATBED_PUBLIC_SHARING_ENABLED='true'
 const b=await createArtboard(env,a,art(p))
 const separate=await createArtboard(env,a,{...art(p),name:'Internal concepts',key:'private'})
 const first=await putComponent(env,a,sample(p,b.id))
 await putComponent(env,a,{...sample(p,separate.id),name:'Private concept',source:'<h1>Private detail</h1>'})
 sql.prepare("INSERT INTO members VALUES(?,?,'collaborator')").run(p.id,guest.email)
 await expect(publishShare(env,guest,p.id,b.id)).rejects.toMatchObject({status:403})
 await expect(publishShare(env,a,p.id,b.id)).rejects.toMatchObject({status:403})
 const shared=await publishShare(env,user,p.id,b.id)
 const key=shared.path.split('/').at(-1)
 const snapshot=await publicShare(env,key)
 expect(JSON.stringify(snapshot)).not.toMatch(/Private detail|Invisible to connection|project_id/i)
 expect(snapshot.components[0].source).toContain('Checkout')
 await putComponent(env,a,{...sample(p,b.id),if_revision:first.component.revision,source:'<h1>Internal revision</h1>'})
 expect((await publicShare(env,key)).components[0].source).not.toContain('Internal revision')
 await revokeShare(env,user,p.id,b.id)
 await expect(publicShare(env,key)).rejects.toMatchObject({status:404})
 const next=await publishShare(env,user,p.id,b.id)
 expect(next.path).not.toBe(shared.path)
})
test.skipIf(!existsSync('dist/server/index.js'))('packaged Worker serves one public view with no identity on request',async()=>{
 const {env,user,p,a}=await setup();env.FLATBED_PUBLIC_SHARING_ENABLED='true'
 const b=await createArtboard(env,a,art(p));await putComponent(env,a,sample(p,b.id))
 const shared=await publishShare(env,user,p.id,b.id)
 const {default:worker}=await import('../dist/server/index.js')
 const path=site+shared.path
 const shell=await worker.fetch(new Request(path),env)
 expect(shell.status).toBe(200);expect(shell.headers.get('x-robots-tag')).toContain('noindex')
 const payload=await worker.fetch(new Request(path+'/data'),env)
 expect(payload.status).toBe(200);const data=await payload.json();expect(data.components[0].source).toBeUndefined()
 expect((await worker.fetch(new Request(site+data.components[0].url),env)).headers.get('content-security-policy')).toBe(frameCSP)
 expect((await worker.fetch(new Request(site+'/api/projects'),env)).status).toBe(401)
 expect((await worker.fetch(new Request(path),{...env,FLATBED_PUBLIC_SHARING_ENABLED:'false'})).status).toBe(404)
})
