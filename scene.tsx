import React,{useEffect,useRef} from 'react'
import {paint,spots,icon} from './art'
import {rows} from './data'
export function Avatar({i,s=''}){return <canvas width="64" height="64" ref={el=>icon(el,i,s)}/>}
export function Scene(props){
 let el=useRef<HTMLCanvasElement>(null),latest=useRef(props);latest.current=props
 useEffect(()=>{
 let {m,home}=latest.current,canvas=el.current,x=200,y=190,path=[],last=0,frame,done=null
 // Four-pixel navigation grid. Interactions end on the near side of the object.
 function go(u,v,cb=null){
 let bank=m===0||Math.floor(m/3)===2
 let open=(a,b)=>a>=24&&a<=376&&b<=208&&(home?b>=94:b>=(bank?148:88))&&(home||!spots(m).some(([i,j])=>Math.abs(i-a)<24&&b<=j+5&&b>j-34))
 let queue=[[x,y,null]],seen=new Set([x+400*y]),best=queue[0],dist=Infinity
 for(let z=0;z<queue.length;z++){
 let node=queue[z],[a,b]=node,d=(u-a)**2+(v-b)**2
 if(d<dist){dist=d;best=node;if(d<8)break}
 for(let [i,j] of [[4,0],[-4,0],[0,4],[0,-4]]){
 let k=a+i+400*(b+j);if(open(a+i,b+j)&&!seen.has(k)){seen.add(k);queue.push([a+i,b+j,node])}}
 }
 path=[];while(best){path.unshift(best);best=best[2]}done=cb
 }
 function click(e){
 let b=canvas.getBoundingClientRect(),u=(e.clientX-b.x)*400/b.width,v=(e.clientY-b.y)*220/b.height
 let i=spots(m).findIndex(([a,b])=>Math.abs(u-a)<39&&v>b-54&&v<b+19)
 if(!home&&i>=0){let [a,b]=spots(m)[i];go(a,b+14,()=>{if(m===0&&i===1){for(let j=0;j<18;j++)path.push([200+Math.round(Math.sin(j)*4),146-j*4]);done=()=>latest.current.pick(i)}else latest.current.pick(i)})}
 else if(!home&&u<65&&(m===0?v<95:v>145))latest.current.tip()
 else go(u,v,()=>latest.current.move?.(x,y))
 }
 function key(e){if(document.activeElement.tagName==='INPUT'||document.querySelector('.veil'))return
 let d={ArrowUp:[0,-16],ArrowDown:[0,16],ArrowLeft:[-16,0],ArrowRight:[16,0]}[e.key];if(d){e.preventDefault();go(x+d[0],y+d[1])}}
 function loop(time){
 frame=requestAnimationFrame(loop)
 let p=latest.current
 if(time-last<(p.low?49:26))return;last=time
 if(path.length&&!document.querySelector('.veil')){[x,y]=path.shift();if(!path.length&&done)done()}
 paint(canvas,m,p.pet,x,y,time,path.length,p.help,p.party,home)
 }
 canvas.onpointerdown=click;window.addEventListener('keydown',key);loop(0)
 return ()=>{window.removeEventListener('keydown',key);cancelAnimationFrame(frame)}
 },[props.m,props.home])
 return <canvas className="field" width="400" height="220" ref={el}/>
}
export function Book({found,record,start,close,album=false}){
 let [q,Q]=React.useState(''),[cur,C]=React.useState(start)
 let [marks,mark]=React.useState(()=>JSON.parse(localStorage.marks||"{}"))
 let list=rows.map((r,i)=>i).filter(i=>(!album||found[i])&&(!q||rows[i][0].includes(q)||'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor((rows[i][0].charCodeAt(0)-44032)/588)]===q)).sort((a,b)=>Number(!!marks[b])-Number(!!marks[a])||rows[a][0].localeCompare(rows[b][0],'ko'))
 let r=rows[cur]
 return <div className="veil"><section className="book"><button className="float-right" onClick={close}>닫기</button><h2>{album?'나의 낱말 도감':'마법의 작은 사전'} · {Object.keys(found).length}/50</h2>
 <div className="flex flex-wrap gap-1">{'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ'.split('').map(s=><button key={s} onClick={()=>Q(q===s?'':s)}>{s}</button>)}</div>
 <div className="pages"><div><input placeholder="낱말 찾기" value={q} onChange={e=>Q(e.target.value)}/><div className="list">{list.map(i=><button key={i} onClick={()=>{C(i);record(i)}}>{found[i]?'★ ':''}{rows[i][0]}</button>)}</div></div>
 <article>{r?<>{cur<15&&<Avatar i={0} s={r[4].split(' ')[+r[5]]}/>}<h2>{r[0]}</h2><button onClick={()=>{let a={...marks,[cur]:!marks[cur]};mark(a);localStorage.marks=JSON.stringify(a)}}>{marks[cur]?'책갈피 해제':'책갈피'}</button><br/>{r[1]}<hr/>{r[2]}</>:'왼쪽에서 궁금한 낱말을 골라 봐.'}</article></div></section></div>
}