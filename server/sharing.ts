import {type Actor,type Env,FlatbedError,missing,query,project} from './core'
import {storeContent} from './content'
type SharedComponent={name:string,description:string,type:'html'|'note',width:number,height:number,source:string}
type SharedArtboard={name:string,description:string,color:string,components:SharedComponent[]}
const encoded=new TextEncoder()
const tokenShape=/^[a-f0-9]{48}$/
const boardShape=/^ab_[0-9a-hj-km-np-tv-z]{12}$/
export const sharingEnabled=(env:Env)=>env.FLATBED_IDENTITY_ENABLED==='true'&&env.FLATBED_PUBLIC_SHARING_ENABLED==='true'
const forbidden=()=>new FlatbedError(403,'owner_only','Only the project owner can publish or revoke an artboard.')
const join='FROM artboards b JOIN pages pg ON pg.id=b.page_id JOIN projects p ON p.id=pg.project_id'
const active='b.deleted_at IS NULL AND pg.deleted_at IS NULL AND p.deleted_at IS NULL'
async function owner(env:Env,a:Actor,pid:string,board:string){
 if(!sharingEnabled(env))throw missing()
 const p=await project(env,a,pid)
 if(a.connectionId||a.scope!=='write'||p.role!=='owner')throw forbidden()
 if(!boardShape.test(board))throw missing()
 const found=await query(env,`SELECT b.name,b.description,b.color ${join} WHERE b.id=? AND p.id=? AND p.owner_id=? AND ${active}`,board,pid,a.id).first<Omit<SharedArtboard,'components'>>()
 if(!found)throw missing()
 return found
}
export async function shareStatus(env:Env,a:Actor,pid:string,board:string){
 await owner(env,a,pid,board)
 const row=await query(env,'SELECT share_key,published_at FROM artboard_public_shares WHERE artboard_id=?',board).first<{share_key:string,published_at:number}>()
 return row?{path:'/share/'+row.share_key,published_at:row.published_at}:null
}
export async function publishShare(env:Env,a:Actor,pid:string,board:string){
 const b=await owner(env,a,pid,board)
 const components=(await query(env,`SELECT name,description,type,width,height,source FROM components WHERE artboard_id=? AND deleted_at IS NULL ORDER BY position,id LIMIT 31`,board).all<SharedComponent>()).results
 if(components.length>30||components.some(x=>x.type!=='html'&&x.type!=='note'))throw new FlatbedError(422,'unsupported_share','An artboard can share up to 30 supported HTML or text mockups.')
 const data={...b,components:components.map(x=>({...x,source:storeContent(x.type,x.source).source}))}
 const payload=JSON.stringify(data)
 if(encoded.encode(payload).length>900_000)throw new FlatbedError(413,'share_too_large','The artboard is too large to publish as one snapshot.')
 const random=Array.from(crypto.getRandomValues(new Uint8Array(24)),n=>n.toString(16).padStart(2,'0')).join('')
 const row=await query(env,`INSERT INTO artboard_public_shares(artboard_id,share_key,payload,published_at)
 SELECT b.id,?,?,? ${join} WHERE b.id=? AND p.id=? AND p.owner_id=? AND ${active}
 ON CONFLICT(artboard_id) DO UPDATE SET payload=excluded.payload,published_at=excluded.published_at
 RETURNING share_key,published_at`,random,payload,Date.now(),board,pid,a.id).first<{share_key:string,published_at:number}>()
 if(!row)throw missing()
 return {path:'/share/'+row.share_key,published_at:row.published_at}
}
export async function revokeShare(env:Env,a:Actor,pid:string,board:string){
 await owner(env,a,pid,board)
 await query(env,`DELETE FROM artboard_public_shares WHERE artboard_id IN (SELECT b.id ${join} WHERE b.id=? AND p.id=? AND p.owner_id=? AND ${active})`,board,pid,a.id).run()
 return {revoked:true}
}
export async function publicShare(env:Env,token:string){
 if(!sharingEnabled(env)||!tokenShape.test(token))throw missing()
 const row=await query(env,`SELECT s.payload ${join} JOIN artboard_public_shares s ON s.artboard_id=b.id
 WHERE s.share_key=? AND ${active}`,token).first<{payload:string}>()
 if(!row)throw missing()
 return JSON.parse(row.payload) as SharedArtboard
}
