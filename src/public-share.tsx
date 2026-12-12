import {useEffect,useState} from 'react'
import {Link2} from 'lucide-react'
import {api} from './api'
type Shared={path:string,published_at:number}
type Snapshot={name:string,description:string,components:{name:string,description:string,type:'html'|'note',width:number,height:number,source?:string,url?:string}[]}
export function PublicArtboard({shareKey}:{shareKey:string}){
 const [data,setData]=useState<Snapshot>(),[unavailable,setUnavailable]=useState(false)
 useEffect(()=>{let wait=true;api<Snapshot>('/share/'+encodeURIComponent(shareKey)+'/data').then(d=>{if(wait)setData(d)}).catch(()=>{if(wait)setUnavailable(true)});return()=>{wait=false}},[shareKey])
 return <main id="main" className="public-artboard">
   {!data?<p role="status">{unavailable?'This artboard is not available.':'Loading artboard…'}</p>:<>
   <header><span className="plate">Flatbed / Public artboard</span><h1>{data.name}</h1><p>{data.description}</p></header>
   <div className="public-frames">{data.components.map((c,i)=><article key={i}><h2>{c.name}</h2><p>{c.description}</p>{c.type==='html'?<div className="public-document"><iframe sandbox="" title={c.name} src={c.url} loading="lazy" style={{width:c.width,height:c.height}}/></div>:<pre>{c.source}</pre>}</article>)}</div>
   </>}
 </main>
}
export function ArtboardShareControl({project,artboard,preview=false}:{project:string,artboard:string,preview?:boolean}){
 const route='/api/projects/'+encodeURIComponent(project)+'/artboards/'+encodeURIComponent(artboard)+'/share'
 const [enabled,setEnabled]=useState(false),[current,setCurrent]=useState<Shared|null>(null),[busy,setBusy]=useState(false),[confirmed,setConfirmed]=useState(false),[notice,report]=useState('')
 useEffect(()=>{if(preview)return;let wait=true;api<{publicSharing:boolean}>('/api/publishing/status').then(x=>{if(wait&&x.publicSharing)return api<Shared|null>(route).then(s=>{if(wait){setCurrent(s);setEnabled(true)}})}).catch(()=>{});return()=>{wait=false}},[route,preview])
 if(!enabled)return <section className="share-controls"><h3>Public access</h3><p>{preview?'Public links are off in this private preview.':'Public sharing is not enabled on this site yet.'}</p><button disabled>Make public</button></section>
 async function apply(action:'publish'|'private'){
  setBusy(true);report('')
  try{if(action==='private'){await api(route,{action});setCurrent(null);report('Public link disabled.')}else{setCurrent(await api<Shared>(route,{action}));report('Public snapshot published.')}setConfirmed(false)}catch(e){report((e as Error).message)}finally{setBusy(false)}
 }
 return <section className="share-controls"><h3>Public access</h3><p>{current?'Anyone with the link can view this saved snapshot without signing in.':'Only people with project access can see this artboard.'}</p>
 {confirmed?<><p>Anyone with the link will be able to see this artboard and its mockups. Other pages, artboards and drafts stay private.</p><div className="stack"><button disabled={busy} onClick={()=>void apply('publish')}>Publish snapshot</button><button disabled={busy} onClick={()=>setConfirmed(false)}>Cancel</button></div></>:
 <div className="stack">{current&&<button disabled={busy} onClick={async()=>{try{await navigator.clipboard.writeText(new URL(current.path,location.origin).href);report('Public link copied.')}catch{report('Could not copy automatically.')}}}><Link2 size={16}/> Copy public link</button>}<button disabled={busy} onClick={()=>setConfirmed(true)}>{current?'Update snapshot':'Make public'}</button>{current&&<button disabled={busy} onClick={()=>void apply('private')}>Make private</button>}</div>}
 <p role="status">{notice}</p></section>
}
