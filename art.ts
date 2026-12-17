import {rows,npc} from './data'
let c:CanvasRenderingContext2D,t=0
const ink='#32253a',cream='#fff5ce',gold='#ffbd39',wood='#99503a',sand='#f0bd72'
function r(x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)}
function box(x,y,w,h,f){r(x-1,y-1,w+2,h+2,ink);r(x,y,w,h,f)}
function oval(x,y,w,h,f){for(let j=-h;j<=h;j+=2){let a=Math.round(w*Math.sqrt(1-j*j/(h*h)));r(x-a,y+j,a*2,2,f)}}
function line(x,y,X,Y,w,f){let n=Math.max(Math.abs(X-x),Math.abs(Y-y),1);for(let i=0;i<=n;i++)r(x+(X-x)*i/n-w/2,y+(Y-y)*i/n-w/2,w,w,f)}
function pet(i,j=0){
let a=[cream,'#f07838','#ad6945','#9896b6','#db8744','#ffcf87',cream,'#995e46'][i],b=i==6?ink:a
for(let u of [-9,5]){box(u,-25,5,i?6:12,b);r(u+1,-24,3,4,'#fa927f')}
box(-7,-11,14,9,['#447bb6','#995ec6','#c55540','#2f9892'][i%4])
for(let u of [-6,2])box(u,-3+(j?u>0?1:-1:0),4,3,wood)
box(-9,-21,18,11,a);r(-7,-22,14,13,a);r(-7,-14,14,5,cream)
for(let u of [-5,3]){if(i===6)r(u-2,-19,6,6,ink);r(u,-18,2,4,ink);r(u,-18,1,1,'white');r(u-1,-13,3,1,'#fb9076')}
r(-1,-14,2,2,ink);box(-7,-9,14,2,'#ee5142');r(3,-7,3,4,gold)
if(i===1||i===4){for(let k=0;k<10;k++)r(-k,-32+k,k*2+2,1,i===1?'#674798':'#25776d');r(-11,-23,23,2,gold)}
if(i===3||i===5)box(-11,-25,22,4,i===3?wood:'#41aba3')
}
function leaf(x,y,w,h){oval(x,y,w,h,'#204e48');oval(x,y-3,w-1,h-2,'#318454');oval(x-2,y-6,w-4,h-5,'#65b646');r(x-5,y-h-1,7,2,'#bddd5f')}
function item(s:string){
switch(s){
case 'tree':box(-4,-28,8,29,wood);r(-3,-18,2,17,sand);leaf(0,-24,18,13);leaf(-6,-32,11,10);leaf(5,-35,12,11);break
case 'bush':for(let i=-1;i<=1;i++){leaf(i*11,-7+i*i*3,12,10);r(i*12,-12,3,3,'#ff734d')}break
case 'stump':for(let k=-1;k<=1;k++)box(k*9-4,-6,9,7,wood);box(-10,-14,20,14,wood);for(let x=-8;x<10;x+=5)r(x,-12,2,10,'#cb7940');oval(0,-14,11,5,ink);oval(0,-14,10,4,sand);oval(0,-14,5,2,wood);break
case 'bridge':case 'road':case 'trail':for(let i=0;i<12;i++){let w=s=='trail'?5:15;r(-w,-35+i*4,2*w,4,s=='bridge'?wood:sand);r(-w+1,-35+i*4,w*2-2,3,s=='bridge'?'#db8b4e':'#fadd96')}break
case 'stones':for(let i=0;i<5;i++){oval(i%2*8-4,8-i*10,8,4,'#435373');oval(i%2*8-4,6-i*10,8,3,'#ced2bd')}break
case 'log':box(-5,-34,10,46,wood);r(-3,-34,3,44,'#df9241');oval(0,10,5,3,sand);break
case 'rock':case 'gap':for(let x of s==='gap'?[-12,12]:[0]){oval(x,-6,10,11,'#515679');r(x-7,-16,11,11,'#9796a3');r(x-6,-17,8,3,'#dbd8c5')}break
case 'house':box(-15,-22,30,22,cream);box(-4,-13,8,13,wood);for(let x of [-12,7])box(x,-14,5,7,'#69c7d9');for(let i=0;i<14;i++)r(-6-i,-37+i,12+2*i,2,i%4?'#e95338':'#af3836');box(-20,-23,40,2,wood);break
case 'flag':case 'sign':box(-1,-32,2,33,wood);if(s=='flag'){r(1,-32,19,12,'#e14937');r(5,-28,5,4,gold)}else box(-12,-26,24,10,sand);break
case 'tower':for(let j=0;j<4;j++){oval(0,-4-j*8,15-j*3,5,'#514761');oval(-1,-6-j*8,14-j*3,3,'#b4a2a1')}break
case 'dock':for(let k=0;k<8;k++)box(-19,-16+k*4,38,3,sand);for(let x of [-18,15])box(x,-23,4,40,wood);break
case 'mud':oval(0,-9,32,18,'#a97a67');for(let i=-2;i<=2;i++)oval(10*i,-10+Math.sin(i*6.9)*8,4,2,i%2?'#7f5957':cream);break
case 'light':box(-8,-35,16,35,cream);r(-8,-24,16,9,'#ed6244');box(-10,-44,20,9,gold);box(-13,-47,26,3,'#d24a35');r(-3,-41,6,4,cream);break
case 'torch':box(-2,-24,4,25,wood);oval(0,-28,8,12,'#f55729');oval(0,-27,5,8,gold);r(-2,-32,4,10,cream);break
case 'crystal':for(let i=-12;i<=12;i++)r(-6+Math.abs(i)/2,-16+i,14-Math.abs(i),2,i>0?'#4d8be1':'#7debef');break
case 'lock':box(-8,-29,16,20,gold);r(-4,-25,8,15,ink);box(-13,-17,26,17,gold);r(-2,-12,4,8,ink);break
case 'key':box(-6,-32,12,11,gold);r(-3,-30,6,6,ink);box(-2,-20,4,18,gold);r(0,-8,8,5,gold);break
case 'ice':for(let k=-1;k<=1;k++)for(let j=0;j<10;j++)r(k*11-5+j/2,-50+j*2,11-j,2,k?'#7bdff4':cream)
default:box(-14,-17,28,17,wood);for(let x of [-12,8])r(x,-17,4,17,gold);r(-14,-10,28,2,ink);box(-2,-11,5,5,gold)
}}
function at(x,y,f,scale=1){c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale,scale);f();c.restore()}
export function icon(el,i,s=''){if(!el)return;c=el.getContext('2d');c.clearRect(0,0,64,64);at(32,57,()=>s?item(s):pet(i),s?1:1.6)}
export function spots(m){return m>=3&&m<6?[[75,172],[195,132],[313,86]]:[[84,133],[200,123],[316,133]]}
export function paint(el,m,p,x,y,time,walking,help,party=[],home=false){
c=el.getContext('2d');t=time/600;let a=Math.floor(m/3),seed=4112+a
let rand=()=>((seed=seed*16807%2147483647)/2147483647)
let sky=['#66caf1','#72ace7','#46c5ec','#9084d4','#252344'][a],ground=['#98cf54','#86ba63','#f8ce81','#6faca0','#575282'][a]
r(0,0,400,220,sky)
for(let i=0;i<8;i++)r(0,8*i,400,8,'#fff8ce12')
oval(298,32,22,22,'#fff6b8')
for(let j=0;j<6;j++){let u=(j*87+t*2)%500-50,v=12+j%3*12;for(let k=-1;k<2;k++)oval(u+k*13,v,16,k?6:11,'#fff6dd')}
for(let j=0;j<2;j++)for(let i=0;i<10;i++)oval(48*i,89,30+rand()*20,22+Math.floor(rand()*43)-j*16,j?'#458481':'#679cb0')
if(a===4){r(0,0,400,94,'#252343');for(let i=0;i<40;i++)r(i*10,0,12,20+Math.floor(rand()*49),'#413662')}
r(0,78,400,150,ground)
if(a===1){for(let i=0;i<400;i++){let h=156-Math.floor(i/25)*8;r(i,45,1,Math.max(0,h-45),'#8ec6de');r(i,h,1,220-h,ground);r(i,h,1,4,'#395c58')}}
for(let j=0;j<520;j++){let u=rand()*400,v=80+rand()*140;if(a===1&&v<161-u*.32)continue;r(u,v,3,2,j%3?'#fffaca42':'#25383d30');if(j%13===0){r(u,v-3,1,4,'#306044');r(u-1,v-4,3,3,j%2?'#fff9af':'#ff805b')}}
if(a!==1&&a!==4)for(let i=0;i<21;i++)at(i*21,81+rand()*9,()=>item('tree'),.7+rand()*.4)
let water=m===0||a===2
if(water){for(let i=0;i<400;i++){let h=Math.floor(Math.sin(i/23)*4);r(i,91+h,1,47,'#3baecb');r(i,136+h,1,6,'#a8efdb');r(i,91+h,1,3,cream)}
for(let i=0;i<85;i++)r((rand()*400+t*4)%400,99+rand()*32,rand()*7+2,1,'#ffffffa0')}
if(m===9)for(let [u,v] of spots(m))line(200,171,u,v,12,sand)
for(let j=0;j<12;j++)at(j%2?392:8,100+Math.floor(j/2)*26,()=>item(a===4?'crystal':a===2?'rock':'tree'),1.2)
if(!home){
spots(m).forEach(([u,v],i)=>{oval(u,v+2,21,4,'#23233244');at(u,v,()=>item(rows[m][4].split(' ')[i]));if(help&&+rows[m][5]===i)box(u-3,v+15+3*Math.sin(t*5),6,6,gold)})
let ny=m===0?80:190;at(46,ny,()=>pet(npc[a]));box(43,ny-39,4,8,gold);r(43,ny-28,4,3,gold)
}else{at(71,126,()=>item('house'),1.6);at(325,125,()=>item('house'),1.35)}
for(let q of party)at(q.x,q.y,()=>pet(q.pet))
oval(x,y,12,3,'#20243a55');at(x,y+Math.sin(t*4)*(walking?2:1),()=>pet(p,walking&&Math.sin(t*10)>0?1:0))
for(let j=0;j<23;j++)r((rand()*400+t*6)%400,rand()*210+Math.sin(t+j)*4,2,2,'#fff9af')
}
