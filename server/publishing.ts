import {z} from 'zod'
import {canWrite,FlatbedError,id,missing,nameSchema,project,query,validPage,validProject,type Actor,type Env} from './core'
import {storeContent} from './content'
const part=/^(ab|cmp|con)_[0-9a-hj-km-np-tv-z]{12}$/
export const keySchema=z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/)
export const enabled=(e:Env)=>e.FLATBED_IDENTITY_ENABLED==='true'&&e.FLATBED_MCP_ENABLED==='true'
const denied=()=>new FlatbedError(403,'read_only','This connection cannot write to the project.')
const unauthorized=()=>new FlatbedError(401,'invalid_connection','A valid Flatbed connection is required.')
const conflict=()=>new FlatbedError(409,'conflict','This item changed. Reload the outline and check its current revision.')
const hex=(data:ArrayBuffer|Uint8Array)=>Array.from(data instanceof Uint8Array?data:new Uint8Array(data),x=>x.toString(16).padStart(2,'0')).join('')
const hash=async(token:string)=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token)))
type Connection={id:string,user_id:string,project_id:string,name:string,scope:'read'|'write',email:string,user_name:string}
export const connectionInput=z.object({project_id:z.string(),name:nameSchema,scope:z.enum(['read','write']),days:z.union([z.literal(30),z.literal(90),z.literal(365)]).default(90)}).strict()
export async function issueConnection(env:Env, a:Actor, params:z.infer<typeof connectionInput>){
 if(!enabled(env)||a.connectionId)throw denied()
 const p=await project(env,a,params.project_id)
 if(params.scope==='write'&&!canWrite(a,p.role))throw denied()
 const token='fb_'+hex(crypto.getRandomValues(new Uint8Array(32)))
 const now=Date.now(),cid=id('con'),expiry=now+params.days*86400000
 const r=await query(env,`INSERT INTO connections(id,user_id,project_id,name,scope,digest,created_at,expires_at)
 SELECT ?,u.id,p.id,?,?,?,?,? FROM projects p JOIN users u ON u.id=? AND u.suspended=0 WHERE p.id=? AND p.deleted_at IS NULL
 AND (p.owner_id=u.id OR EXISTS (SELECT 1 FROM members m WHERE m.project_id=p.id AND m.email=u.email AND (m.role='collaborator' OR ?='read')))
 AND (SELECT COUNT(*) FROM connections WHERE user_id=u.id AND revoked_at IS NULL AND expires_at>?)<25`,
 cid,params.name,params.scope,await hash(token),now,expiry,a.id,p.id,params.scope,now).run()
 if(!r.meta.changes)throw new FlatbedError(409,'not_saved','Could not create the connection. Check project access and the connection limit.')
 return {id:cid,token,expires_at:expiry}
}
export async function listConnections(env:Env,a:Actor){
 if(a.connectionId)throw denied()
 return (await query(env,'SELECT id,project_id,name,scope,created_at,expires_at,revoked_at FROM connections WHERE user_id=? ORDER BY created_at DESC LIMIT 100',a.id).all()).results
}
export async function revokeConnection(env:Env,a:Actor,cid:string){
 if(a.connectionId)throw denied()
 if(!part.test(cid)||!cid.startsWith('con_'))throw missing()
 const r=await query(env,'UPDATE connections SET revoked_at=COALESCE(revoked_at,?) WHERE id=? AND user_id=?',Date.now(),cid,a.id).run()
 if(!r.meta.changes)throw missing()
 return {revoked:true}
}
export async function agentIdentity(r:Request,env:Env):Promise<Actor>{
 const token=r.headers.get('authorization')?.match(/^Bearer (fb_[a-f0-9]{64})$/)?.[1]
 if(!enabled(env)||!token)throw unauthorized()
 const now=Date.now()
 const c=await query(env,`SELECT c.id,c.user_id,c.project_id,c.scope,c.name,u.name AS user_name,u.email
 FROM connections c JOIN users u ON u.id=c.user_id JOIN projects p ON p.id=c.project_id
 WHERE c.digest=? AND c.expires_at>? AND c.revoked_at IS NULL AND u.suspended=0 AND p.deleted_at IS NULL
 AND (p.owner_id=u.id OR EXISTS(SELECT 1 FROM members m WHERE m.project_id=p.id AND m.email=u.email))`,await hash(token),now).first<Connection>()
 if(!c)throw unauthorized()
 const counter=await query(env,`INSERT INTO connection_windows(connection_id,minute,calls) VALUES(?,?,1)
 ON CONFLICT(connection_id) DO UPDATE SET minute=excluded.minute,calls=CASE WHEN connection_windows.minute=excluded.minute THEN connection_windows.calls+1 ELSE 1 END
 WHERE connection_windows.minute<>excluded.minute OR connection_windows.calls<120 RETURNING calls`,c.id,Math.floor(now/60000)).first()
 if(!counter)throw new FlatbedError(429,'rate_limited','Wait a minute before sending more calls.')
 return {id:c.user_id,email:c.email,name:c.user_name,scope:c.scope,projectFilter:[c.project_id],connectionId:c.id}
}
const mayPublish=`EXISTS(SELECT 1 FROM connections x JOIN users u ON u.id=x.user_id
 JOIN projects p ON p.id=x.project_id WHERE x.id=? AND x.project_id=? AND x.user_id=? AND x.scope='write'
 AND x.revoked_at IS NULL AND x.expires_at>? AND u.suspended=0 AND p.deleted_at IS NULL
 AND (p.owner_id=u.id OR EXISTS(SELECT 1 FROM members m WHERE m.project_id=p.id AND m.email=u.email AND m.role='collaborator')))`
