import {z} from 'zod'
export type Role='owner'|'collaborator'|'viewer'
export type Actor={id:string,email:string,name:string,scope:'read'|'write',projectFilter:null|string[],connectionId?:string,native?:true}
export type Env={DB:D1Database,ASSETS?:R2Bucket,FLATBED_ALLOWED_EMAILS?:string,SIGNUP_MODE?:string,FLATBED_IDENTITY_ENABLED?:string,FLATBED_MCP_ENABLED?:string,FLATBED_NATIVE_MCP_ENABLED?:string,FLATBED_CANONICAL_ORIGIN?:string,FLATBED_PUBLIC_SHARING_ENABLED?:string}
export class FlatbedError extends Error { constructor(public status:number, public code:string,message:string){super(message)} }
export const missing=()=>new FlatbedError(404,'not_found','You do not have access to this, or it does not exist.')
const alphabet='0123456789abcdefghjkmnpqrstvwxyz'
export const id=(type:string)=>type+'_'+Array.from(crypto.getRandomValues(new Uint8Array(12)),v=>alphabet[v&31]).join('')
export const nameSchema=z.string().trim().min(1).max(120)
export const validProject=(s:string)=>/^prj_[0-9a-hj-km-np-tv-z]{12}$/.test(s)
export const validPage=(s:string)=>/^pg_[0-9a-hj-km-np-tv-z]{12}$/.test(s)
export function canWrite(actor:Actor,role:Role) {return actor.scope==='write'&&role!=='viewer'}
export function query(env:Env,sql:string,...vars:unknown[]){return env.DB.prepare(sql).bind(...vars)}
export async function identity(request:Request,env:Env):Promise<Actor|null>{
 if(env.FLATBED_IDENTITY_ENABLED!=='true')return null
 const uid=request.headers.get('oai-authenticated-user-id'),email=request.headers.get('oai-authenticated-user-email')?.trim().toLowerCase()
 if(!uid||!email||uid.length>180||email.length>254)return null
 let name=request.headers.get('oai-authenticated-user-full-name')??email
 if(request.headers.get('oai-authenticated-user-full-name-encoding')==='percent-encoded-utf-8'){try{name=decodeURIComponent(name)}catch{name=email}}
 name=name.slice(0,180)
 const existing=await query(env,'SELECT email,name,suspended FROM users WHERE id=?',uid).first<{email:string,name:string,suspended:number}>()
 if(existing?.suspended)throw new FlatbedError(403,'suspended','This account cannot access Flatbed.')
 if(!existing){
  const permitted=env.FLATBED_ALLOWED_EMAILS?.split(',').some(x=>x.trim().toLowerCase()===email)
    ||!!await query(env,'SELECT 1 FROM signup_allowlist WHERE email=? UNION SELECT 1 FROM members WHERE email=? LIMIT 1',email,email).first()
  if(env.SIGNUP_MODE!=='open'&&!permitted)throw new FlatbedError(403,'invite_only','Flatbed is invite-only for now.')
  await query(env,'INSERT INTO users(id,email,name) VALUES(?,?,?) ON CONFLICT(id) DO NOTHING',uid,email,name).run()
 }else if(existing.email!==email||existing.name!==name)await query(env,'UPDATE users SET email=?,name=? WHERE id=? AND suspended=0',email,name,uid).run()
 return {id:uid,email,name,scope:'write',projectFilter:null}
}
type Project={id:string,name:string,revision:number,updated_at:number,owner_id:string,owner_name:string,role:Role,page_count:number}
const projectsSQL=`SELECT p.*,u.name AS owner_name,CASE WHEN p.owner_id=? THEN 'owner' ELSE m.role END AS role,
 (SELECT COUNT(*) FROM pages pg WHERE pg.project_id=p.id AND pg.deleted_at IS NULL) AS page_count FROM projects p
 JOIN users u ON u.id=p.owner_id LEFT JOIN members m ON m.project_id=p.id AND m.email=?
 WHERE p.deleted_at IS NULL AND (p.owner_id=? OR m.email IS NOT NULL)`
