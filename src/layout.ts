export type BoardItem={id:string,name:string,type:string,description:string,width:number,height:number,artboard_id:string,revision:number,note?:string|null,source?:string|null}
export type Artboard={id:string,name:string,color:string,description:string,minHeight?:number}
export function layout(boards:Artboard[],items:BoardItem[],mode='column',stagger=false){
 let top=0,left=0
 const children=new Map<string,BoardItem[]>()
 for(const item of items){const arr=children.get(item.artboard_id)??[];arr.push(item);children.set(item.artboard_id,arr)}
 return boards.map((board,index)=>{
  let innerX=32,h=96
  const components=(children.get(board.id)??[]).map(item=>{const i={...item,x:innerX,y:116};innerX+=item.width+32;h=Math.max(h,item.height+164);return i})
  const out={...board,x:mode==='row'?left:0,y:mode==='row'?(stagger&&index%2?112:0):top,width:Math.max(innerX,320),height:Math.max(h,board.minHeight??0),components}
  if(mode==='row')left+=out.width+(stagger?220:96);else top+=out.height+80
  return out
 })
}
export type View={x:number,y:number,z:number}
export const zoomLimit=(z:number)=>Math.max(.05,Math.min(4,z))
export function zoomAt(v:View,z:number,px:number,py:number):View{
 const n=zoomLimit(z),ratio=n/v.z;return {z:n,x:px-(px-v.x)*ratio,y:py-(py-v.y)*ratio}
}
export function parseView(raw:string|null):View|null{
 if(!raw)return null;const parts=raw.split(',');if(parts.some(x=>!x.trim()))return null;const p=parts.map(Number)
 if(p.length!==3||!p.every(Number.isFinite)||p[2]<.05||p[2]>4||Math.abs(p[0])>1e7||Math.abs(p[1])>1e7)return null
 return{x:p[0],y:p[1],z:p[2]}
}
export function fitBounds(box:{x:number,y:number,width:number,height:number},viewport:{width:number,height:number},padding=32,max=1){
 const z=zoomLimit(Math.min(max,(viewport.width-2*padding)/Math.max(1,box.width),(viewport.height-2*padding)/Math.max(1,box.height)))
 return {x:(viewport.width-box.width*z)/2-box.x*z,y:padding-box.y*z,z}
}

// Change how a viewport is displayed, never its CSS pixel dimensions.
export function frameScale(item:{width:number,height:number},available:{width:number,height:number},actual=false){
 return actual||!available.width||!available.height?1:Math.min(1,available.width/item.width,available.height/item.height)
}
export function framePath(pid:string,item:Pick<BoardItem,'id'|'revision'>,action:'document'|'download'|''='document'){
 return '/api/components/'+encodeURIComponent(item.id)+(action?'/'+action:'')+'?project='+encodeURIComponent(pid)+'&rev='+item.revision
}
