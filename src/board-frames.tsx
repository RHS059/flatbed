import type {BoardItem} from './layout'
export function FrameItem({item,doc,src,selected,onSelect,onOpen,live}:{item:BoardItem,doc?:string,src?:string,selected:boolean,onSelect:()=>void,onOpen:()=>void,live:boolean}){
 return <div className="frame-visual">
  {item.type==='html'&&live&&(doc||src)?<iframe sandbox="" srcDoc={doc} src={doc?undefined:src} loading={doc?'eager':'lazy'} title={item.name} tabIndex={-1} aria-hidden="true"/>:<div className={'frame-placeholder'+(item.type==='note'?' frame-note':'')}>{item.type==='note'?item.source:item.description}</div>}
  <button className="frame-hit" type="button" aria-label={item.name+': '+item.description} aria-pressed={selected} onClick={onSelect} onDoubleClick={onOpen} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();onOpen()}}}/>
 </div>
}
