import {useEffect,useState} from 'react'
import {api,type Project} from './api'
type Connection={id:string,project_id:string,name:string,scope:'read'|'write',expires_at:number,revoked_at:number|null}
export function Connections({projects}:{projects:Project[]}){
 const [enabled,setEnabled]=useState(false),[native,setNative]=useState(false),[list,setList]=useState<Connection[]>([]),[name,setName]=useState(''),[project,setProject]=useState(''),[scope,setScope]=useState('read'),[token,setToken]=useState(''),[status,report]=useState(''),[busy,setBusy]=useState(false)
 const load=()=>api<Connection[]>('/api/connections').then(setList)
 useEffect(()=>{api<{enabled:boolean,native:boolean}>('/api/publishing/status').then(x=>{setEnabled(x.enabled);setNative(x.native);if(x.enabled&&!x.native)return load()}).catch(()=>report('Could not check connections.'))},[])
 if(!enabled)return <section className="projectbox"><h2>Agents</h2><p>Agent publishing is not enabled on this build.</p></section>
 if(native)return <section className="projectbox"><h2>Agent connections</h2><p>Connect the Flatbed app in ChatGPT, then name a project and describe the mockup in chat. The agent can use the projects your account can access; it does not need a token from you.</p><a href="/guide">Read the authoring guide</a></section>
 const dest=projects.find(p=>p.id===project)
 return <section className="projectbox"><h2>Agent connections</h2><p>Create a connection for one project. Use read-only access unless the agent needs to publish.</p>
 <form onSubmit={async e=>{e.preventDefault();report('');setToken('');setBusy(true);try{const r=await api<{token:string}>('/api/connections',{project_id:project,name,scope,days:90});setToken(r.token);await load();report('Connection created. Copy the token now.')}catch(x){report((x as Error).message)}finally{setBusy(false)}}}>
 <label>Name <input value={name} onChange={e=>setName(e.target.value)} required maxLength={120}/></label>
 <label>Project <select value={project} required onChange={e=>{setProject(e.target.value);setScope('read')}}><option value="">Choose a project</option>{projects.map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select></label>
 <label>Scope <select value={scope} onChange={e=>setScope(e.target.value)}><option value="read">Read only</option><option value="write" disabled={!dest||dest.role==='viewer'}>Read and write</option></select></label>
 <button className="primary" disabled={busy||!dest||!name.trim()}>Create 90-day token</button></form>
 {token&&<div className="tokenbox"><p>This token is shown once. Store it privately. For Codex, set the <code>FLATBED_TOKEN</code> environment variable and configure the server at <code>{location.origin}/mcp</code> with <code>bearer_token_env_var = "FLATBED_TOKEN"</code>.</p>
 <input aria-label="New connection token" readOnly value={token}/>
 <div className="stack"><button onClick={async()=>{try{await navigator.clipboard.writeText(token);report('Token copied.')}catch{report('Select and copy the token manually.')}}}>Copy token</button><button onClick={()=>setToken('')}>Hide token</button></div></div>}
 <p role="status">{status}</p>
 {!!list.length&&<ul className="connection-list">{list.map(c=><li key={c.id}><span><strong>{c.name}</strong> · {c.scope==='write'?'Read and write':'Read only'} · {c.revoked_at?'Revoked':Date.now()>=c.expires_at?'Expired':'Expires '+new Date(c.expires_at).toLocaleDateString()}</span>
 {!c.revoked_at&&<button disabled={busy} onClick={async()=>{setBusy(true);try{await api('/api/connections/'+c.id+'/revoke',{});setToken('');await load();report('Connection revoked.')}catch(x){report((x as Error).message)}finally{setBusy(false)}}}>Revoke {c.name}</button>}</li>)}</ul>}
 </section>
}
