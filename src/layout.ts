export type BoardItem={id:string,name:string,type:string,description:string,width:number,height:number,artboard_id:string,revision:number,source?:string|null}
export type Artboard={id:string,name:string,color:string,description:string}
export function layout(boards:Artboard[],items:BoardItem[]){
 let top=0
 return boards.map(board=>{
  let x=24,h=96
  const components=items.filter(i=>i.artboard_id===board.id).map(item=>{const i={...item,x,y:44};x+=item.width+32;h=Math.max(h,item.height+68);return i})
  const out={...board,x:0,y:top,width:Math.max(x,320),height:h,components};top+=h+80;return out
 })
}
export type View={x:number,y:number,z:number}
export const zoomLimit=(z:number)=>Math.max(.05,Math.min(4,z))
export function zoomAt(v:View,z:number,px:number,py:number):View{
 const n=zoomLimit(z),ratio=n/v.z;return {z:n,x:px-(px-v.x)*ratio,y:py-(py-v.y)*ratio}
}
export function parseView(raw:string|null):View|null{
 if(!raw)return null;const p=raw.split(',').map(Number)
 if(p.length!==3||!p.every(Number.isFinite)||p[2]<.05||p[2]>4||Math.abs(p[0])>1e7||Math.abs(p[1])>1e7)return null
 return{x:p[0],y:p[1],z:p[2]}
}