const nativePublish=`EXISTS(SELECT 1 FROM users u JOIN projects p ON p.id=?
 WHERE u.id=? AND u.suspended=0 AND p.deleted_at IS NULL
 AND (p.owner_id=u.id OR EXISTS(SELECT 1 FROM members m WHERE m.project_id=p.id AND m.email=u.email AND m.role='collaborator')))`
const writeGuard=(a:Actor)=>a.native?nativePublish:mayPublish
const guard=(a:Actor,pid:string)=>a.native?[pid,a.id]:[a.connectionId,pid,a.id,Date.now()]
async function assertWriter(env:Env,a:Actor,pid:string){
 const p=await project(env,a,pid)
 if((!a.connectionId&&!a.native)||!canWrite(a,p.role))throw denied()
}
const color=z.enum(['magenta','blue','green','amber','violet','teal','red','slate'])
export const createBoardSchema=z.object({project_id:z.string(),page_id:z.string(),key:keySchema,name:nameSchema,color:color.default('slate'),description:z.string().max(1000).default('')}).strict()
export async function createArtboard(env:Env,a:Actor,input:z.infer<typeof createBoardSchema>){
 const x=createBoardSchema.parse(input);await assertWriter(env,a,x.project_id)
 if(!validPage(x.page_id))throw missing()
 const newId=id('ab'),eid=id('evt'),now=Date.now()
 const existing=await query(env,'SELECT b.id,b.deleted_at FROM artboards b JOIN pages pg ON pg.id=b.page_id WHERE pg.project_id=? AND pg.id=? AND pg.deleted_at IS NULL AND b.key=?',x.project_id,x.page_id,x.key).first<{id:string,deleted_at:number|null}>()
 if(existing){if(existing.deleted_at)throw conflict();return {id:existing.id,created:false}}
 await env.DB.batch([
  query(env,`INSERT INTO artboards(id,page_id,key,name,color,description,position)
  SELECT ?,pg.id,?,?,?,?,COALESCE((SELECT MAX(position)+1 FROM artboards WHERE page_id=pg.id),0) FROM pages pg
  WHERE pg.id=? AND pg.project_id=? AND pg.deleted_at IS NULL AND ${writeGuard(a)}
  AND (SELECT COUNT(*) FROM artboards WHERE page_id=pg.id AND deleted_at IS NULL)<100
  ON CONFLICT(page_id,key) DO NOTHING`,newId,x.key,x.name,x.color,x.description,x.page_id,x.project_id,...guard(a,x.project_id)),
  query(env,"INSERT INTO events(id,project_id,actor_id,kind,item_id,created_at) SELECT ?,?,?,'artboard_created',id,? FROM artboards WHERE id=?",eid,x.project_id,a.id,now,newId),
  query(env,'UPDATE projects SET revision=revision+1,updated_at=? WHERE id=? AND EXISTS(SELECT 1 FROM artboards WHERE id=?)',now,x.project_id,newId)])
 const row=await query(env,'SELECT id FROM artboards WHERE page_id=? AND key=? AND deleted_at IS NULL',x.page_id,x.key).first<{id:string}>()
 if(!row)throw conflict()
 return {id:row.id,created:row.id===newId}
}
export const putSchema=z.object({project_id:z.string(),artboard_id:z.string(),key:keySchema,name:nameSchema,description:z.string().trim().min(1).max(1000),type:z.enum(['html','note']),source:z.string().max(524288),width:z.number().int().min(16).max(8000),height:z.number().int().min(16).max(8000),if_revision:z.number().int().min(0).optional(),note:z.string().max(280).optional()}).strict()
type Component={id:string,artboard_id:string,name:string,type:string,key:string,description:string,width:number,height:number,revision:number,source:string,page_id:string,note:string|null}
export async function putComponent(env:Env,a:Actor,input:z.infer<typeof putSchema>){
 const x=putSchema.parse(input);await assertWriter(env,a,x.project_id)
 if(!part.test(x.artboard_id)||!x.artboard_id.startsWith('ab_'))throw missing()
 const art=await query(env,'SELECT b.id,b.page_id FROM artboards b JOIN pages pg ON pg.id=b.page_id WHERE b.id=? AND pg.project_id=? AND b.deleted_at IS NULL AND pg.deleted_at IS NULL',x.artboard_id,x.project_id).first<{id:string,page_id:string}>()
 if(!art)throw missing()
 const {source,warnings}=storeContent(x.type,x.source)
 const read=()=>query(env,'SELECT c.id,c.artboard_id,c.key,c.name,c.description,c.type,c.width,c.height,c.revision,c.source,c.write_note AS note,b.page_id FROM components c JOIN artboards b ON b.id=c.artboard_id WHERE c.artboard_id=? AND c.key=? AND c.deleted_at IS NULL',art.id,x.key).first<Component>()
 const before=await read()
 if(before&&before.type!==x.type)throw conflict()
 if(before&&(x.note===undefined||before.note===x.note)&&before.source===source&&before.name===x.name&&before.description===x.description&&before.width===x.width&&before.height===x.height)return {component:before,created:false,warnings}
 if(x.if_revision!==undefined&&x.if_revision!==(before?.revision??0))throw conflict()
 const current=before?.revision??0, cid=before?.id??id('cmp'),wid=id('evt'),now=Date.now()
 const row=await query(env,`INSERT INTO components(id,artboard_id,key,name,type,description,width,height,position,revision,source,writer_id,write_event,write_note,written_at)
 SELECT ?,b.id,?,?,?,?,?,?,COALESCE((SELECT MAX(position)+1 FROM components WHERE artboard_id=b.id),0),1,?,?,?,?,?
 FROM artboards b JOIN pages pg ON pg.id=b.page_id WHERE b.id=? AND pg.project_id=? AND b.deleted_at IS NULL AND pg.deleted_at IS NULL AND ${writeGuard(a)}
 AND ((SELECT COUNT(*) FROM components WHERE artboard_id=b.id AND deleted_at IS NULL)<100 OR ?<>0)
 AND (?=0 OR EXISTS(SELECT 1 FROM components WHERE id=? AND revision=? AND deleted_at IS NULL))
 ON CONFLICT DO UPDATE SET name=excluded.name,description=excluded.description,width=excluded.width,height=excluded.height,source=excluded.source,
 revision=components.revision+1,writer_id=excluded.writer_id,write_event=excluded.write_event,write_note=excluded.write_note,written_at=excluded.written_at
 WHERE components.revision=? AND components.type=excluded.type AND components.deleted_at IS NULL RETURNING id,artboard_id,name,type,key,description,width,height,revision,source,write_note AS note`,
 cid,x.key,x.name,x.type,x.description,x.width,x.height,source,a.id,wid,x.note??null,now,art.id,x.project_id,...guard(a,x.project_id),current,current,cid,current,current).first<Component>()
 if(!row)throw conflict()
 return {component:{...row,page_id:art.page_id},created:!before,warnings}
}
export async function visibleComponent(env:Env,a:Actor,pid:string,cid:string,rev?:number){
 if(!validProject(pid)||!part.test(cid)||!cid.startsWith('cmp_'))throw missing()
 await project(env,a,pid)
 const c=await query(env,`SELECT c.id,c.artboard_id,c.key,c.name,c.description,c.type,c.width,c.height,c.revision,c.source,c.write_note AS note,b.page_id
 FROM components c JOIN artboards b ON b.id=c.artboard_id JOIN pages pg ON pg.id=b.page_id
 WHERE c.id=? AND pg.project_id=? AND c.deleted_at IS NULL AND b.deleted_at IS NULL AND pg.deleted_at IS NULL`,cid,pid).first<Component>()
 if(!c)throw missing()
 if(rev===undefined||rev===c.revision)return c
 const version=await query(env,'SELECT source,revision,name,description,width,height,note FROM revisions WHERE component_id=? AND revision=?',c.id,rev).first<Pick<Component,'source'|'revision'|'name'|'description'|'width'|'height'|'note'>>()
 if(!version)throw missing()
 if(version.width==null||version.height==null||version.name==null||version.description==null)
  throw new FlatbedError(410,'metadata_unavailable','This older revision has no saved frame details. Open the latest version instead.')
 return {...c,...version}
}

