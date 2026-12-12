import sanitizeHtml from 'sanitize-html'
import {parseDocument} from 'htmlparser2'
import postcss, {type ChildNode} from 'postcss'
import {FlatbedError} from './core'

const tags='body main section header footer nav article aside div span p h1 h2 h3 h4 h5 h6 ul ol li strong em small blockquote figure figcaption table caption thead tbody tfoot tr th td br hr code pre s mark b i time dl dt dd a label button input select option textarea'.split(' ')
const drop='script style title iframe object embed template svg math noscript video audio canvas'.split(' ')
const ignoredAncestors=new Set([...drop,'textarea','select','option'])
const controls=new Set(['button','input','select','textarea'])
const props=new Set(('color background background-color background-image background-position background-size background-repeat border border-top border-right border-bottom border-left border-width border-style border-color border-radius border-top-left-radius border-top-right-radius border-bottom-left-radius border-bottom-right-radius box-shadow box-sizing outline outline-color outline-offset outline-width outline-style margin margin-top margin-right margin-bottom margin-left margin-inline margin-block padding padding-top padding-right padding-bottom padding-left padding-inline padding-block width min-width max-width height min-height max-height aspect-ratio display visibility overflow overflow-x overflow-y position inset inset-inline inset-block top right bottom left z-index opacity isolation flex flex-direction flex-wrap flex-flow flex-grow flex-shrink flex-basis justify-content justify-items justify-self align-content align-items align-self place-items place-content place-self order gap row-gap column-gap grid grid-template grid-template-columns grid-template-rows grid-template-areas grid-auto-columns grid-auto-rows grid-auto-flow grid-area grid-row grid-row-start grid-row-end grid-column grid-column-start grid-column-end font font-family font-size font-weight font-style font-variant font-variant-numeric line-height letter-spacing word-spacing text-align text-transform text-decoration text-decoration-color text-decoration-thickness text-underline-offset text-indent white-space text-overflow overflow-wrap word-break vertical-align list-style-type list-style-position table-layout border-collapse border-spacing transform transform-origin filter content object-fit object-position accent-color appearance').split(' '))
const functions=new Set(('rgb rgba hsl hsla hwb lab lch oklab oklch color color-mix linear-gradient radial-gradient conic-gradient repeating-linear-gradient repeating-radial-gradient repeating-conic-gradient calc min max clamp var repeat minmax fit-content translate translatex translatey translatez translate3d scale scalex scaley scale3d rotate rotatex rotatey rotatez skew skewx skewy matrix matrix3d blur brightness contrast grayscale hue-rotate invert opacity saturate sepia drop-shadow').split(' '))
export const frameCSP="sandbox; default-src 'none'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'; frame-ancestors 'self'"
const unsafeCss=/[<>\\{};@\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]|\/\*|\*\//
const byteLength=(value:string)=>new TextEncoder().encode(value).length
const allowedStyles=(css:string,budget:{nodes:number,filtered:boolean},inline=false):string=>{
 if(css.length>98304){budget.filtered=true;return ''}
 const output=(nodes:ChildNode[],ctx:'sheet'|'rules'|'decls',depth=0):string=>{
  if(depth>4){budget.filtered=true;return ''}
  let result=''
  for(const node of nodes){
   if(--budget.nodes<0){budget.filtered=true;break}
   if(node.type==='comment')continue
   if(node.type==='decl'&&ctx==='decls'){
    const p=node.prop.toLowerCase(),v=node.value.trim()
    if((props.has(p)||/^--[a-z][a-z0-9-]{0,63}$/.test(p))&&v&&v.length<1024&&!unsafeCss.test(v)&&[...v.matchAll(/([a-z_-][a-z0-9_-]*)\(/gi)].every(m=>functions.has(m[1].toLowerCase()))){result+=p+':'+v+(node.important?'!important':'')+';';continue}
   }
   if(node.type==='rule'&&ctx!=='decls'&&node.selector.length<=512&&!unsafeCss.test(node.selector)){
    const inner=output(node.nodes,'decls',depth+1);if(inner)result+=node.selector+'{'+inner+'}';continue
   }
   if(node.type==='atrule'&&ctx!=='decls'&&node.name.toLowerCase()==='media'&&node.nodes&&node.params.length<=200&&/^[a-z0-9\s:.,/%()+-]+$/i.test(node.params)){
    const inner=output(node.nodes,'rules',depth+1);if(inner)result+='@media '+node.params+'{'+inner+'}';continue
   }
   budget.filtered=true
  }
  return result
 }
 try{return output(postcss.parse(css).nodes,inline?'decls':'sheet')}catch{budget.filtered=true;return ''}
}
export function storeContent(type:'note'|'html',raw:string){
 if(byteLength(raw)>(type==='note'?8000:512*1024))throw new FlatbedError(413,'too_large','Mockup source exceeds the allowed size.')
 if(type==='note'){if(!raw.trim())throw new FlatbedError(422,'content_rejected','Add plain text before publishing.');return {source:raw,warnings:[] as string[]}}
 const budget={nodes:2500,filtered:false}
 const tree=parseDocument(raw),styles:string[]=[]
 let cssBytes=0
 function getStyles(nodes:(typeof tree.children),depth=0){
  if(depth>48){budget.filtered=true;return}
  for(const n of nodes){
   if(n.type==='style'){
    if(n.attribs.type&&n.attribs.type.toLowerCase()!=='text/css'){budget.filtered=true;continue}
    const rawCss=n.children.map(child=>child.type==='text'?child.data:'').join('')
    const sheet=n.attribs.media?'@media '+n.attribs.media+'{'+rawCss+'}':rawCss
    cssBytes+=byteLength(sheet)
    if(cssBytes>98304){budget.filtered=true;continue}
    const css=allowedStyles(sheet,budget);if(css)styles.push(css)
   }else if(n.type==='tag'&&!ignoredAncestors.has(n.name)&&n.children.length)getStyles(n.children,depth+1)
  }
 }
 getStyles(tree.children)
 const markUp=sanitizeHtml(raw,{
  allowedTags:tags,
  allowedAttributes:{'*':['id','class','style','lang','dir','aria-label','role','title'],th:['scope','colspan','rowspan'],td:['colspan','rowspan'],input:['disabled','type','value','placeholder','checked'],button:['disabled','type'],textarea:['disabled','placeholder','cols','rows'],select:['disabled','multiple'],option:['selected','disabled']},
  transformTags:{'*':(tagName,attribs)=>{
   const a={...attribs}
   if(a.style){const style=allowedStyles(a.style,budget,true);if(style)a.style=style;else delete a.style}
   if(controls.has(tagName))a.disabled='disabled'
   if(tagName==='button')a.type='button'
   if(tagName==='input'&&!['text','email','number','radio','checkbox','password','tel','search'].includes(a.type??''))a.type='text'
   return {tagName,attribs:a}
  }},
  parseStyleAttributes:false,nonTextTags:drop,
  disallowedTagsMode:'discard',allowedSchemes:[],allowProtocolRelative:false,nestingLimit:48
 })
 if(!markUp.trim())throw new FlatbedError(422,'content_rejected','No supported static HTML remained after filtering.')
 const source=(styles.length?'<style>'+styles.join('\n')+'</style>':'')+markUp
 return {source,warnings:budget.filtered||source!==raw?['Flatbed keeps supported HTML and CSS. Scripts, navigation, forms and external resources are not rendered.']:[]}
}
export function frameDocument(safe:string){return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>'+safe+'</html>'}
