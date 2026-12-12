import {z} from 'zod'
import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js'
import {WebStandardStreamableHTTPServerTransport} from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js'
import {getBoard,listProjects,FlatbedError,type Env} from './core'
import {agentIdentity,createArtboard,createBoardSchema,findItems,putComponent,putSchema,visibleComponent} from './publishing'
const hint={readOnlyHint:true,openWorldHint:false}
const write={readOnlyHint:false,destructiveHint:false,idempotentHint:true,openWorldHint:false}
export const guide='Flatbed renders static mockups. Read the outline, create an artboard on an existing page, and publish a component under a stable key. Use a new key for a separate direction. To update an existing item, send if_revision from the outline. Notes are plain text. HTML accepts common structural tags, class selectors, internal CSS, media queries, and safe inline styles; no scripts or remote resources. Return the component URL to the person.'
export async function handleMCP(r:Request,env:Env):Promise<Response>{
 const origin=new URL(r.url).origin,src=r.headers.get('origin')
 if(src&&src!==origin)throw new FlatbedError(403,'origin','Request rejected.')
 const a=await agentIdentity(r,env)
 const url=(pid:string,pg?:string,node?:string)=>origin+'/p/'+pid+(pg?'/'+pg:'')+(node?'?node='+encodeURIComponent(node):'')
 const ok=(payload:unknown)=>({content:[{type:'text' as const,text:JSON.stringify(payload)}]})
 async function run(work:()=>unknown){try{return ok(await work())}catch(err){const payload=err instanceof FlatbedError?{code:err.code,message:err.message}:err instanceof z.ZodError?{code:'invalid_input',message:'Check the tool inputs.'}:{code:'unexpected',message:'Flatbed could not complete the request.'};return {...ok(payload),isError:true,structuredContent:payload}}}
 const server=new McpServer({name:'flatbed',version:'0.2.0'},{instructions:guide})
 server.registerTool('get_profile',{description:'Show who the connection represents.',annotations:hint,_meta:{'openai/profile':true}},()=>ok({id:a.id,name:a.name,scope:a.scope,projects:a.projectFilter}))
 server.registerTool('get_guide',{description:'Read the Flatbed static mockup authoring guide.',annotations:hint},()=>ok({guide}))
 server.registerTool('list_projects',{description:'List projects available to this connection.',annotations:hint},()=>run(async()=>(await listProjects(env,a)).map(p=>({id:p.id,name:p.name,role:p.role,url:url(p.id)}))))
 server.registerTool('get_outline',{description:'Read a project page, artboards and component metadata.',inputSchema:{project_id:z.string(),page_id:z.string().optional()},annotations:hint},x=>run(async()=>{
  const b=await getBoard(env,a,x.project_id,x.page_id);return {...b,pages:b.pages.map(p=>({...p,url:url(x.project_id,p.id)})),artboards:b.artboards.map(row=>({...row,url:url(x.project_id,b.page.id,String(row.id))})),components:b.components.map(({source,...row})=>({...row,url:url(x.project_id,b.page.id,String(row.id))}))}
 }))
 server.registerTool('find',{description:'Find a page, artboard, or mockup by name or description within the connected project.',inputSchema:{project_id:z.string(),query:z.string().trim().min(1).max(120)},annotations:hint},x=>run(async()=>(await findItems(env,a,x.project_id,x.query)).map(hit=>({...hit,url:url(x.project_id,hit.page_id,hit.type==='page'?undefined:hit.id)}))))
 server.registerTool('get_component',{description:'Read a component, optionally at a specific saved revision.',inputSchema:{project_id:z.string(),component_id:z.string(),revision:z.number().int().positive().optional()},annotations:hint},x=>run(async()=>{
  const c=await visibleComponent(env,a,x.project_id,x.component_id,x.revision);return {...c,url:url(x.project_id,c.page_id,c.id)+(x.revision?'&rev='+x.revision:'')}
 }))
 server.registerTool('create_artboard',{description:'Create an artboard on a page; retries with the same key return the same artboard.',inputSchema:createBoardSchema.shape,annotations:write},x=>run(async()=>{
  const b=await createArtboard(env,a,x);return {...b,url:url(x.project_id,x.page_id,b.id)}
 }))
 server.registerTool('put_component',{description:'Publish a note or restricted static HTML into an existing artboard. Use a new key to keep variants side by side.',inputSchema:putSchema.shape,annotations:write},x=>run(async()=>{
  const {component,created,warnings}=await putComponent(env,a,x);const {source,...c}=component;
  return {component:{...c,url:url(x.project_id,c.page_id,c.id),revision_url:url(x.project_id,c.page_id,c.id)+'&rev='+c.revision},created,warnings}
 }))
 const transport=new WebStandardStreamableHTTPServerTransport({enableJsonResponse:true,maxRequestBodySize:768*1024})
 await server.connect(transport)
 const result=await transport.handleRequest(r)
 if(result.headers.get('content-type')?.startsWith('text/event-stream'))return result
 await transport.close()
 return result
}
