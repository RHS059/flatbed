import type {Artboard,BoardItem} from './layout'
export type Project={id:string,name:string,owner_name:string,updated_at:number,revision:number,role:'owner'|'collaborator'|'viewer',page_count:number}
export type Page={id:string,name:string,layout?:string}
export type Board={project:Project,pages:Page[],page:Page,artboards:Artboard[],components:BoardItem[]}
export type Account={id:string,email:string,name:string}
export class APIError extends Error{constructor(public status:number,message:string){super(message)}}
export async function api<T>(url:string,data?:unknown):Promise<T>{
 const r=await fetch(url,data===undefined?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json','X-Flatbed-Request':'1'},body:JSON.stringify(data)})
 let value
 try{value=await r.json()}catch{throw new APIError(r.status,'Flatbed is not connected to its server.')}
 if(!r.ok)throw new APIError(r.status,(value as {message?:string}|null)?.message??'Request failed.')
 return value as T
}
