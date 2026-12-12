import {z} from 'zod'
import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js'
import {WebStandardStreamableHTTPServerTransport} from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js'
import {getBoard,listProjects,FlatbedError,identity,missing,type Env} from './core'
import {agentIdentity,createArtboard,createBoardSchema,findItems,putComponent,putSchema,visibleComponent} from './publishing'
const hint={readOnlyHint:true,openWorldHint:false}
const write={readOnlyHint:false,destructiveHint:false,idempotentHint:true,openWorldHint:false}
export const guide='Flatbed renders static mockups. Read the outline, create an artboard on an existing page, and publish a component under a stable key. Use a new key for a separate direction. To update an existing item, send if_revision from the outline. Use desktop and mobile viewport dimensions and publish meaningful states as separate static frames. Add a revision note that explains the change or what a builder should preserve. HTML accepts common structural tags, class selectors, internal CSS, media queries, and safe inline styles; no scripts or remote resources. Return the exact revision URL to the person. Use read_link when given a copied workspace link.'
export async function handleMCP(r:Request,env:Env):Promise<Response>{
 const origin=new URL(r.url).origin,src=r.headers.get('origin')
 if(src&&src!==origin)throw new FlatbedError(403,'origin','Request rejected.')
 const native=env.FLATBED_NATIVE_MCP_ENABLED==='true'&&!r.headers.get('authorization')?.startsWith('Bearer fb_')
 const a=native?await identity(r,env):await agentIdentity(r,env)
 if(native&&a)a.native=true
 const url=(pid:string,pg?:string,node?:string)=>origin+'/p/'+pid+(pg?'/'+pg:'')+(node?'?node='+encodeURIComponent(node):'')
 const ok=(payload:unknown)=>({content:[{type:'text' as const,text:JSON.stringify(payload)}]})
 async function run(work:()=>unknown){try{return ok(await work())}catch(err){const payload=err instanceof FlatbedError?{code:err.code,message:err.message}:err instanceof z.ZodError?{code:'invalid_input',message:'Check the tool inputs.'}:{code:'unexpected',message:'Flatbed could not complete the request.'};return {...ok(payload),isError:true,structuredContent:payload}}}
 type Result=ReturnType<typeof ok>&{isError?:boolean,structuredContent?:{code:string,message:string}}
 const specs=new Map<string,{description:string,schema:z.ZodObject,annotations:typeof hint,run:(arg:unknown)=>Promise<Result>}>()
 function register<T extends z.ZodRawShape>(name:string,config:{description:string,inputSchema?:T,annotations:typeof hint},f:(arg:z.output<z.ZodObject<T>>)=>Result|Promise<Result>){
  const schema=z.object(config.inputSchema??{} as T).strict()
  specs.set(name,{description:config.description,schema,annotations:config.annotations,run:async arg=>{
   const parsed=schema.safeParse(arg)
   if(!parsed.success)return {...ok({code:'invalid_input',message:'Check the tool inputs.'}),isError:true}
   if(!a)return {...ok({code:'identity_required',message:'Connect with ChatGPT and sign in to Flatbed.'}),isError:true}
   return f(parsed.data)
  }})
 }
 const actor=()=>{if(!a)throw new FlatbedError(401,'identity_required','Connect with ChatGPT and sign in to Flatbed.');return a}
 const server=new McpServer({name:'flatbed',version:'0.3.0'},{instructions:guide})
 function tool<T extends z.ZodRawShape>(name:string,config:{description:string,inputSchema?:T,annotations:typeof hint,_meta?:Record<string,unknown>},f:(arg:z.output<z.ZodObject<T>>)=>Result|Promise<Result>){
  if(native)register(name,config,f)
  else {
   const schema=z.object(config.inputSchema??{} as T).strict()
   server.registerTool(name,{description:config.description,annotations:config.annotations,_meta:config._meta,inputSchema:schema as z.ZodObject},arg=>f(arg as z.output<z.ZodObject<T>>))
  }
 }
 tool('get_profile',{description:'Show who the connection represents.',annotations:hint,_meta:{'openai/profile':true}},()=>ok({id:actor().id,name:actor().name,scope:actor().scope,projects:actor().projectFilter}))
 tool('get_guide',{description:'Read the Flatbed static mockup authoring guide.',annotations:hint},()=>ok({guide}))
 tool('list_projects',{description:'List projects available to this connection.',annotations:hint},()=>run(async()=>(await listProjects(env,actor())).map(p=>({id:p.id,name:p.name,role:p.role,url:url(p.id)}))))
 tool('get_outline',{description:'Read a project page, artboards and component metadata.',inputSchema:{project_id:z.string(),page_id:z.string().optional()},annotations:hint},x=>run(async()=>{
  const b=await getBoard(env,actor(),x.project_id,x.page_id);return {...b,pages:b.pages.map(p=>({...p,url:url(x.project_id,p.id)})),artboards:b.artboards.map(row=>({...row,url:url(x.project_id,b.page.id,String(row.id))})),components:b.components.map(({source,...row})=>({...row,url:url(x.project_id,b.page.id,String(row.id))}))}
 }))
 tool('find',{description:'Find a page, artboard, or mockup by name or description within the connected project.',inputSchema:{project_id:z.string(),query:z.string().trim().min(1).max(120)},annotations:hint},x=>run(async()=>(await findItems(env,actor(),x.project_id,x.query)).map(hit=>({...hit,url:url(x.project_id,hit.page_id,hit.type==='page'?undefined:hit.id)}))))
 tool('get_component',{description:'Read a component, optionally at a specific saved revision.',inputSchema:{project_id:z.string(),component_id:z.string(),revision:z.number().int().positive().optional()},annotations:hint},x=>run(async()=>{
  const c=await visibleComponent(env,actor(),x.project_id,x.component_id,x.revision);return {...c,url:url(x.project_id,c.page_id,c.id)+'&rev='+c.revision}
 }))
 tool('create_artboard',{description:'Create an artboard on a page; retries with the same key return the same artboard.',inputSchema:createBoardSchema.shape,annotations:write},x=>run(async()=>{
  const b=await createArtboard(env,actor(),x);return {...b,url:url(x.project_id,x.page_id,b.id)}
 }))
 tool('put_component',{description:'Publish a note or restricted static HTML into an existing artboard. Use a new key to keep variants side by side.',inputSchema:putSchema.shape,annotations:write},x=>run(async()=>{
  const {component,created,warnings}=await putComponent(env,actor(),x);const {source,...c}=component;
  return {component:{...c,url:url(x.project_id,c.page_id,c.id),revision_url:url(x.project_id,c.page_id,c.id)+'&rev='+c.revision},created,warnings}
 }))
 tool('read_link',{description:'Read the exact mockup revision named by a Flatbed workspace link; no remote fetch.',inputSchema:{url:z.string().url().max(1500)},annotations:hint},x=>run(async()=>{
  const link=new URL(x.url),mappedOrigin=env.FLATBED_CANONICAL_ORIGIN
  if(link.origin!==origin&&link.origin!==mappedOrigin)throw missing()
  const match=link.pathname.match(/^\/p\/([^/]+)\/([^/]+)\/?$/),cid=link.searchParams.get('node'),rev=link.searchParams.get('rev')
  if(!match||!cid)throw missing()
  const c=await visibleComponent(env,actor(),match[1],cid,rev===null?undefined:z.coerce.number().int().positive().parse(rev))
  if(c.page_id!==match[2])throw missing()
  return {...c,url:url(match[1],c.page_id,c.id)+'&rev='+c.revision}
 }))
 if(native)return siteRpc(r,specs)
 const transport=new WebStandardStreamableHTTPServerTransport({enableJsonResponse:true,maxRequestBodySize:768*1024})
 await server.connect(transport)
 const result=await transport.handleRequest(r)
 if(result.headers.get('content-type')?.startsWith('text/event-stream'))return result
 await transport.close()
 return result
}


