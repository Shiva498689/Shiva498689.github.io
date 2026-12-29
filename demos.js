function runSkill(){
 const [,tools,task,action,id]=skills[skill]
 document.querySelectorAll('[data-skill]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.skill===skill))
 const query=['hostel fees','exam dates','hostel rules'][variant%3]
 $('#task').textContent=task.replace('hostel fees',query)
 $('#simulate').textContent='↻ '+(skill?action:'Next query')
 $('#related').textContent=projects[id][0]+' ↗'
 $('#tools').textContent=tools
 const {c,box,dot,label}=brush($('.lab canvas'))
 const docs=['hostel fees payment','exam dates timetable','hostel rules handbook','fees and dates']
 const ranks=docs.map((doc,i)=>{
 const score=query.split(' ').reduce((a,q)=>{
 const df=docs.filter(d=>d.includes(q)).length
 return a+(doc.includes(q)?Math.log(1+(docs.length-df+.5)/(df+.5)):0)
 },0)
 return {score,doc,i}
 })
 const best=ranks.slice().sort((a,b)=>b.score-a.score)
 const arr=Array.from({length:26},(_,i)=>i+1)
 for(let j=25;j>0;j--){let k=Math.floor(Math.random()*(j+1));[arr[j],arr[k]]=[arr[k],arr[j]]}
 const steps=[]
 for(let j=25;j>0;j--)for(let i=0;i<j;i++){
 steps.push({values:arr.slice(),i,j})
 if(arr[i]>arr[i+1])[arr[i],arr[i+1]]=[arr[i+1],arr[i]]
 }
 steps.push({values:arr,i:-2,j:-1})
 const shape=(x,y)=>variant%3===0?Math.hypot(x-11,y-9)<7:variant%3===1?Math.abs(x-11)+Math.abs(y-9)<8:(x>3&&x<19&&y>3&&y<15)
 const sample=(x,y)=>shape(x,y)?1:0
 const tokens='The report is ready. Cash flow, debt and valuation are included.'.split(' ')
 animateScene(t=>{
 c.clearRect(0,0,720,240)
 const f=t%6/6
 if(skill===0){
 label('BM25',114,89,violet,24);label(query,114,130,cream,24)
 ranks.forEach(({score,doc,i})=>{
 const pos=best.findIndex(d=>d.i===i),k=Math.min(1,f*3)
 const y=42+50*(i+(pos-i)*k)
 box(232,y-26,467,42,pos?'#292337':'#184037')
 box(232,y+13,455*score/best[0].score*k,3,pos?violet:aqua)
 label(doc,408,y+3,pos?cream:aqua,20)
 label((k*score).toFixed(2),636,y+3,yellow,20)
 })
 }else if(skill===1){
 const row=Math.min(18,Math.floor(f*24))
 for(let y=0;y<18;y++)for(let x=0;x<23;x++){
 const gx=sample(x+1,y-1)+2*sample(x+1,y)+sample(x+1,y+1)-sample(x-1,y-1)-2*sample(x-1,y)-sample(x-1,y+1)
 const gy=sample(x-1,y+1)+2*sample(x,y+1)+sample(x+1,y+1)-sample(x-1,y-1)-2*sample(x,y-1)-sample(x+1,y-1)
 box(49+x*11,9+y*11,10,10,shape(x,y)?violet:gray)
 box(418+x*11,9+y*11,10,10,y<row&&Math.hypot(gx,gy)>2?aqua:gray)
 }
 box(45,9+11*row,261,3,yellow);label('→',360,125,yellow,39)
 label('Input',177,234);label('Edges',548,234,aqua)
 }else if(skill===2){
 const index=Math.min(steps.length-1,Math.floor(f*410)),{values,i,j}=steps[index]
 values.forEach((v,k)=>box(36+k*25,197-v*7,19,v*7,k>j?aqua:k===i||k===i+1?yellow:violet))
 label(index===steps.length-1?'Sorted ✓':'Compare '+values[i]+' and '+values[i+1],360,229,index===steps.length-1?aqua:yellow,22)
 }else{
 const progress=Math.min(tokens.length,f*16)
 label('FastAPI',94,51,violet,25);label('SSE',333,51,yellow,25);label('Browser',602,51,aqua,25)
 box(95,92,496,2,gray)
 for(let j=0;j<tokens.length;j++){
 const k=progress-j
 if(k>=0&&k<1){const x=94+k*496;box(x-63,71,126,43,yellow);label(tokens[j],x,100,bg,20)}
 }
 for(let x of [94,596])dot(x,93,8,aqua)
 const shown=tokens.slice(0,Math.floor(progress))
 label(shown.slice(0,7).join(' '),360,171,cream,23)
 label(shown.slice(7).join(' '),360,207,cream,23)
 }
 })
}

