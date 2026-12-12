try {
 const old=localStorage.getItem('flatbed.theme')
 const choice=localStorage.getItem('flatbed.theme.v2')??(old==='paper'||old==='ink'?old:'ink')
 document.documentElement.dataset.theme=choice==='paper'||choice==='ink'?choice:(matchMedia('(prefers-color-scheme:dark)').matches?'ink':'paper')
}catch{document.documentElement.dataset.theme='ink'}
