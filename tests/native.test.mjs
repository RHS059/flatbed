import {expect,test} from 'vitest'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync,readdirSync} from 'node:fs'
import {identity,createProject} from '../server/core'
import {handleMCP} from '../server/mcp'

const site='https://flatbed.example.test'
const idHeaders=id=>({'oai-authenticated-user-id':id,'oai-authenticated-user-email':id+'@example.test'})
function fixture(){
 const db=new DatabaseSync(':memory:'),migrations=new URL('../drizzle/',import.meta.url)
 for(const p of readdirSync(migrations).filter(p=>p.endsWith('.sql')).sort())db.exec(readFileSync(new URL(p,migrations),'utf8'))
 const env={DB:{prepare(s){return {bind(...xs){return {
  async first(){return db.prepare(s).get(...xs)??null},
  async run(){return {meta:{changes:Number(db.prepare(s).run(...xs).changes)}}},
  async all(){return {results:db.prepare(s).all(...xs)}}
 }}}},async batch(q){db.exec('BEGIN');try{const r=[];for(const x of q)r.push(await x.run());db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}},
 FLATBED_IDENTITY_ENABLED:'true',FLATBED_MCP_ENABLED:'true',FLATBED_NATIVE_MCP_ENABLED:'true',FLATBED_ALLOWED_EMAILS:'owner@example.test,guest@example.test',FLATBED_CANONICAL_ORIGIN:'https://flatbed.brand.example.test'}
 const rpc=async(method,params,uid)=> (await (await handleMCP(new Request(site+'/mcp',{method:'POST',headers:{'content-type':'application/json',...(uid?idHeaders(uid):{})},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})}),env)).json()).result
 const call=async(name,args,uid='owner')=>{const r=await rpc('tools/call',{name,arguments:args},uid);return {ok:!r.isError,data:JSON.parse(r.content[0].text)}}
 return {env,db,rpc,call}
}
test('native Site MCP discovers without identity, publishes paired screenshots-as-HTML, and reads the exact earlier revision by shareable workspace link',async()=>{
 const {env,db,rpc,call}=fixture()
 expect((await rpc('server/discover')).supportedVersions).toContain('2026-07-28')
 const {tools}=await rpc('tools/list')
 expect(tools.find(x=>x.name==='put_component').inputSchema.required).toContain('source')
 const user=await identity(new Request(site,{headers:idHeaders('owner')}),env),p=await createProject(env,user,'Checkout handoff fixture')
 expect((await call('list_projects',{},null)).data.code).toBe('identity_required')
 const {data:b}=await call('create_artboard',{project_id:p.id,page_id:p.pageId,key:'checkout',name:'Checkout'})
 const common={project_id:p.id,artboard_id:b.id,key:'checkout-desktop',name:'Checkout desktop',description:'Three-step delivery and payment',type:'html',source:'<main><h1>Checkout</h1><p>Shipping: $5</p></main>',width:1440,height:900,note:'Review default state.'}
 const first=await call('put_component',common)
 expect(first.ok).toBe(true)
 expect((await call('put_component',{...common,width:390,height:844,source:'<p>Shipping: $9</p>',if_revision:1})).data.component.revision).toBe(2)
 const old=await call('read_link',{url:first.data.component.revision_url})
 expect(old.data.source).toContain('Shipping: $5')
 expect(old.data).toMatchObject({width:1440,height:900,note:'Review default state.'})
 expect((await call('get_outline',{project_id:p.id})).data.components[0].key).toBe(common.key)
 expect((await call('find',{project_id:p.id,query:'Checkout desktop'})).data[0].id).toBe(old.data.id)
 expect((await call('read_link',{url:first.data.component.revision_url},'guest')).data.code).toBe('not_found')
 db.prepare("INSERT INTO members VALUES(?,?,'viewer')").run(p.id,'guest@example.test')
 expect((await call('put_component',{...common,if_revision:2},'guest')).data.code).toBe('read_only')
 expect((await call('read_link',{url:'https://example.org'+new URL(first.data.component.revision_url).pathname})).ok).toBe(false)
})