export async function findItems(env:Env,a:Actor,pid:string,raw:string){
 await project(env,a,pid)
 const needle=z.string().trim().min(1).max(120).parse(raw).toLowerCase()
 type Hit={id:string,name:string,type:string,description:string,page_id:string}
 const r=await query(env,`SELECT * FROM (
  SELECT pg.id,pg.name,'page' AS type,'' AS description,pg.id AS page_id FROM pages pg WHERE pg.project_id=? AND pg.deleted_at IS NULL
  UNION ALL
  SELECT b.id,b.name,'artboard',b.description,pg.id FROM artboards b JOIN pages pg ON pg.id=b.page_id
   WHERE pg.project_id=? AND b.deleted_at IS NULL AND pg.deleted_at IS NULL
  UNION ALL
  SELECT c.id,c.name,c.type,c.description,pg.id FROM components c JOIN artboards b ON b.id=c.artboard_id JOIN pages pg ON pg.id=b.page_id
   WHERE pg.project_id=? AND c.deleted_at IS NULL AND b.deleted_at IS NULL AND pg.deleted_at IS NULL
 ) WHERE INSTR(LOWER(name),?)>0 OR INSTR(LOWER(description),?)>0 ORDER BY name,id LIMIT 30`,pid,pid,pid,needle,needle).all<Hit>()
 return r.results
}
