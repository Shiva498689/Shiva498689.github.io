const $=s=>document.querySelector(s)
const names=['Profile','Awards','Projects','Skills','Contact']
const ids=['top','highlights','work','about','contact']
const art=['mac','trophy','console','chip','mail']
const cmds=['whoami','cat achievements.txt','ls ./projects','cat skills.yml','open contact']
let page=0,project=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches
const num=n=>String(n).padStart(2,'0')
const jump=(i,title)=>'<button data-page="'+i+'">'+title+'</button>'
$('nav').innerHTML=names.map((name,i)=>jump(i,name)).join('')
$('#dots').innerHTML=names.map((name,i)=>'<button aria-label="'+name+'" data-page="'+i+'"></button>').join('')
const pitches=[
'Turn SEC filings into a 32-question investment review with Monte Carlo valuations and risk scores.',
'Move 10,000 robots at 60 FPS on a CPU and replay every decision from a single seed.',
'Seven specialist agents check JoSAA counselling advice against the evidence behind it.',
'Scan a circuit board tile by tile to find tiny defects that disappear at full-board scale.',
'Inter IIT Tech Meet 15.0 · Team 2152 matched single thermal drone frames to satellite maps with 6.2 m median error on returned matches.',
'Turn a written scene into a video through a cloud pipeline for prompts, images and motion.',
'Wire C++ neural networks by layer name so a single wrong index can’t silently reroute a skip connection.',
'Track joint positions across frames and turn a change in posture into spoken coaching.',
'Find the right passage in campus documents and carry its context into the next question.',
'Compare two regression models that classify three iris species from four flower measurements.',
'Build attention in PyTorch and trace gradients backward through a NumPy engine written from scratch.',
'My static CUDA Graph engine reached 28.72 tokens/s on an NVIDIA L4, close to vLLM’s 30.15 in separate single-request runs.'
]
function work(){
 return `<div id="reel"><div class="reelTop"><select aria-label="Jump to project">${projects.map(([name],i)=>'<option>'+num(i+1)+' · '+name+'</option>').join('')}</select><div id="sources"></div></div>
 <div id="scene"><h2></h2><p></p><canvas width="1440" height="560"></canvas></div>
 <div id="timeline"><button id="back" aria-label="Previous project">‹</button><input aria-label="Scrub through projects" type="range" min="0" max="${projects.length-1}" step="1"><button id="forward" aria-label="Next project">›</button></div>
 <div class="legend"><span id="position"></span><small>Swipe · Drag or scroll the bar</small><small>Simulated demo</small></div></div>`
}
function showProject(idx){
 const old=project
 project=Math.max(0,Math.min(projects.length-1,idx))
 history.replaceState(null,'','#work/'+(project+1))
 const [title,,,,,url]=projects[project]
 $('select').selectedIndex=project
 $('#scene h2').textContent=title
 $('#scene p').textContent=pitches[project]
 $('#scene canvas').setAttribute('aria-label',pitches[project])
 $('.legend small:last-child').textContent=[4,11].includes(project)?'Recorded metrics':'Simulated demo'
 $('#position').textContent=num(project+1)+' / '+projects.length
 $('#sources').innerHTML=(project===1?'<a href="https://drdebmath.github.io/LCMmodel/" target="_blank">Run ↗</a>':'')+(url?'<a href="'+url+'" target="_blank">Code ↗</a>':'')
 $('input').value=project
 $('input').style.setProperty('--pct',project*100/(projects.length-1)+'%')
 $('input').setAttribute('aria-valuetext',title)
 $('#back').disabled=!project;$('#forward').disabled=project===projects.length-1
 if(!paused&&old!==project){
 $('#scene').getAnimations().forEach(a=>a.cancel())
 $('#scene').animate([{transform:'translateX('+Math.sign(project-old)*22+'px)',opacity:.5},{transform:'none',opacity:1}],{duration:160,easing:'ease-out'})
 }
 studio()
}
const screens=[
()=>`<h1>Shiva Dubey<span>.</span></h1><h3>AI & systems engineering</h3><p>I study Electrical Engineering at IIT Indore, class of 2029. I build AI agents that verify their answers, computer vision tools and robot simulations that run in your browser.</p><div class="stack">JEE Advanced AIR 3,649　·　IITISoC Bronze</div><div class="links">${jump(2,'View '+projects.length+' projects →')}${jump(4,'Contact me')}</div>`,
awards,
work,
lab,
contact]
function render(n,update=true){
 if(n<0||n>=names.length)return
 const dir=n<page?-1:1
 page=n
 if(update)history.replaceState(null,'','#'+ids[n])
 $('main').dataset.view=n
 $('main').classList.toggle('still',paused)
 $('#pause').title=paused?'Play animations':'Pause animations'
 $('#pause').setAttribute('aria-label',$('#pause').title)
 document.querySelectorAll('[data-page]').forEach(el=>el.setAttribute('aria-current',+el.dataset.page===n?'page':'false'))
 $('#prev').disabled=!n;$('#next').disabled=n===4
 $('#count').textContent=num(n+1)+' / 05'
 const section=$('section')
 if(n===2){
 section.innerHTML=work()
 $('select').onchange=e=>showProject(e.target.selectedIndex)
 $('input').oninput=e=>showProject(+e.target.value)
 $('#back').onclick=()=>showProject(project-1)
 $('#forward').onclick=()=>showProject(project+1)
 section.scrollTop=0
 showProject(project)
 return
 }
 if(n!==0){
 section.innerHTML=screens[n]()
 section.scrollTop=0
 setupShow()
 if(!paused)$('.show').animate([{opacity:0},{opacity:1}],{duration:220})
 return
 }
 section.innerHTML=`<div class="screen"><div class="text"><div class="prompt"><span>shiva@iit</span> ~ % <b>${cmds[n]}</b><i></i></div>${screens[n]()}</div><figure><img src="${art[n]}.${paused?'png':'gif'}" alt=""><figcaption>${['~/shiva','~/awards','~/projects/'+num(project+1),'~/skills','~/contact'][n]}</figcaption></figure></div>`
 if(n===0||n===2){
  $('figure').innerHTML='<canvas width="720" height="560" aria-label="'+(n?'Animated project illustration':'Live two-spiral classifier training')+'"></canvas>'+(n===0?'<button id="train">↻ Retrain in browser</button>':'')
  if(n===0)$('#train').onclick=()=>{model=null;paused=false;render(0)}
 }
 studio()
 section.scrollTop=0
 if(!paused)$('.screen').animate([{opacity:.15,transform:'translateX('+dir*10+'px)'},{opacity:1,transform:'none'}],{duration:280,easing:'ease-out'})

}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-page]')
 if(!el)return
 if(el.closest('section')&&+el.dataset.page===2)project=page===1?1:page===3?10:0
 render(+el.dataset.page)
})
$('#prev').onclick=()=>render(page-1)
$('#next').onclick=()=>render(page+1)
$('#home').onclick=()=>{project=0;render(0)}
$('#pause').onclick=()=>{paused=!paused;render(page)}
$('#zoom').onclick=()=>$('main').classList.toggle('full')
function route(){const [id,num]=location.hash.slice(1).split('/');if(id==='work')project=Math.max(0,Math.min(projects.length-1,parseInt(num,10)-1||0));render(Math.max(0,ids.indexOf(id)),false)}
addEventListener('hashchange',route);route()
addEventListener('keydown',e=>{
 if(['SELECT','INPUT'].includes(e.target.tagName)||e.altKey||e.ctrlKey||e.metaKey)return
 const dir={ArrowRight:1,ArrowDown:1,PageDown:1,ArrowLeft:-1,ArrowUp:-1,PageUp:-1}[e.key]
 if(dir){e.preventDefault();if(['ArrowUp','ArrowDown'].includes(e.key))advance(dir);else render(page+dir)}
})
const pane=$('section')
function advance(d){
 if(page===2&&project+d>=0&&project+d<projects.length){showProject(project+d);return}
 if(page+d===2)project=d>0?0:projects.length-1
 render(page+d)
}
function canScroll(d){return d>0?pane.scrollTop+pane.clientHeight<pane.scrollHeight-2:pane.scrollTop>1}
let last=-1000,total=0,origin=0,initial=0,onBar=false
addEventListener('wheel',e=>{
 if(e.ctrlKey||e.target.tagName==='SELECT')return
 const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY
 if(!d)return
 if(page!==2&&canScroll(d)&&pane.contains(e.target))return
 e.preventDefault()
 const now=performance.now()
 if(now-last>190){total=0;origin=project;initial=page;onBar=!!e.target.closest("#timeline")}
 last=now
 total+=e.deltaMode?d*28:d
 if(initial!==page||Math.abs(total)<14)return
 const dir=Math.sign(total)
 if(page!==2||(!onBar&&(origin+dir<0||origin+dir>=projects.length))){
 advance(dir);return
 }
 const target=Math.max(0,Math.min(projects.length-1,origin+dir*(1+Math.floor((Math.abs(total)-14)/(onBar?19:110)))))
 if(target!==project)showProject(target)
},{passive:false})
let touch
addEventListener('touchstart',e=>{
 touch=null
 if(e.target.closest('select,input,button,a')||e.touches.length!==1)return
 const p=e.touches[0];touch=[p.clientX,p.clientY,canScroll(1),canScroll(-1)]
},{passive:true})
addEventListener('touchend',e=>{
 if(!touch)return
 const p=e.changedTouches[0],x=touch[0]-p.clientX,y=touch[1]-p.clientY
 const hor=Math.abs(x)>Math.abs(y)
 if(page===2&&Math.max(Math.abs(x),Math.abs(y))>20)advance(Math.sign(hor?x:y))
 else if(hor&&Math.abs(x)>35)render(page+Math.sign(x))
 else if(!hor&&Math.abs(y)>35&&!touch[y>0?2:3])advance(Math.sign(y))
 touch=null
},{passive:true})







