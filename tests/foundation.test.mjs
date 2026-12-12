import { describe, expect, test } from 'vitest'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {addPage,createProject,getBoard,identity,listProjects,project} from '../server/core'
import {demoBoard,demoDocument,demoRevision} from '../src/demo'
import {layout,parseView,zoomAt,frameScale,framePath} from '../src/layout'
function setup(){
 const sql=new DatabaseSync(':memory:')
 for(const p of ['0000_foundation.sql','0001_agent_publishing.sql','0002_artboard_public_shares.sql','0003_revision_metadata.sql'])sql.exec(readFileSync(new URL('../drizzle/'+p,import.meta.url),'utf8'))
 const env={DB:{
  prepare(statement){return {bind(...vars){return {
   async first(){return sql.prepare(statement).get(...vars)??null},
   async run(){const row=sql.prepare(statement).run(...vars);return {meta:{changes:Number(row.changes)}}},
   async all(){return {results:sql.prepare(statement).all(...vars)}}
  }}}},
  async batch(records){sql.exec('BEGIN');try{const res=[];for(const q of records)res.push(await q.run());sql.exec('COMMIT');return res}catch(error){sql.exec('ROLLBACK');throw error}}
 },FLATBED_IDENTITY_ENABLED:'true',FLATBED_ALLOWED_EMAILS:'owner@example.test, other@example.test'}
 return {sql,env}
}
const req=(id='owner',email=id+'@example.test')=>new Request('https://example.test/api/account',{headers:{'oai-authenticated-user-id':id,'oai-authenticated-user-email':email}})
describe('flatbed foundation',()=>{
 test('identity is off unless explicitly verified and enabled',async()=>{
  const {env}=setup();delete env.FLATBED_IDENTITY_ENABLED
  expect(await identity(req(),env)).toBeNull()
 })
 test('requires both platform fields and fails closed for an uninvited identity',async()=>{
  const {env}=setup();expect(await identity(new Request('https://example.test'),env)).toBeNull()
  await expect(identity(req('stranger'),env)).rejects.toMatchObject({status:403,code:'invite_only'})
 })
 test('creating a project saves the first page and event in one transaction',async()=>{
  const {env,sql}=setup();const owner=await identity(req(),env);const p=await createProject(env,owner,'  Checkout study  ')
  expect((await getBoard(env,owner,p.id)).page).toMatchObject({name:'Page 1',id:p.pageId})
  expect((await listProjects(env,owner))[0]).toMatchObject({name:'Checkout study',page_count:1,role:'owner'})
  expect(sql.prepare('SELECT kind FROM events').get().kind).toBe('project_created')
 })
 test('a stranger gets the same result for inaccessible and missing',async()=>{
  const {env}=setup();const owner=await identity(req(),env),other=await identity(req('other'),env)
  const p=await createProject(env,owner,'Hidden')
  await expect(project(env,other,p.id)).rejects.toMatchObject({status:404,code:'not_found'})
  await expect(project(env,other,'prj_000000000000')).rejects.toMatchObject({status:404,code:'not_found'})
  expect(await listProjects(env,other)).toEqual([])
 })
 test('viewer, scope and project filter do not escalate',async()=>{
  const {env,sql}=setup();const owner=await identity(req(),env),other=await identity(req('other'),env)
  const p=await createProject(env,owner,'Review')
  sql.prepare("INSERT INTO members VALUES(?,?,'viewer')").run(p.id,other.email)
  await expect(addPage(env,other,p.id)).rejects.toMatchObject({status:403,code:'read_only'})
  await expect(addPage(env,{...owner,scope:'read'},p.id)).rejects.toMatchObject({status:403,code:'read_only'})
  await expect(getBoard(env,{...owner,projectFilter:[]},p.id)).rejects.toMatchObject({status:404})
 })
 test('an added page increments the project revision without changing other pages',async()=>{
  const {env}=setup();const owner=await identity(req(),env),p=await createProject(env,owner,'Review')
  const second=await addPage(env,owner,p.id);const b=await getBoard(env,owner,p.id,second.id)
  expect(b.page.name).toBe('Page 2');expect(b.pages.map(x=>x.name)).toEqual(['Page 1','Page 2']);expect(b.project.revision).toBe(2)
 })
 test('scroll position parser rejects invalid or unreasonable URL input',()=>{
  expect(parseView('32,48,0.5')).toEqual({x:32,y:48,z:.5}); expect(parseView('32,48,NaN')).toBeNull();expect(parseView('0,0,9')).toBeNull();expect(parseView('1e100,0,1')).toBeNull()
 })
 test('zoom anchors the point and layout does not overlap',()=>{
  expect(zoomAt({x:0,y:0,z:1},2,50,75)).toEqual({x:-50,y:-75,z:2})
  const art=[{id:'a',name:'A',color:'slate',description:''},{id:'b',name:'B',color:'slate',description:''}]
  const c={id:'c',artboard_id:'a',name:'variant',type:'note',description:'',height:220,width:180,revision:1}
  const [a,b]=layout(art,[c,{...c,id:'d'}]);expect(a.components[1].x).toBeGreaterThan(a.components[0].x+c.width);expect(b.y).toBeGreaterThan(a.height)
 })
})

test('fit scales the display, never the saved CSS viewport; refreshing advances frame and export URLs',()=>{
 const old={id:'cmp_example',width:1440,height:900,revision:1}
 expect(frameScale(old,{width:720,height:800})).toBe(.5)
 expect(frameScale(old,{width:1440,height:450})).toBe(.5)
 expect(frameScale(old,{width:1920,height:1200})).toBe(1)
 expect(frameScale(old,{width:720,height:500},true)).toBe(1)
 expect(old.width).toBe(1440)
 expect(framePath('p',old)).toBe('/api/components/cmp_example/document?project=p&rev=1')
 expect(framePath('p',{...old,revision:2})).toContain('&rev=2')
 expect(framePath('p',old,'download')).toBe('/api/components/cmp_example/download?project=p&rev=1')
})
test('the desktop delivery sample pairs two size-specific revisions and a mobile layout',()=>{
 const screens=demoBoard().components
 const current=screens.find(x=>x.id==='cmp_desktop_2')
 const first=demoRevision(current,1)
 expect(first).toMatchObject({width:720,height:820,revision:1,name:'Shipping'})
 expect(demoDocument(first)).toContain('Shipping address')
 expect(current).toMatchObject({width:1024,height:768,revision:2,name:'Delivery'})
 expect(demoDocument(current)).toContain('Delivery details')
 expect(demoDocument(current)).toContain('@media (min-width:760px)')
 expect(screens.find(x=>x.id==='cmp_mobile_2')).toMatchObject({width:390,height:800})
})
