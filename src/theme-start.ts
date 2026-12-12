try {
 const choice=localStorage.getItem('flatbed.theme')
 document.documentElement.dataset.theme=choice==='paper'||choice==='ink'?choice:(matchMedia('(prefers-color-scheme:dark)').matches?'ink':'paper')
}catch{document.documentElement.dataset.theme='paper'}
