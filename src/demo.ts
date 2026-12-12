import type {Board} from './api'
const page={id:'pg_demo',name:'Checkout flow',layout:'row'}
const mobilePage={id:'pg_mobile',name:'Mobile layouts',layout:'row'}
const briefPage={id:'pg_reference',name:'Design brief',layout:'row'}
const project={id:'prj_demo',name:'Checkout study',owner_name:'Flatbed',updated_at:0,revision:2,role:'viewer' as const,page_count:3}
const artboards=[
 {id:'ab_desktop',name:'Checkout / desktop',color:'magenta',description:'Cart, delivery, and review screens for desktop.',minHeight:810},
 {id:'ab_mobile',name:'Checkout / mobile',color:'blue',description:'The same flow adapted for mobile.',minHeight:810},
]
const steps=[{name:'Cart',headline:'Your cart',subtitle:'A few good things for your desk.',cta:'Continue to delivery'},{name:'Delivery',headline:'Delivery details',subtitle:'Where should we send your order?',cta:'Continue to review'},{name:'Review',headline:'Review order',subtitle:'Everything look right?',cta:'Place order'}]
const screens=artboards.flatMap((a,n)=>steps.map((step,i)=>({
 ...step,id:'cmp_'+(n===0?'desktop':'mobile')+'_'+(i+1),artboard_id:a.id,mobile:n!==0,step:i
})))
const panel=(idx:number)=>{
 if(idx===0)return '<div class="item"><div class="swatch mint"><b>01</b></div><div><strong>Drafting notebook</strong><small>Olive / A5</small></div><strong>$28</strong></div><div class="item"><div class="swatch sand"><b>02</b></div><div><strong>Mechanical pencil</strong><small>Natural / 0.5 mm</small></div><strong>$14</strong></div>'
 if(idx===1)return '<div class="field"><span>Full name</span><div>Morgan Ellis</div></div><div class="field"><span>Street address</span><div>123 Example Avenue</div></div><div class="field"><span>Delivery option</span><div>Standard / Free</div></div>'
 return '<div class="review"><div><small>DELIVERY</small><strong>Standard shipping</strong><p>123 Example Avenue</p></div><div><small>PAYMENT</small><strong>Payment method</strong><p>Preview only</p></div></div>'
}
export const demoHTML:Record<string,string>=Object.fromEntries(screens.map(x=>[x.id,`<!doctype html><html lang="en"><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><style>
*{box-sizing:border-box}body{margin:0;background:#f5f3eb;color:#252c26;font:16px/1.45 system-ui,sans-serif}main{min-height:100vh;padding:${x.mobile?'24px':'32px'};display:flex;flex-direction:column}h1,p{margin:0}h1{font-family:Georgia,serif;font-size:${x.mobile?'38px':'44px'};line-height:1;letter-spacing:-.05em}.mast{display:flex;gap:8px;align-items:center;justify-content:space-between;padding-bottom:22px;border-bottom:1px solid #c5c9b9}.mast strong{letter-spacing:.14em}.mast small{color:#526257}.intro{padding:28px 0 18px}.intro p{font-size:14px;margin-top:10px;color:#4e5d51}.trail{display:flex;gap:7px;margin-top:16px;font:11px system-ui}.trail span{border:1px solid #b5bdac;border-radius:20px;padding:5px 8px;white-space:nowrap}.trail .now{color:#fff;background:#264637;border-color:#264637}.item{display:grid;grid-template-columns:42px minmax(0,1fr) auto;align-items:center;gap:10px;padding:10px 0;border-top:1px solid #c5c9b9;font-size:13px}.item small,.review small{display:block;color:#526257}.swatch{height:42px;display:grid;place-items:center;font:12px monospace;border-radius:4px}.mint{background:#cddaca;color:#254535}.sand{background:#ded4b6;color:#54492d}.field{margin:0 0 12px}.field span{display:block;font-size:12px;margin-bottom:4px}.field div{background:#fbfaf6;border:1px solid #aab3a5;border-radius:4px;padding:8px;font-size:13px}.review>div{padding:10px 0;border-top:1px solid #c5c9b9}.review p{font-size:13px;color:#526257}.totals{margin-top:auto;display:flex;justify-content:space-between;font-size:14px;padding:12px 0 10px;border-top:1px solid #c5c9b9}.action{background:#264637;color:#fff;padding:12px;text-align:center;border-radius:4px;font-weight:600;font-size:13px}
</style><main>
 <div class="mast"><strong>FIELD & FORM</strong><small>CHECKOUT</small></div>
 <div class="intro"><h1>${x.headline}</h1><p>${x.subtitle}</p><div class="trail">${steps.map((s,i)=>'<span class="'+(i===x.step?'now':'')+'">'+(i+1)+' '+s.name+'</span>').join('')}</div></div>
 ${panel(x.step)}
 <div class="totals"><span>Order total</span><strong>$42.00</strong></div><div class="action">${x.cta}</div>
 </main></html>`]))
export function demoBoard(target?:string):Board{
 const pages=[page,mobilePage,briefPage],current=pages.find(x=>x.id===target)??page
 const currentBoards=current===briefPage?[]:current===mobilePage?[artboards[1]]:artboards
 return {project,pages,page:current,artboards:currentBoards,components:screens.filter(x=>currentBoards.some(a=>a.id===x.artboard_id)).map(x=>({id:x.id,artboard_id:x.artboard_id,name:x.name,type:'html',description:x.subtitle,width:x.mobile?302:356,height:x.mobile?622:570,revision:1}))}
}
