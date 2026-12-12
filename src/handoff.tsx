import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {ChevronLeft,ChevronRight,Download,Link2} from 'lucide-react'
import {api} from './api'
import {demoRevision} from './demo'
import {framePath,frameScale,type BoardItem} from './layout'

// Resolve the pin *before* laying out the canvas. An old screen can have very
// different dimensions, text and arrangement than today's revision.
export function useRevision(pid:string,current:BoardItem|undefined,pin:number|null,demo:boolean){
 const [saved,setSaved]=useState<BoardItem>()
 const [failure,setFailure]=useState<{path:string,message:string}>()
 const path=current&&pin&&!demo?framePath(pid,{id:current.id,revision:pin},''):''
 useEffect(()=>{
  if(!path){setSaved(undefined);setFailure(undefined);return}
  let ignored=false
  setFailure(undefined)
  api<BoardItem>(path).then(item=>{if(!ignored)setSaved(item)}).catch(e=>{if(!ignored)setFailure({path,message:e.message})})
  return()=>{ignored=true}
 },[path])
 if(!current||!pin||pin===current.revision)return {item:current}
 if(demo){const item=demoRevision(current,pin);return item?{item}:{error:'This example has no such revision.'}}
 if(path&&failure?.path===path)return {error:failure.message}
 if(saved?.id===current.id&&saved.revision===pin)return {item:saved}
 return {loading:true}
}

export function RevisionPicker({latest,pin,pick}:{latest:number,pin:number|null,pick:(revision:number|null)=>void}){
 const versions=Array.from({length:Math.min(50,latest)},(_,i)=>latest-i)
 return <label className="revision-picker"><span className="plate">Revision</span>
  <select value={pin??''} onChange={e=>pick(Number(e.target.value)||null)}>
   <option value="">Latest · {latest}</option>
   {pin&&!versions.includes(pin)&&<option value={pin}>Rev {pin} (unavailable)</option>}
   {versions.map(v=><option key={v} value={v}>Rev {v} (pinned)</option>)}
  </select>
 </label>
}

export function DownloadScreen({pid,item,doc}:{pid:string,item:BoardItem,doc?:string}){
 const name=item.type==='html'?'HTML':'text'
 const url=doc?'data:text/html;charset=utf-8,'+encodeURIComponent(doc):framePath(pid,item,'download')
 return <a className="button" href={url} download={doc?item.id+'-r'+item.revision+'.html':true} aria-label={'Download '+name+' for '+item.name+', revision '+item.revision}><Download aria-hidden="true" size={16}/> Download {name}</a>
}

function Viewport({item,doc,pid}:{item:BoardItem,doc?:string,pid:string}){
 const stage=useRef<HTMLDivElement>(null)
 const [actual,setActual]=useState(false)
 const [size,setSize]=useState({width:0,height:0})
 useLayoutEffect(()=>{
  const el=stage.current;if(!el)return
  const measure=()=>setSize({width:el.clientWidth,height:el.clientHeight})
  const observer=new ResizeObserver(measure)
  observer.observe(el);measure();return()=>observer.disconnect()
 },[])
 const scale=frameScale(item,size,actual)
 return <>
  <div className="row viewport-tools">
   <span className="plate">{item.width} × {item.height} px / Rev {item.revision}</span>
   <div className="row" role="group" aria-label="Display size">
    <button aria-pressed={!actual} onClick={()=>setActual(false)}>Fit{!actual&&scale<1?' '+Math.round(scale*100)+'%':''}</button>
    <button aria-pressed={actual} onClick={()=>setActual(true)}>100%</button>
   </div>
  </div>
  <div className="viewport" ref={stage} tabIndex={0} role="region" aria-label="Mockup viewport">
   <div style={{width:Math.floor(item.width*scale),height:Math.floor(item.height*scale)}}>
    <iframe className="focus-frame" sandbox="" title={item.name} referrerPolicy="no-referrer" src={doc?undefined:framePath(pid,item)} srcDoc={doc} style={{width:item.width,height:item.height,transform:'scale('+scale+')'}}/>
   </div>
  </div>
 </>
}

export function FocusScreen({pid,item,doc,siblings,close,pick,link}:{pid:string,item:BoardItem,doc?:string,siblings:BoardItem[],close:()=>void,pick:(id:string)=>void,link:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null)
 useLayoutEffect(()=>{const el=dialog.current!;el.showModal();return()=>el.close()},[])
 const index=siblings.findIndex(c=>c.id===item.id)
 return <dialog className="focus" ref={dialog} onCancel={close} aria-labelledby="focus-name">
  <header className="row">
   <div className="row focus-heading"><h1 id="focus-name">{item.name}</h1>
    <button className="bare" title="Copy revision link" aria-label="Copy revision link" onClick={link}><Link2 aria-hidden="true"/></button></div>
   <div className="row">
    <button aria-label="Previous screen" title="Previous screen" disabled={index<=0} onClick={()=>pick(siblings[index-1].id)}><ChevronLeft/></button>
    <button aria-label="Next screen" title="Next screen" disabled={index<0||index===siblings.length-1} onClick={()=>pick(siblings[index+1].id)}><ChevronRight/></button>
    <DownloadScreen pid={pid} item={item} doc={doc}/>
    <button onClick={close}>Close</button>
   </div>
  </header>
  <div className="handoff-summary"><p>{item.description}</p>{item.note&&<p className="muted"><strong>Revision note: </strong>{item.note}</p>}</div>
  {item.type==='html'?<Viewport item={item} doc={doc} pid={pid}/>:<pre>{item.source}</pre>}
 </dialog>
}