export async function listProjects(env:Env,a:Actor){
 if(a.projectFilter?.length===0)return []
 const filters=a.projectFilter?(' AND p.id IN ('+a.projectFilter.map(()=>'?').join(',')+')'):''
 return (await query(env,projectsSQL+filters+' ORDER BY p.updated_at DESC LIMIT 100',a.id,a.email,a.id,...(a.projectFilter??[])).all<Project>()).results
}
export async function project(env:Env,a:Actor,pid:string){
 if(!validProject(pid)||(a.projectFilter&&!a.projectFilter.includes(pid)))throw missing()
 const p=await query(env,projectsSQL+' AND p.id=?',a.id,a.email,a.id,pid).first<Project>()
 if(!p)throw missing()
 return p
}
export async function createProject(env:Env,a:Actor,raw:string){
 if(a.scope!=='write'||a.projectFilter!==null)throw new FlatbedError(403,'read_only','This connection cannot create projects.')
 const name=nameSchema.parse(raw), pid=id('prj'),pg=id('pg'),now=Date.now()
 await env.DB.batch([query(env,'INSERT INTO projects(id,owner_id,name,updated_at) VALUES(?,?,?,?)',pid,a.id,name,now),
  query(env,"INSERT INTO pages(id,project_id,name,position) VALUES(?,?,'Page 1',0)",pg,pid),
  query(env,"INSERT INTO events(id,project_id,actor_id,kind,item_id,created_at) VALUES(?,?,?,'project_created',?,?)",id('evt'),pid,a.id,pid,now)])
 return {id:pid,pageId:pg,name}
}
export async function getBoard(env:Env,a:Actor,pid:string,pg?:string){
 const p=await project(env,a,pid)
 const pages=(await query(env,'SELECT id,name,layout,position FROM pages WHERE project_id=? AND deleted_at IS NULL ORDER BY position,id',pid).all<{id:string,name:string,layout:string,position:number}>()).results
 const page=pg?pages.find(row=>row.id===pg):pages[0]
 if(!page)throw missing()
 const artboards=(await query(env,'SELECT id,key,name,color,description,position FROM artboards WHERE page_id=? AND deleted_at IS NULL ORDER BY position,id',page.id).all()).results
 const components=(await query(env,`SELECT c.id,c.artboard_id,c.key,c.name,c.type,c.description,c.width,c.height,c.position,c.revision,c.write_note AS note,
 CASE WHEN c.type='note' THEN c.source ELSE NULL END AS source FROM components c JOIN artboards b ON b.id=c.artboard_id WHERE b.page_id=? AND b.deleted_at IS NULL AND c.deleted_at IS NULL ORDER BY c.position,c.id`,page.id).all()).results
 return {project:p,pages,page,artboards,components}
}
export async function addPage(env:Env,a:Actor,pid:string,raw?:string){
 const p=await project(env,a,pid); if(!canWrite(a,p.role))throw new FlatbedError(403,'read_only','You do not have permission to add pages.')
 const pg=id('pg'),now=Date.now()
 const role=`(p.owner_id=? OR EXISTS(SELECT 1 FROM members m WHERE m.project_id=p.id AND m.email=? AND m.role='collaborator'))`
 const write=await env.DB.batch([
  query(env,`INSERT INTO pages(id,project_id,name,position)
   SELECT ?,p.id,COALESCE(?, 'Page ' || ((SELECT COUNT(*) FROM pages WHERE project_id=p.id)+1)),COALESCE((SELECT MAX(position)+1 FROM pages WHERE project_id=p.id),0) FROM projects p WHERE p.id=? AND p.deleted_at IS NULL AND ${role} AND (SELECT COUNT(*) FROM pages WHERE project_id=p.id AND deleted_at IS NULL)<100`,pg,raw?nameSchema.parse(raw):null,pid,a.id,a.email),
  query(env,"UPDATE projects SET revision=revision+1, updated_at=? WHERE id=? AND EXISTS(SELECT 1 FROM pages WHERE id=?)",now,pid,pg),
  query(env,"INSERT INTO events(id,project_id,actor_id,kind,item_id,created_at) SELECT ?,project_id,?,'page_created',id,? FROM pages WHERE id=?",id('evt'),a.id,now,pg)])
 if(!write[0].meta.changes)throw new FlatbedError(409,'not_saved','Could not add the page. Check your access or the project page limit.')
 return {id:pg}
}
