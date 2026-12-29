function drawProject({c,t,rect,line,dot,text,paper,mint,pink,gold,white,purple,dim,dark}){
 const {sin,cos,PI,floor}=Math, TAU=PI*2
 const f=t/6%1,phase=.5-.5*cos(TAU*f),clamp=x=>Math.min(1,Math.max(0,x))
 const palette=[mint,pink,gold,purple]
 const lerp=(a,b,k)=>a+(b-a)*k
 const tag=(s,x,y,col=white)=>text(s,x,y,col,17)
 const ring=(x,y,r,col,w=1)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(x,y,r,0,TAU);c.stroke()}
 function glow(x,y,r,col){dot(x,y,r*2.5,col+'18');dot(x,y,r*1.55,col+'38');dot(x,y,r,col)}
 function path(fn,col,w=1,n=48){line(Array.from({length:n+1},(_,i)=>fn(i/n)),col,w)}
 function stream(a,b,col,bend=0,speed=.48){
 const fn=k=>[lerp(a[0],b[0],k),lerp(a[1],b[1],k)+sin(PI*k)*bend]
 path(fn,col+'4a',1.4)
 for(let j=0;j<4;j++){let k=(t*speed+j*.25)%1;glow(...fn(k),2.6,col)}
 }
 for(let i=8;i<720;i+=16)for(let j=8;j<242;j+=16)rect(i,j,1.5,1.5,'#403549')
 function captions(...labels){labels.forEach((s,i)=>tag(s,720*(i+.5)/labels.length,269,palette[i]))}
 switch(project){
 case 0:{
 for(let i=0;i<3;i++){paper(53+i*21,68+i*22+5*sin(t+i),palette[i]);stream([149,98+i*31],[242,132],palette[i],i*9-9)}
 for(let j=0;j<38;j++){
 const fn=k=>[242+215*k,132+k*(sin(j*17)*68-23)+Math.sqrt(k)*(13*sin(k*10+j)+6*sin(k*49+j*5)+4*sin(k*92+j))]
 const col=j%4?mint:pink
 path(fn,col+'54',1,80);dot(...fn((t*.3+j*.023)%1),2,col)
 }
 rect(508,36,148,186,white);rect(513,41,138,176,dark)
 tag('DCF',582,71,white)
 for(let j=0;j<10;j++){
 const h=12+74*Math.exp(-((j-5+sin(t)*.6)**2)/6)
 rect(525+j*12,176-h,9,h,j<3?pink:mint)
 }
 tag('$'+(84+phase*4).toFixed(2),582,201,gold)
 captions('SEC filings','Monte Carlo paths','Valuation');break
 }
 case 1:{
 const k=clamp((phase-.08)*1.2)
 for(let i=0;i<300;i++){
 const a=i*2.4+t*.4,r=10+Math.sqrt(i)*6
 const x=lerp(360+cos(a)*r*2.3,120+i%25*20,k),y=lerp(125+sin(a)*r,26+floor(i/25)*18,k)
 const col=palette[floor(i/75)]
 if(k>.85&&i%25)line([[x-20,y],[x,y]],col+'44')
 glow(x,y,2.7,col)
 }
 tag('300 robots  /  '+Math.round(k*100)+'% aligned',360,269,mint);break
 }
 case 2:{
 const roles=['JEE Main','Advanced','JoSAA','Seats','Rank','Placements','Search']
 roles.forEach((r,i)=>{
 const y=24+i*35,col=palette[i%4]
 stream([103,129],[232,y],col,0,.33);stream([353,y],[494,129],col,0,.33)
 text(r,293,y+6,col,16)
 })
 dot(86,129,28,purple);text('?',86,138,dark,28)
 stream([494,129],[635,129],mint)
 dot(494,129,37,dark);ring(494,129,35,gold,3)
 line([[478,129],[490,141],[511,117]],mint,4)
 for(let i=0;i<5;i++)rect(615,94+i*16,65*clamp(f*8-i*.45),6,i===0?mint:white)
 captions('Question','7 agents','Verify','Advice');break
 }
 case 3:{
 rect(38,14,467,219,'#103339')
 for(let i=0;i<19;i++){
 const x=54+i*23
 line([[x,32],[x,60+i%5*13],[x+13,78+i%5*13],[x+13,213]],i%3?mint:gold,2)
 dot(x,32,4,gold);dot(x+13,213,4,gold)
 }
 for(const [x,y] of [[110,65],[342,125]]){
 for(let i=0;i<8;i++)rect(x-8,y+i*9+4,106,4,white)
 rect(x,y,90,75,dark);tag('IC',x+45,y+43,white)
 }
 rect(269,143,10,15,'#103339')
 const scan=44+455*phase
 for(let j=0;j<38;j++){c.globalAlpha=(38-j)/130;rect(scan-j,15,1,216,mint)}
 c.globalAlpha=1;rect(scan,15,3,216,white)
 if(scan>270){
 c.strokeStyle=pink;c.lineWidth=3;c.strokeRect(252,130,43,42)
 line([[295,130],[513,68],[557,68]],pink)
 ring(608,119,65,pink,3)
 rect(603,60,10,40,mint);rect(603,136,10,43,mint)
 tag('OPEN',608,124,pink);tag('96% match',608,210,pink)
 }else tag('Scanning…',608,124,mint)
 captions('Tiled inspection','Trace defect');break
 }
 case 4:{
 // Stylized thermal query and a matching patch on a larger satellite tile.
 function terrain(x,y,s,thermal){
 c.save();c.translate(x,y);c.scale(s,s)
 rect(0,0,292,196,thermal?'#412950':'#243640')
 for(let i=0;i<12;i++)for(let j=0;j<8;j++){
 const v=(i*37+j*19+i*j)%5
 rect(4+24*i,4+24*j,13+v,12+v,thermal?['#864575','#ec785f','#ffb065','#a85979','#ffdf9d'][v]:['#4c6870','#809595','#5d737b','#425461','#95a3a5'][v])
 }
 for(let j=0;j<3;j++){
 const pts=[[0,35+j*53],[90,65+j*25],[162,92+j*23],[292,32+j*65]]
 line(pts,thermal?'#512650':'#243640',9);line(pts,thermal?gold:white,2)
 }
 c.restore()
 }
 const k=clamp((f-.06)*2.2),locked=k>=1
 c.save();c.beginPath();c.rect(12,54,163,121);c.clip();terrain(12-108*1.6,54-57*1.6,1.6,true);c.restore()
 stream([177,116],[215,116],gold)
 terrain(216,17,1,false)
 const x=216+108*k+75*sin(k*PI*3),y=17+57*k+47*(1-k)*sin(k*8)+35*(1-k)
 c.strokeStyle=locked?mint:gold;c.lineWidth=2;c.strokeRect(x,y,102,76)
 if(locked){ring(375,112,15+sin(t*5)*4,mint,2);glow(375,112,5,mint)}
 tag('Jetson Orin NX',614,46,purple)
 text('6.2 m',614,96,white,32);tag('median error',614,120,gold)
 text('93.8%',614,167,mint,25);tag('availability',614,190,white)
 tag('LWIR frame',95,253,mint);tag(locked?'Map match':'Searching…',362,253,gold);tag('1,000 queries',615,253,purple)
 break
 }
 case 11:{
 tag('NVIDIA L4   /   BF16   /   10 shared prompts',360,27,purple)
 const time=(t%4.8)
 ;[28.72,30.15].forEach((rate,j)=>{
 const y=92+j*92,col=j?gold:mint
 tag(j?'vLLM':'My engine',67,y,col)
 const n=Math.min(floor(time*rate),j?100:128)
 for(let i=0;i<128;i++){
 const x=134+i%32*12,yy=y-30+floor(i/32)*12
 if(j&&i>=100)continue
 rect(x,yy,9,9,i<n?col:dim)
 if(i===n-1)glow(x+4,yy+4,5,white)
 }
 text(rate.toFixed(2),610,y,white,27);tag('tokens/s',610,y+22,col)
 })
 tag('Output lengths: 128 vs 100 tokens',360,254,white)
 break
 }
 case 5:{
 tag('“Sunset over the sea”',360,26,gold)
 for(let i=0;i<4;i++){
 const x=22+171*i
 c.save();c.beginPath();c.rect(x,46,161,169);c.clip()
 const g=c.createLinearGradient(0,46,0,205);g.addColorStop(0,'#67468d');g.addColorStop(1,'#ffa478')
 c.fillStyle=g;c.fillRect(x,46,161,169)
 const k=.5-.5*cos(t*.8+i*.7)
 dot(x+80,82+79*k,28,'#ffe298')
 for(let j=0;j<3;j++)path(u=>[x+u*161,141-j*9+sin(u*8+i*8+j+t*.1)*10],['#422c58','#614070','#795388'][j],9)
 rect(x,144,161,74,'#342951')
 for(let j=0;j<52;j++)rect(x+78+32*sin(j*3+t)*j/53,145+j*1.4,5+7*sin(j+t),1,gold)
 for(let j=0;j<13;j++)rect(x+12*j,48,7,5,dark)
 c.restore()
 if(floor(t*2)%4===i)rect(x,220,161,4,mint)
 }
 captions('Prompt','Keyframes','Motion','Render');break
 }
 case 6:case 10:{
 const grad=project===10
 const labels=grad?['Tokens','Attention','Loss']:['Input','ReLU','Output']
 for(let j=0;j<2;j++)for(let i=0;i<6;i++)for(let k=0;k<6;k++){
 const a=[114+246*j,74+i*25],b=[360+246*j,74+k*25]
 line([a,b],i===k?dim:dim+'66',1)
 const q=grad?phase:(t*.5+i*.17+k*.03)%1
 if((i+k)%2===0)dot(lerp(a[0],b[0],q),lerp(a[1],b[1],q),2.4,grad&&f>.5?pink:mint)
 }
 if(!grad){
 line([[114,74],[114,29],[606,29],[606,74]],gold,2)
 glow(114+492*f,29,5,gold);tag('skip',360,20,gold)
 }else tag(f>.5?'← backward gradients':'forward pass →',360,27,f>.5?pink:mint)
 for(let j=0;j<3;j++)for(let i=0;i<6;i++){
 dot(114+246*j,74+i*25,9,dark);ring(114+246*j,74+i*25,8,palette[j],2);dot(114+246*j,74+i*25,3+2*sin(i+t*4-j),palette[j])
 }
 captions(...labels);break
 }
 case 7:{
 const k=.5-.5*cos(t*2.4)
 const ankle=[243,221],knee=[251+28*k,158+5*k],hip=[221-29*k,99+61*k],shoulder=[239+7*k,45+47*k]
 line([[100,231],[352,231]],dim)
 for(const chain of [[ankle,knee,hip,shoulder,[316,shoulder[1]]],[[212,222],[225,163],[hip[0]-12,hip[1]],shoulder]]){
 line(chain,mint,7);chain.forEach(([x,y])=>glow(x,y,5,gold))
 }
 dot(shoulder[0]+5,shoulder[1]-23,15,white)
 line([hip,[411,hip[1]]],pink,1)
 const a=Math.atan2(hip[1]-knee[1],hip[0]-knee[0]),b=Math.atan2(ankle[1]-knee[1],ankle[0]-knee[0])
 const angle=Math.acos(cos(a-b))*180/PI
 text(Math.round(angle)+'°',515,86,white,40);tag('KNEE ANGLE',515,113,gold)
 for(let i=0;i<28;i++){const h=4+24*Math.abs(sin(t*6+i*.45)*cos(i*.21));rect(425+i*7,166-h,4,h*2,mint)}
 captions('Track posture','Measure','Audio cue');break
 }
 case 8:{
 for(let i=0;i<5;i++){
 const y=40+i*44,chosen=i===1||i===3
 for(let j=0;j<3;j++)rect(52,y+j*7,83-j*11,4,chosen?gold:dim)
 if(chosen)stream([145,y+6],[326,137],gold,i*6)
 }
 for(let i=0;i<64;i++)glow(334+cos(i*2.4+t)*Math.sqrt(i)*7,137+sin(i*2.4+t)*Math.sqrt(i)*7,2.3,i%3?purple:mint)
 stream([396,137],[512,137],mint)
 for(let j=0;j<6;j++)rect(528,77+j*22,(117-j%3*14)*clamp(f*9-j),6,j===5?gold:white)
 captions('Campus documents','Retrieve','Cited answer');break
 }
 case 9:{
 for(let j=0;j<3;j++){
 const x=122+238*j
 for(let i=0;i<48;i++){
 const a=i*2.4,r=12+Math.sqrt(i)*11
 glow(lerp(360+cos(a+j)*r*2,x+cos(a)*r,phase),127+sin(a)*r,3,palette[j])
 }
 for(let i=0;i<5;i++){
 c.beginPath();c.ellipse(x+sin(i*TAU/5)*17,127+cos(i*TAU/5)*17,10,19,-i*TAU/5,0,TAU);c.fillStyle=palette[j];c.fill()
 }
 dot(x,127,8,dark)
 }
 captions('Setosa','Versicolor','Virginica');break
 }
 }
}


