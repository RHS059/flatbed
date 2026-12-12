import React,{useEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {File,Frame,Link2,Minus,Plus,RefreshCw,Settings,Sparkles,Square,Maximize2,X,PanelLeft,Search,ChevronDown,ChevronRight,EllipsisVertical} from 'lucide-react'
import '@fontsource-variable/inter/wght.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import {api,APIError,type Account,type Board,type Project} from './api'
import {DownloadScreen,FocusScreen,RevisionPicker,useRevision} from './handoff'
import {fitBounds,framePath,layout,parseView,zoomAt,type View} from './layout'
import {demoBoard,demoDocument} from './demo'
import {Connections} from './connection-panel'
import {FrameItem} from './board-frames'
import {ArtboardShareControl,PublicArtboard} from './public-share'
import './style.css'
const dirs=()=>location.pathname.split('/').filter(Boolean)
const start={x:48,y:96,z:1}
function demoView(pageId?:string):View{
 const d=demoBoard(pageId),a=layout(d.artboards,d.components,'row',true)
 if(!a.length)return start
 const width=innerWidth-(innerWidth>=900?56+Math.min(405,Math.max(272,innerWidth*.212)):0)
 const bounds={x:0,y:0,width:Math.max(...a.map(x=>x.x+x.width)),height:Math.max(...a.map(x=>x.y+x.height))}
 const next=fitBounds(bounds,{width,height:innerHeight},Math.max(24,Math.min(120,Math.floor(width*.08))),.54)
 return {...next,y:56}
}
async function copy(text:string,report:(s:string)=>void){try{await navigator.clipboard.writeText(text);report('Copied.')}catch{report('Could not copy automatically. Copy the address from the address bar.')}}
function App(){
 const [acct,setAccount]=useState<Account>(),[error,setError]=useState(''),[loading,setLoading]=useState(true),[note,setNote]=useState(''),[projects,setProjects]=useState<Project[]>([])
 const [theme,setTheme]=useState(()=>{const old=localStorage.getItem('flatbed.theme');return localStorage.getItem('flatbed.theme.v2')??(old==='paper'||old==='ink'?old:'ink')})
 const [live,setLive]=useState(localStorage.getItem('flatbed.live')!=='off')
 const [path,setPath]=useState(dirs)
 useEffect(()=>{const f=()=>setPath(dirs());addEventListener('popstate',f);return()=>removeEventListener('popstate',f)},[])
 function go(url:string){history.pushState({},'',url);setPath(dirs());setNote('')}
 useEffect(()=>{const media=matchMedia('(prefers-color-scheme:dark)');const sync=()=>document.documentElement.dataset.theme=theme==='system'?(media.matches?'ink':'paper'):theme;sync();media.addEventListener('change',sync);localStorage.setItem('flatbed.theme.v2',theme);return()=>media.removeEventListener('change',sync)},[theme])
 useEffect(()=>{if(dirs()[0]==='share'||dirs()[0]==='demo'){setLoading(false);return}api<Account>('/api/account').then(setAccount).catch(e=>{if(!(e instanceof APIError&&e.status===401))setError(e.message)}).finally(()=>setLoading(false))},[])
 useEffect(()=>{if(acct&&(path.length===0||path[0]==='settings'))api<Project[]>('/api/projects').then(setProjects).catch(e=>setError(e.message))},[acct,path])
 if(path[0]==='share'&&path[1])return <PublicArtboard shareKey={path[1]}/>
 return <><a href="#main" className="skip">Skip to content</a><div role="status" className="sr">{note}</div>{path[0]==='demo'?<Workspace pid='prj_demo' pageId={path[1]} go={go} setNote={setNote} live={false} demo/>:loading?<main id="main" className="landing">Loading Flatbed…</main>:path[0]==='guide'?<main id="main" className="landing"><div><h1>Authoring guide</h1><p>Place static mockups on a page. Group related directions in an artboard and return a link for each component.</p><p>People review and organize; the agent supplies the design. Do not put private information in a prompt or a mockup unless the project owner has authorized it.</p><a href="/">Back to Flatbed</a></div></main>:!acct?<main id="main" className="landing"><section><div className="plate">Agent design board</div><h1><Square aria-hidden/> Flatbed</h1><p>A design board that AI agents draw on and people review.</p><p>Compare static mockups across pages and link the exact version you’re discussing.</p>{error&&<p className="error" role="alert">{error}</p>}<a className="primary button" href={'/signin-with-chatgpt?return_to='+encodeURIComponent(location.pathname+location.search)}>Sign in with ChatGPT</a><p className='demo-link'><a href='/demo'>View an example board</a></p></section></main>:path[0]==='p'&&path[1]?<Workspace key={path[1]} pid={path[1]} pageId={path[2]} go={go} setNote={setNote} live={live}/>:<div className="workspace"><nav className="rail" aria-label="Navigation"><button className="railbutton" onClick={()=>go('/')} aria-pressed={!path[0]}><File/>File</button><button className="railbutton bottom" onClick={()=>go('/settings/appearance')} aria-pressed={path[0]==='settings'}><Settings/>Settings</button></nav><main id="main" className="projects">{path[0]==='settings'?<><div className="plate">Preferences</div><h1>Settings</h1><section className="projectbox"><h2>Appearance</h2><label>Theme <select value={theme} onChange={e=>setTheme(e.target.value)}><option value="system">System</option><option value="paper">Paper</option><option value="ink">Ink</option></select></label><label><input type="checkbox" checked={live} onChange={e=>{setLive(e.target.checked);localStorage.setItem('flatbed.live',e.target.checked?'on':'off')}}/> Live updates</label></section><Connections projects={projects}/><section className="projectbox"><h2>Account</h2><p>{acct.name}<br/>{acct.email}</p><a href="/signout-with-chatgpt?return_to=/">Sign out</a></section></>:<><div className="plate">Flatbed</div><div className="row spread"><h1>Projects</h1><NewProject onCreate={async name=>{const p=await api<{id:string,pageId:string}>('/api/projects',{name});go('/p/'+p.id+'/'+p.pageId)}}/></div>{error&&<p role="alert" className="error">{error}</p>}{projects.length?<ul className="projectlist">{projects.map(p=><li key={p.id}><button className="projectrow" onClick={()=>go('/p/'+p.id)}><strong>{p.name}</strong><span>{p.owner_name}</span><span className="plate">{p.page_count} pages</span></button></li>)}</ul>:<section className="projectbox"><h2>Start with an empty board</h2><p>Create a project to organize pages and review what your agent publishes.</p></section>}</>}</main></div>}</>
}
function NewProject({onCreate}:{onCreate:(name:string)=>Promise<void>}){
 const dlg=useRef<HTMLDialogElement>(null),[name,setName]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('')
 return <><button className="primary" onClick={()=>{setError('');setName('');dlg.current?.showModal()}}><Plus/> New project</button><dialog ref={dlg} aria-labelledby="new-project"><form onSubmit={async e=>{e.preventDefault();setBusy(true);setError('');try{await onCreate(name);dlg.current?.close()}catch(err){setError((err as Error).message)}finally{setBusy(false)}}}><h2 id="new-project">New project</h2><label>Name<input autoFocus value={name} onChange={e=>setName(e.target.value)} required maxLength={120}/></label>{error&&<p className="error" role="alert">{error}</p>}<div className="row end"><button type="button" onClick={()=>dlg.current?.close()}>Cancel</button><button className="primary" disabled={busy||!name.trim()}>{busy?'Creating…':'Create project'}</button></div></form></dialog></>
}
function Workspace({pid,pageId,go,setNote,live,demo=false}:{pid:string,pageId?:string,go:(s:string)=>void,setNote:(s:string)=>void,live:boolean,demo?:boolean}){
 const [data,setData]=useState<Board>(),[fault,setFault]=useState(''),[status,setStatus]=useState(''),[panel,setPanel]=useState<'file'|'agents'|null>('file')
 const [selected,setSelected]=useState(new URLSearchParams(location.search).get('node')??''),[focus,setFocus]=useState(new URLSearchParams(location.search).get('view')==='focus')
 const [view,setView]=useState<View>(()=>parseView(new URLSearchParams(location.search).get('v'))??(demo?demoView(pageId):start))
 const [pin,setPin]=useState(()=>{const n=Number(new URLSearchParams(location.search).get('rev'));return Number.isSafeInteger(n)&&n>0?n:null})
 const [collapsed,setCollapsed]=useState<Set<string>>(()=>new Set()),[menu,setMenu]=useState(false)
 const [space,setSpace]=useState(false), [drawer,setDrawer]=useState(false), [query,setQuery]=useState('')
 const canvas=useRef<HTMLDivElement>(null),last=useRef(0),drag=useRef<null|{px:number,py:number,x:number,y:number}>(null)
 const get=async(signal?:{ignore:boolean})=>{const value=demo?demoBoard(pageId):await api<Board>('/api/projects/'+pid+'/board'+(pageId?'?page='+encodeURIComponent(pageId):''));if(signal?.ignore)return
 setData(value);setFault('');last.current=value.project.revision;setSelected(x=>value.artboards.some(a=>a.id===x)||value.components.some(c=>c.id===x)?x:'');return value}
 const refresh=()=>get().then(()=>{setStatus('Up to date');setNote('Up to date')}).catch(e=>setFault(e.message))
 useEffect(()=>{const signal={ignore:false};setData(undefined);setFault('');setView(parseView(new URLSearchParams(location.search).get('v'))??(demo?demoView(pageId):start));const params=new URLSearchParams(location.search),rev=Number(params.get('rev'))
 setPin(Number.isSafeInteger(rev)&&rev>0?rev:null);setFocus(params.get('view')==='focus');setSelected(params.get('node')??'');get(signal).catch(e=>{if(!signal.ignore)setFault(e.message)});return()=>{signal.ignore=true}},[pid,pageId])
 useEffect(()=>{if(!data)return;const timeout=setTimeout(()=>{const url=new URL(location.href);url.searchParams.set('v',[Math.round(view.x),Math.round(view.y),+view.z.toFixed(3)].join(','));if(selected)url.searchParams.set('node',selected);else url.searchParams.delete('node');if(!pin||!selected)url.searchParams.delete('rev');else url.searchParams.set('rev',String(pin));if(focus&&selected)url.searchParams.set('view','focus');else url.searchParams.delete('view');history.replaceState({},'',url)},200);return()=>clearTimeout(timeout)},[view,selected,focus,pin,data])
 useEffect(()=>{if(!live||!data)return;let stop=false;const poll=async()=>{if(stop||document.hidden)return;try{const x=await api<{revision:number}>('/api/projects/'+pid+'/sync');if(!stop&&x.revision!==last.current){await get();setStatus('Updated');setNote('New changes loaded')}}catch{if(!stop)setStatus('Refresh to reconnect')}};const int=setInterval(poll,4000);document.addEventListener('visibilitychange',poll);return()=>{stop=true;clearInterval(int);document.removeEventListener('visibilitychange',poll)}},[live,!!data,pid,pageId])
 useEffect(()=>{const el=canvas.current;if(!el)return;const wheel=(e:WheelEvent)=>{if(e.target instanceof Element&&e.target.closest('.toolbar'))return;e.preventDefault();const r=el.getBoundingClientRect();setView(v=>e.ctrlKey||e.metaKey?zoomAt(v,v.z*Math.exp(-e.deltaY/280),e.clientX-r.left,e.clientY-r.top):{...v,x:v.x-e.deltaX,y:v.y-e.deltaY})};el.addEventListener('wheel',wheel,{passive:false});return()=>el.removeEventListener('wheel',wheel)},[!!data])
 const centerZoom=(m:number)=>{const r=canvas.current?.getBoundingClientRect();setView(v=>zoomAt(v,v.z*m,(r?.width??0)/2,(r?.height??0)/2))}
 const latest=data?.components.find(c=>c.id===selected)
 const {item:component,loading:loadingRevision,error:revisionError}=useRevision(pid,latest,pin,demo)
 const items=(data?.components??[]).map(c=>c.id!==selected?c:component??{...c,type:'unavailable',name:'Revision '+pin,description:revisionError??'Loading revision…',source:null})
 const artboards=layout(data?.artboards??[],items,data?.page.layout,demo)
 const initialFrame=(box?:{x:number,y:number,width:number,height:number})=>{
  const r=canvas.current?.getBoundingClientRect();if(!r||!artboards.length)return
  const whole={x:0,y:0,width:Math.max(...artboards.map(a=>a.x+a.width)),height:Math.max(...artboards.map(a=>a.y+a.height))}
  const next=fitBounds(box??whole,r,Math.max(32,Math.min(120,Math.floor(r.width*.08))),box?.width?1:demo ? .54 : 1)
  setView(box?next:{...next,y:56})
 }
 const lastFit=useRef('')
 useEffect(()=>{if(!data||loadingRevision||!artboards.length||lastFit.current===data.page.id)return;lastFit.current=data.page.id
  const q=new URLSearchParams(location.search);if(q.has('v'))return
  const hit=artboards.find(a=>a.id===selected||a.components.some(c=>c.id===selected))
  const child=hit?.components.find(c=>c.id===selected)
  initialFrame(hit&&child?{...child,x:hit.x+child.x,y:hit.y+child.y}:hit)
 },[data?.page.id,artboards.length,loadingRevision])
 const chosen=component??data?.artboards.find(i=>i.id===selected)
 function pick(id:string,move=false){if(id!==selected)setPin(null);setSelected(id);setDrawer(false);if(move){const hit=artboards.find(a=>a.id===id||a.components.some(c=>c.id===id));if(hit){const child=hit.components.find(c=>c.id===id);setView(v=>({...v,x:48-(hit.x+(child?.x??0))*v.z,y:96-(hit.y+(child?.y??0))*v.z}))}}}
 const share=(target=selected)=>{const u=new URL(pathTo(data?.page.id??''),location.origin);if(target)u.searchParams.set('node',target);const item=data?.components.find(c=>c.id===target);if(item)u.searchParams.set('rev',String((target===selected?pin:null)??item.revision));if(item&&focus&&target===selected)u.searchParams.set('view','focus');return u.href}
 const artLink=(a:{id:string,name:string})=><button className="bare artboard-link" type="button" aria-label={(a.id.startsWith('cmp_')?'Copy revision link to ':'Copy workspace link to ')+a.name} title={a.id.startsWith('cmp_')?'Copy revision link':'Copy workspace link'} onClick={()=>void copy(share(a.id),setNote)}><Link2 aria-hidden="true" size={14}/></button>
 const pathTo=(pg:string)=>demo?'/demo/'+pg:'/p/'+pid+'/'+pg
 const iconSize=16
 if(!data)return <main id="main" className="landing"><div>{fault?<><p role="alert">{fault}</p><button onClick={()=>go('/')}>Go to projects</button></>:<p>Loading board…</p>}</div></main>
 return <div className={'workspace flatbed-board'+(demo?' example-board':'')}><nav className="rail" aria-label="Workspace panels">{(['file','agents'] as const).map(p=><button key={p} className="railbutton" aria-pressed={panel===p} onClick={()=>{setPanel(panel===p&&!drawer?null:p);setDrawer(panel!==p||!drawer)}}>{p==='file'?<File/>:<Sparkles/>}{p==='file'?'File':'Agents'}</button>)}<button className="railbutton bottom" onClick={()=>go('/settings/appearance')}><Settings/>Settings</button></nav>
 {panel&&<aside className={'sidebar'+(drawer?' drawer-open':'')} aria-label={panel==='file'?'Files':'Agents'}><div className="panelhead project-head"><h1 className="projectname" title={data.project.name}>{data.project.name}</h1><button className="bare" aria-label="Project options" aria-expanded={menu} onClick={()=>setMenu(!menu)}><EllipsisVertical size={iconSize}/></button>
 {menu&&<div className="project-menu" onKeyDown={e=>{if(e.key==='Escape'){setMenu(false);(e.currentTarget.parentElement?.querySelector('button') as HTMLElement)?.focus()}}}><button onClick={()=>go('/')}>All projects</button><button onClick={()=>{void copy(share(),setNote);setMenu(false)}}>Copy current link</button><button onClick={()=>{setDrawer(false);setPanel(null);setMenu(false)}}>Close sidebar</button></div>}</div>{panel==='file'?<><section><div className="sectionhead"><h2 className="plate">Pages</h2><button className="bare" title="Find a page" aria-label="Find a page" onClick={()=>{const field=document.getElementById('page-filter');field?.parentElement?.classList.toggle('search-on');if(field?.parentElement?.classList.contains('search-on'))field.focus();else setQuery('')}}><Search size={iconSize}/></button><button className="bare" title="Add page" aria-label="Add page" disabled={data.project.role==='viewer'} onClick={async()=>{try{const p=await api<{id:string}>('/api/projects/'+pid+'/pages',{});go(pathTo(p.id))}catch(e){setFault((e as Error).message)}}}><Plus size={iconSize}/></button></div><input id="page-filter" className="page-filter" placeholder="Filter pages" aria-label="Filter pages" value={query} onChange={e=>setQuery(e.target.value)}/><ul className="rows">{data.pages.filter(p=>p.name.toLowerCase().includes(query.toLowerCase())).map(p=><li key={p.id}><button className="tree-row" aria-current={p.id===data.page.id?'page':undefined} onClick={()=>{go(pathTo(p.id));setDrawer(false)}}><File size={16}/>{p.name}</button></li>)}</ul></section><section><div className="sectionhead"><h2 className="plate">Artboards</h2></div>{!artboards.length?<p className="muted inset">No artboards on this page.</p>:<ul className="rows board-tree">{artboards.map(a=><li key={a.id}><div className="board-row"><button className="disclosure bare" aria-label={(collapsed.has(a.id)?'Expand ':'Collapse ')+a.name} aria-expanded={!collapsed.has(a.id)} aria-controls={'items-'+a.id} onClick={()=>setCollapsed(prev=>{const next=new Set(prev);if(next.has(a.id))next.delete(a.id);else next.add(a.id);return next})}>{collapsed.has(a.id)?<ChevronRight/>:<ChevronDown/>}</button><button className="tree-row" aria-pressed={selected===a.id} onClick={()=>pick(a.id,true)}><Frame size={16}/><span>{a.name}</span></button>{artLink(a)}</div><ul className="children" id={'items-'+a.id} hidden={collapsed.has(a.id)}>{a.components.map(c=><li key={c.id}><button className="tree-row" aria-pressed={selected===c.id} onClick={()=>pick(c.id,true)}><Square size={16}/><span>{c.name}</span></button></li>)}</ul></li>)}</ul>}</section></>:<section><div className="sectionhead"><h2 className="plate">Agents</h2></div><p className="muted inset">Manage scoped agent connections from Settings.</p><button className="inset" onClick={()=>go('/settings/agents')}>Manage connections</button><a className="inset" href="/guide">Read the authoring guide</a></section>}</aside>}
 <main id="main" ref={canvas} tabIndex={0} aria-label={'Canvas: '+data.page.name} className={'canvas'+(space?' grab':'')} onKeyDown={e=>{if((e.target as HTMLElement).closest('button'))return;if(e.key==='Escape')pick('');else if(e.key===' '){e.preventDefault();setSpace(true)}else if(e.key==='+'||e.key==='=')centerZoom(1.2);else if(e.key==='-')centerZoom(1/1.2);else if(e.key.toLowerCase()==='r')refresh();else if(e.shiftKey&&e.key.startsWith('Arrow')){e.preventDefault();setView(v=>({...v,x:v.x+(e.key==='ArrowLeft'?48:e.key==='ArrowRight'?-48:0),y:v.y+(e.key==='ArrowUp'?48:e.key==='ArrowDown'?-48:0)}))}}} onKeyUp={e=>{if(e.key===' ')setSpace(false)}} onBlur={()=>setSpace(false)} onPointerDown={e=>{if((e.target as Element).closest('button,.toolbar,.empty'))return;if(e.button===1||space||e.pointerType==='touch'){e.preventDefault();drag.current={px:e.clientX,py:e.clientY,x:view.x,y:view.y};e.currentTarget.setPointerCapture(e.pointerId)}else pick('')}} onPointerMove={e=>{if(drag.current){const d=drag.current;setView(v=>({...v,x:d.x+e.clientX-d.px,y:d.y+e.clientY-d.py}))}}} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null}>
 <div className="toolbar" role="group" aria-label="Canvas tools"><button className="bare mobile" aria-label="Open pages" onClick={()=>{setPanel('file');setDrawer(!drawer)}}><PanelLeft size={iconSize}/></button><button onClick={refresh}><RefreshCw size={iconSize}/> Refresh</button><span className="status" aria-live="polite">{status|| (demo?'Example board':live?'Live':'Paused')}</span><button className="bare" aria-label="Zoom out" onClick={()=>centerZoom(1/1.2)}><Minus size={iconSize}/></button><button className="plate" title="Fit all artboards" onClick={()=>artboards.length?initialFrame():setView(start)}>{Math.round(view.z*100)}%</button><button className="bare" aria-label="Zoom in" onClick={()=>centerZoom(1.2)}><Plus size={iconSize}/></button></div>
 {fault&&<p className="toast error" role="alert">{fault}</p>}
 {!artboards.length?<section className="empty"><Frame aria-hidden size={28}/><h1>{data.page.name}</h1><p>This page has no artboards yet. An agent can publish design directions here when publishing is enabled.</p></section>:<div className="world" style={{transform:`translate(${view.x}px,${view.y}px) scale(${view.z})`}}>{artboards.map(a=><section key={a.id} className="artboard" data-color={a.color} data-selected={selected===a.id} style={{left:a.x,top:a.y,width:a.width,height:a.height}}><div className="artlabel-plate" style={{transform:`scale(${1/view.z})`}}><button className="artlabel plate" onClick={()=>pick(a.id)}>{a.name}</button>{artLink(a)}</div>{a.components.map(c=><div className="component" data-selected={selected===c.id} key={c.id} style={{left:c.x,top:c.y,width:c.width,height:c.height}}>
 <div className="item-label" style={{transform:`scale(${1/view.z})`}} title={c.name}>{c.name}</div>
 <FrameItem item={c} doc={demo?demoDocument(c):undefined} src={demo?undefined:framePath(pid,c)} selected={selected===c.id} onSelect={()=>pick(c.id)} onOpen={()=>{pick(c.id);setFocus(true)}} live={demo||c.width*view.z>=120}/>
 </div>)}</section>)}</div>}
 </main>{(chosen||latest)&&<aside className="inspector" aria-label="Inspector">
  <div className="panelhead"><h2 className="plate">Inspector</h2><button className="bare" aria-label="Close inspector" onClick={()=>pick('')}><X size={16}/></button></div>
  <section className="inset">
   {chosen&&<><div className="row inspector-item-title"><h2>{chosen.name}</h2>{artLink(chosen)}</div><p>{chosen.description}</p></>}
   {latest&&<>
    {component&&<p className="plate">{component.width} × {component.height} px / Rev {component.revision}</p>}
    {(!demo||latest.revision>1)&&<RevisionPicker latest={latest.revision} pin={pin} pick={setPin}/>}
    {loadingRevision&&<p role="status">Loading revision…</p>}
    {revisionError&&<><p role="alert" className="error">{revisionError}</p><button onClick={()=>setPin(null)}>Open latest</button></>}
    {component?.note&&<><h3 className="plate">Revision note</h3><p>{component.note}</p></>}
    {component&&<div className="stack"><button onClick={()=>setFocus(true)}><Maximize2 size={16}/> Open</button><DownloadScreen pid={pid} item={component} doc={demo?demoDocument(component):undefined}/></div>}
   </>}
   {!latest&&(demo||data.project.role==='owner')&&<ArtboardShareControl key={selected} project={pid} artboard={selected} preview={demo}/>}
  </section>
 </aside>}
 {focus&&component&&<FocusScreen pid={pid} item={component} doc={demo?demoDocument(component):undefined} siblings={items.filter(c=>c.artboard_id===component.artboard_id)} close={()=>setFocus(false)} pick={id=>pick(id,true)} link={()=>void copy(share(),setNote)}/>}
 </div>
}
createRoot(document.getElementById('root')!).render(<App/>)