type NativeTool={description:string,schema:z.ZodObject,annotations:typeof hint,run:(arg:unknown)=>Promise<unknown>}
async function siteRpc(r:Request,tools:Map<string,NativeTool>){
 const reply=(id:unknown,result:unknown)=>Response.json({jsonrpc:'2.0',id,result})
 const error=(id:unknown,code:number,message:string)=>Response.json({jsonrpc:'2.0',id,error:{code,message}})
 if(r.method!=='POST')return error(null,-32600,'POST required.')
 const reader=r.body?.getReader()
 if(!reader)return error(null,-32700,'Expected JSON.')
 let body='',bytes=0;const d=new TextDecoder()
 while(true){const chunk=await reader.read();if(chunk.done)break;bytes+=chunk.value.byteLength;if(bytes>768*1024){await reader.cancel();return error(null,-32600,'Request too large.')}body+=d.decode(chunk.value,{stream:true})}
 let p
 try{p=JSON.parse(body+d.decode())}catch{return error(null,-32700,'Invalid JSON.')}
 if(!p||p.jsonrpc!=='2.0'||typeof p.method!=='string')return error(null,-32600,'Invalid request.')
 const id=p.id??null
 if(p.id===undefined&&p.method.startsWith('notifications/'))return new Response(null,{status:202})
 if(p.method==='server/discover')return reply(id,{supportedVersions:['2026-07-28'],capabilities:{tools:{}},serverInfo:{name:'flatbed',version:'0.3.0'}})
 if(p.method==='tools/list')return reply(id,{tools:[...tools].map(([name,t])=>({name,description:t.description,inputSchema:z.toJSONSchema(t.schema,{target:'draft-7',io:'input'}),annotations:t.annotations}))})
 if(p.method==='tools/call'){
  const t=tools.get(p.params?.name)
  if(!t)return error(id,-32602,'Unknown tool.')
  return reply(id,await t.run(p.params.arguments??{}))
 }
 return error(id,-32601,'Method not found.')
}
