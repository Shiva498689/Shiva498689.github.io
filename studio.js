// A tiny logistic model on fixed sinusoidal features. Runs entirely in the tab.
function training(){
 const data=[],weights=new Float64Array(48)
 function features(x,y){
  return weights.map((_,i)=>Math.sin((i%8-3.5)*x*1.65+(Math.floor(i/8)-2.5)*y*1.65+i*i))
 }
 for(let i=0;i<100;i++){
  const r=.1+.82*Math.floor(i/2)/50,a=r*5.4+(i%2)*Math.PI
  const x=r*Math.cos(a),y=r*Math.sin(a)
  data.push({x,y,label:i%2,f:features(x,y)})
 }
 const grid=Array.from({length:1600},(_,i)=>features((i%40-19.5)/20,(Math.floor(i/40)-19.5)/20))
 function predict(f){
  let z=0
  for(let j=0;j<48;j++)z+=weights[j]*f[j]
  return 1/(1+Math.exp(-z))
 }
 const loss=[]
 function step(){
  const g=new Float64Array(48)
  let l=0
  for(const d of data){
   const p=predict(d.f)
   l-=Math.log(d.label?p:1-p)
   for(let j=0;j<48;j++)g[j]+=(p-d.label)*d.f[j]
  }
  loss.push(l/100)
  for(let j=0;j<48;j++)weights[j]-=.005*g[j]
 }
 return {data,grid,predict,step,loss}
}
let animation,model
function studio(){
 cancelAnimationFrame(animation)
 const canvas=document.querySelector('canvas')
 if(!canvas)return
 const c=canvas.getContext('2d'),mint='#8deacc',pink='#ff998d',gold='#ffce80',white='#fff0dc',purple='#c5abff',dim='#514660',dark='#191623'
 c.setTransform(2,0,0,2,0,0)
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 function line(points,color,w=2){
  c.strokeStyle=color;c.lineWidth=w;c.beginPath()
  points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()
 }
 function dot(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
 function text(str,x,y,color=white,size=13,align='center'){
  c.fillStyle=color;c.font='bold '+size+'px Consolas, monospace';c.textAlign=align;c.fillText(str,x,y)
 }
 const {sin,cos,PI}=Math,clamp=x=>Math.min(1,Math.max(0,x))
 function paper(x,y,color){
  rect(x,y,48,62,color);rect(x+4,y+4,40,54,dark)
  for(let j=0;j<5;j++)rect(x+10,y+12+j*9,j%2?21:28,3,color)
 }
 let previous=-100,start=performance.now()
 if(!page&&!model)model=training()
 function paint(now){
  if(!paused)animation=requestAnimationFrame(paint)
  if(now-previous<40)return
  previous=now
  const t=paused?2.7:(now-start)/1000,f=(t%5)/5
  c.clearRect(0,0,720,280)
  if(page===2){drawProject({c,t,rect,line,dot,text,paper,mint,pink,gold,white,purple,dim,dark});return}
  for(let i=10;i<360;i+=16)for(let j=30;j<250;j+=16)rect(i,j,1.2,1.2,dim)
  if(!page){
   const {data,grid,step,loss,predict}=model
   const n=paused?Math.max(1,loss.length):Math.min(160,Math.floor(t*12)+1)
   while(loss.length<n)step()
   text('TRAIN / TWO SPIRALS',10,16,mint,14,'left')
   for(let i=0;i<1600;i++){
    const p=predict(grid[i]);c.globalAlpha=.12+.66*Math.abs(.5-p)
    rect(9+i%40*5.5,31+Math.floor(i/40)*5.5,5.6,5.6,p>.5?mint:pink)
   }
   c.globalAlpha=1
   for(const d of data){
    dot(119+110*d.x,141+110*d.y,4,dark)
    dot(119+110*d.x,141+110*d.y,2.9,d.label?mint:pink)
   }
   text('EPOCH',248,54,purple,13,'left');text(loss.length+'/160',248,79,white,20,'left')
   text('LOSS',248,116,purple,13,'left');text(loss.at(-1).toFixed(4),248,141,white,20,'left')
   line([[247,166],[247,224],[350,224]],dim)
   line(loss.map((l,i)=>[248+i*.62,223-l*77]),gold,2)
   rect(9,265,340,4,dim);rect(9,265,340*loss.length/160,4,mint)
   if(loss.length===160)cancelAnimationFrame(animation)
   return
  }
 }
 paint(start)
}

