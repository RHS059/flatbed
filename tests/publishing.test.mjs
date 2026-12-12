import {expect,test} from 'vitest'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync,existsSync} from 'node:fs'
import {identity,createProject} from '../server/core'
import {createArtboard,issueConnection,putComponent,agentIdentity,revokeConnection,visibleComponent} from '../server/publishing'
import {frameCSP,storeContent} from '../server/content'
import {handleMCP} from '../server/mcp'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js'
const site='https://flatbed.example.test'
const request=(id='owner')=>new Request(site,{headers:{'oai-authenticated-user-id':id,'oai-authenticated-user-email':id+'@example.test'}})
async function setup(){
 const sql=new DatabaseSync(':memory:')
 for(const p of ['0000_foundation.sql','0001_agent_publishing.sql'])sql.exec(readFileSync(new URL('../drizzle/'+p,import.meta.url),'utf8'))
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
const sample=(p,ab)=>({project_id:p.id,artboard_id:ab,name:'Editorial',key:'edit',description:'Checkout example',type:'html',source:'<main style="padding: 16px; color: #334455"><h1>Checkout</h1></main>',width:480,height:440})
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
 expect(read.data.source).toContain('Checkout');expect(read.data.source).not.toContain('Review order')
 const stale=await call(env,t,'put_component',{...x,source:'<h1>Try again</h1>',if_revision:1})
 expect(stale).toMatchObject({error:true,data:{code:'conflict'}})
 expect(sql.prepare('SELECT COUNT(*) AS n FROM revisions').get().n).toBe(2)
 expect(sql.prepare("SELECT COUNT(*) AS n FROM events WHERE item_id=?").get(id).n).toBe(2)
 expect(sql.prepare("SELECT revision FROM projects WHERE id=?").get(p.id).revision).toBe(4)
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
 expect(r.status).toBe(200);expect(r.headers.get('content-security-policy')).toBe(frameCSP);expect(await r.text()).toContain('Checkout')
 expect((await worker.fetch(new Request(frame,{headers:request('guest').headers}),env)).status).toBe(404)
})
