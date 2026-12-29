const skills=[
 ['AI & search','LangGraph · CrewAI · Qdrant · BM25 · Agent evaluation','Rank campus documents for “hostel fees”','Search again',8],
 ['Vision','PyTorch · NumPy · OpenCV · YOLO · SAHI · VLMs · SDXL · ComfyUI','Find the edges of a pixel image with a Sobel filter','Change image',3],
 ['Systems & data','Python · C++ · Rust · WebAssembly · Pandas · NetworkX','Sort a shuffled array by comparing adjacent values','Shuffle',6],
 ['Backend','FastAPI · PostgreSQL · MongoDB · SSE · Modal · MCP','Stream a response to the browser one event at a time','Replay stream',0]
]
let skill=0,variant=0
function awards(){
 return `<div class="show awards"><div class="prompt"><span>shiva@iit</span> ~ % cat achievements.txt<i></i></div><h2>Achievements<span>.</span></h2>
 <div class="awardsRow">${[['AIR 3,649','JEE Advanced','Common Rank List'],['99.49','JEE Main','Percentile'],['Bronze','IITISoC','IIT Indore']].map(([score,name,detail])=>`<article><canvas width="480" height="380" aria-hidden="true"></canvas><div><small>${name}</small><h3>${score}</h3><p>${detail}</p></div></article>`).join('')}</div>
 <button class="demoLink" id="swarm">10,000 robots at 60 FPS · See the simulator →</button></div>`
}
function lab(){
 return `<div class="show lab"><div class="prompt"><span>shiva@iit</span> ~ % run skills.demo<i></i></div>
 <div class="modes">${skills.map(([name],i)=>`<button data-skill="${i}">${name}</button>`).join('')}</div>
 <h3 id="task"></h3><canvas width="1440" height="480"></canvas><div id="tools"></div>
 <div class="labActions"><button id="simulate"></button><button class="demoLink" id="related"></button></div></div>`
}
const paths={
 phone:'M5 3h4l2 5-3 2q2 4 6 6l2-3 5 2v4q0 3-4 2Q5 19 3 7Q2 3 5 3Z',
 mail:'M2 5h20v14H2ZM2 5l10 8L22 5',
 chat:'M3 4h18v13H9l-6 4Z'
}
function icon(name){return '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24"><path d="'+paths[name]+'" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>'}
function contact(){
 return `<div class="show connect"><div class="intro"><div class="prompt"><span>shiva@iit</span> ~ % open contact<i></i></div>
 <h2>Get in touch<span>.</span></h2><p>Shiva Dubey<br>Electrical Engineering · IIT Indore ’29<br>Indore, Madhya Pradesh, India</p>
 <div class="links"><a href="resume.pdf" download="Shiva-Dubey.pdf">Résumé ↓</a><a href="https://github.com/Shiva498689" target="_blank">GitHub ↗</a><a href="https://www.linkedin.com/in/shiva-dubey-b90b36370/" target="_blank">LinkedIn ↗</a></div></div>
 <div class="phone"><div class="status">9:41 <b></b>▴ ▰</div><div class="avatar">SD</div><strong>Shiva Dubey</strong>
 <div class="chat" aria-hidden="true"><div>Hi Shiva! Love the simulator.</div><div>Free for a quick call?</div></div>
 <a href="mailto:ee250002069@iiti.ac.in">${icon('mail')}<div><small>Email</small>ee250002069@iiti.ac.in</div></a>
 <a href="tel:+916263825519">${icon('phone')}<div><small>Mobile</small>+91 62638 25519</div></a>
 <div class="homeBar"></div></div></div>`
}
const peach='#ffab8e',cream='#fff0dc',aqua='#8deacc',violet='#c5abff',yellow='#ffcd76',bg='#191623',gray='#473d59'
function brush(el){
 const c=el.getContext('2d')
 c.setTransform(2,0,0,2,0,0)
 function box(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function dot(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
 function label(s,x,y,col=cream,size=18){c.fillStyle=col;c.font='bold '+size+'px Consolas,monospace';c.textAlign='center';c.fillText(s,x,y)}
 function arc(x,y,r,start,end,col,w){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(x,y,r,start,end);c.stroke()}
 return {c,box,dot,label,arc}
}
const {sin:s,cos:co,PI:pi}=Math
function awardArt(el,i,t){
 const {c,box,dot,label,arc}=brush(el)
 c.clearRect(0,0,240,190)
 const progress=Math.min(1,t/1.55)
 for(let k=0;k<22;k++){
 const x=(k*71+27)%213+13,y=(k*43+22)%145+12,w=1.7+1.5*s(t*2+k)
 box(x-w,y,w*2,1,cream);box(x,y-w,1,w*2,yellow)
 }
 if(i===0){
 dot(151,71,42,peach)
 for(let j=0;j<3;j++)for(let x=0;x<48;x++){
 const y=5*Math.floor((j===2?58+Math.abs(x-24)*4.35:75+Math.abs(x-(j?39:9))*3.6)/5)
 if(y<162){
 box(x*5,y,5,163-y,[gray,'#554776',x<24?'#ab8be0':'#6d5199'][j])
 if(j===2&&y<86+8*s(x))box(x*5,y,5,10,cream)
 }
 }
 const x=8+Math.floor(111*progress),y=56+(119-x)*.87
 box(x,y-36,3,39,cream)
 for(let j=0;j<35;j++)box(x+3+j,y-36+Math.round(3*s(t*4-j*.17)),1,18-j*.22,aqua)
 }else if(i===1){
 const a=pi*.76,b=a+pi*1.48
 arc(120,103,68,a,b,gray,12)
 arc(120,103,68,a,a+(b-a)*progress*.9949,aqua,12)
 for(let j=0;j<50;j++){
 const k=a+(b-a)*j/49;dot(120+83*co(k),103+83*s(k),j%5?1:2,j/50<progress?yellow:gray)
 }
 const k=a+(b-a)*progress*.9949
 dot(120+68*co(k),103+68*s(k),7,cream)
 dot(120,103,53,bg);label('99.49',120,111,cream,28);label('PCTL',120,132,aqua,12)
 }else{
 c.save();c.translate(0,4*s(t*2))
 for(let j=0;j<75;j++){
 box(57+j*.72,15+j,25,1.4,violet);box(158-j*.72,15+j,25,1.4,'#8163b6')
 box(63+j*.72,15+j,3,1.4,cream);box(176-j*.72,15+j,3,1.4,cream)
 }
 dot(120,114,52,'#8a483b');dot(120,110,51,'#ffb475');dot(120,110,44,'#a35940');dot(120,110,40,'#dd885b')
 label('III',120,123,'#773a30',38);label('III',120,120,'#ffe0a4',38)
 c.beginPath();c.arc(120,110,50,0,2*pi);c.clip();c.rotate(-.35)
 box((t*105)%280-45,0,15,235,'#ffffff60');c.restore()
 }
}
function animateScene(draw){
 cancelAnimationFrame(animation)
 const start=performance.now()
 let prev=-100
 function loop(now){
 if(!paused)animation=requestAnimationFrame(loop)
 if(now-prev<35)return
 prev=now;draw(paused?3.6:(now-start)/1000)
 }
 loop(start)
}
function openProject(i){project=i;render(2)}
function setupShow(){
 cancelAnimationFrame(animation)
 if(page===1){
 const panels=[...document.querySelectorAll('article canvas')]
 animateScene(t=>panels.forEach((el,i)=>awardArt(el,i,t)))
 $('#swarm').onclick=()=>openProject(1)
 }
 if(page===3){
 document.querySelectorAll('[data-skill]').forEach(b=>b.onclick=()=>{skill=+b.dataset.skill;variant=0;runSkill()})
 $('#simulate').onclick=()=>{variant++;runSkill()}
 $('#related').onclick=()=>openProject(skills[skill][4])
 runSkill()
 }
}




