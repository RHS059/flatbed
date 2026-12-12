import sanitizeHtml from 'sanitize-html'
import {FlatbedError} from './core'
const color=/^(?:#[0-9a-f]{3,8}|[a-z]{1,24}|(?:rgb|rgba|hsl|hsla)\([0-9., %+-]{1,64}\))$/i
const spacing=/^(?:(?:-?\d{1,4}(?:\.\d{1,3})?(?:px|rem|em|%|vh|vw)?|auto)(?:\s+|$)){1,4}$/i
const number=/^(?:\d{1,4}(?:\.\d{1,3})?)$/
const text=/^[a-zA-Z0-9 ,'"-]{1,100}$/
const css:Record<string,RegExp[]>={}
for(const prop of ['color','background','background-color','border-color','outline-color'])css[prop]=[color]
for(const prop of ['padding','padding-top','padding-right','padding-bottom','padding-left','margin','margin-top','margin-right','margin-bottom','margin-left','width','height','max-width','min-width','min-height','gap','border-width','border-radius','font-size','letter-spacing'])css[prop]=[spacing]
for(const prop of ['font-family','text-align','text-decoration','text-transform','display','align-items','justify-content','flex-direction','flex-wrap','grid-template-columns','border-style'])css[prop]=[text]
for(const prop of ['font-weight','line-height','flex-grow','flex-shrink','opacity'])css[prop]=[number]
export function storeContent(type:'note'|'html',raw:string){
 if(new TextEncoder().encode(raw).length>(type==='note'?8000:512*1024))throw new FlatbedError(413,'too_large','Mockup source exceeds the allowed size.')
 if(type==='note'){if(!raw.trim())throw new FlatbedError(422,'content_rejected','Add plain text before publishing.');return {source:raw,warnings:[] as string[]}}
 const source=sanitizeHtml(raw,{
  allowedTags:['main','section','header','footer','nav','article','aside','div','span','p','h1','h2','h3','h4','h5','h6','ul','ol','li','strong','em','small','blockquote','figure','figcaption','table','caption','thead','tbody','tfoot','tr','th','td','br','hr','code','pre','s','mark','b','i','time','dl','dt','dd'],
  allowedAttributes:{'*':['style','lang','dir','aria-label','role'],'th':['scope','colspan','rowspan'],'td':['colspan','rowspan']},
  allowedStyles:{'*':css},
  nonTextTags:['script','style','textarea','option','iframe','object','template','svg','math','noscript'],
  disallowedTagsMode:'discard',allowedSchemes:[],allowProtocolRelative:false,nestingLimit:48
 })
 if(!source.trim())throw new FlatbedError(422,'content_rejected','No supported static HTML remained after filtering.')
 return {source,warnings:source===raw?[]:['Only static HTML and supported inline CSS are kept. Scripts, external content and style sheets are not rendered.']}
}
export const frameCSP="sandbox; default-src 'none'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'; frame-ancestors 'self'"
export function frameDocument(safe:string){return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body>'+safe+'</body></html>'}
