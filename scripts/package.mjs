import {build} from 'esbuild'
import {readFile,readdir,mkdir,cp} from 'node:fs/promises'
import {join,extname} from 'node:path'
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.woff2':'font/woff2','.woff':'font/woff'}
const assets={}
for(const rel of ['index.html',...(await readdir('dist/assets')).map(x=>'assets/'+x)]){
 const type=types[extname(rel)]
 if(type)assets['/'+rel]={type,value:(await readFile(join('dist',rel))).toString('base64')}
}
await build({entryPoints:['server/index.ts'],outfile:'dist/server/index.js',format:'esm',target:'es2022',platform:'browser',minify:true,bundle:true,plugins:[{name:'flatbed-assets',setup(b){b.onResolve({filter:/^virtual:flatbed-assets$/},()=>({path:'bundle',namespace:'flatbed'}));b.onLoad({filter:/.*/,namespace:'flatbed'},()=>({contents:'export const assets='+JSON.stringify(assets)}))}}]})
await cp('drizzle','dist/drizzle',{recursive:true})
try{await mkdir('dist/.openai',{recursive:true});await cp('.openai/hosting.json','dist/.openai/hosting.json')}catch(err){if(err.code!=='ENOENT')throw err}
