import React,{useEffect,useState as state} from 'react'
import {createRoot} from 'react-dom/client'
import QR from 'qrcode'
import {rows,areas,pets,questions} from './data'
import {Avatar,Book,Scene} from './scene'
import {login,live,read,watch,write} from './sync'
import './style.css'

const query=new URLSearchParams(location.search).get('room'),base=location.href.split('?')[0]
let audio
function tone(hz,d=.13){
 if(!audio)return
 let osc=audio.createOscillator(),g=audio.createGain()
 osc.type='triangle';osc.frequency.value=hz;osc.connect(g);g.connect(audio.destination)
 g.gain.setValueAtTime(.065,audio.currentTime);g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+d)
 osc.start();osc.stop(audio.currentTime+d)
}
document.addEventListener('click',()=>{if(window.AudioContext){audio??=new AudioContext();audio.resume()}})
function nowTick(){let [n,N]=state(Date.now());useEffect(()=>{let t=setInterval(()=>N(Date.now()),1000);return()=>clearInterval(t)},[]);return n}
function clock(r,n){return r.end?Math.max(0,Math.ceil((r.end-n)/1000)):r.left||0}
function modal(children){return <div className="veil"><section>{children}</section></div>}
function App(){
 let [screen,S]=state(query?'join':'home'),[code,C]=state(query||''),[id,I]=state(''),[room,R]=state<any>(),[pet,P]=state(0),[name,N]=state(''),[err,E]=state(''),[busy,B]=state(false)
 let [solo,L]=state(()=>JSON.parse(localStorage.solo||'null')),[options,O]=state<any>({title:'우리 반 낱말 탐험대',minutes:20,groups:0,easy:true,levels:[0,1,2,3,4]})
 let teacher=screen==='admin'
 function error(){E('연결을 확인해 주세요. 방이 닫혔거나 접근 권한이 없어요.')}
 useEffect(()=>{
 if(!id)return
 return watch(code,id,teacher,r=>{if(!r||(!teacher&&!r.players?.[id])){location.replace(base);return}R(r)},error)
 },[code,id,teacher])
 async function enter(host=false,resume=false){
 B(true);E('')
 try{
 if(screen==='solo'){
 let p=resume?solo:{name:name||'탐험가',pet,step:0,found:{},intro:true}
 localStorage.solo=JSON.stringify(p);L(p);S('play');return
 }
 let uid=await login(host),key=host&&!resume?String(100000+Math.floor(Math.random()*900000)):resume?localStorage.lastRoom:code.trim()
 if(!/^\d{6}$/.test(key))throw Error()
 let r=await read(key)
 if(host){
 if(resume){if(r?.owner!==uid)throw Error()}
 else{if(r)throw Error();await write(key,'',{...options,owner:uid,status:'wait',locked:false},true);localStorage.lastRoom=key}
 }else{
 if(!r||r.blocked?.[uid]||r.owner===uid)throw Error()
 if(!r.players?.[uid]){
 if(r.locked||!name.trim())throw Error()
 await write(key,'players/'+uid,{name:name.trim(),pet,step:0,online:true},true)
 }else await write(key,'players/'+uid,{online:true})
 }
 C(key);I(uid);S(host?'admin':'student')
 }catch(e){E(host?'로그인 또는 방 생성을 확인해 주세요.':'방 번호와 별명을 확인해 주세요. 입장이 잠겼을 수도 있어요.')}
 finally{B(false)}
 }
 if(screen==='play')return <Game p={solo} room={{levels:[0,1,2,3,4],status:solo.intro?'intro':'run',easy:options.easy}} save={o=>L(p=>{let a={...p,...o};localStorage.solo=JSON.stringify(a);return a})}/>
 if(id&&room)return teacher?<Board r={room} code={code}/>:<Game p={room.players[id]} room={room} save={o=>write(code,'players/'+id,o).catch(error)} error={err}/>
 let choices=<><input maxLength={12} placeholder="번호 또는 별명" value={name} onChange={e=>N(e.target.value)}/><div className="pets">{pets.map((n,i)=><button key={n} className={pet===i?'active':''} onClick={()=>P(i)}><Avatar i={i}/>{n}</button>)}</div></>
 let easy=<label><input type="checkbox" checked={options.easy} onChange={()=>O({...options,easy:!options.easy})}/> 낱말 터치로 바로 찾기</label>
 return <main><Scene m={1} home pet={pet}/>{screen==='home'?<div className="hero"><h1>낱말 탐험대</h1><div className="ribbon">사라진 황금사전을 찾아서</div><div className="menu"><button className="primary" onClick={()=>S('join')}>탐험 시작하기</button><button onClick={()=>S('solo')}>혼자 연습하기</button><button onClick={()=>S('host')}>선생님 입장</button></div></div>:modal(<>
 {screen==='host'?<><h2>탐험대 만들기</h2>{!live&&<p>기기 내 시연 모드 · 같은 브라우저의 다른 탭에서만 참여 가능</p>}
 <input value={options.title} onChange={e=>O({...options,title:e.target.value})}/>
 <select value={options.minutes} onChange={e=>O({...options,minutes:+e.target.value})}>{[0,10,15,20,25,30,40].map(i=><option value={i} key={i}>{i?i+'분':'시간 제한 없음'}</option>)}</select>
 <select onChange={e=>O({...options,groups:+e.target.value})}>{[0,2,3,4,5,6,7,8].map(i=><option value={i} key={i}>{i?i+'모둠':'개인전'}</option>)}</select><br/>
 {areas.map((a,i)=><button key={i} className={options.levels.includes(i)?'active':''} onClick={()=>O({...options,levels:options.levels.includes(i)?options.levels.filter(j=>j!==i):[...options.levels,i].sort()})}>{a}</button>)}<br/>{easy}<br/>
 <button disabled={busy||!options.levels.length} className="primary" onClick={()=>enter(true)}>방 만들기</button>{localStorage.lastRoom&&<button onClick={()=>enter(true,true)}>최근 방 열기</button>}</>:<>
 <h2>나의 탐험대원</h2>{screen==='join'?<input placeholder="참여 코드 6자리" inputMode="numeric" maxLength={6} value={code} onChange={e=>C(e.target.value)}/>:easy}
 {choices}<button disabled={busy} className="primary" onClick={()=>enter()}>{screen==='solo'?'새 탐험':'입장하기'}</button>{screen==='solo'&&solo&&<button onClick={()=>enter(false,true)}>이어하기</button>}</>}
 <button onClick={()=>{S('home');E('')}}>뒤로</button><p>{err}</p></>)}</main>
}
function Game({p,room:r,save,error=''}) {
 let [book,D]=state(null),[bad,F]=state(0),[popup,M]=state(''),[music,A]=state(false),[sound,H]=state(true),[low,U]=state(false),[slide,T]=state(0)
 let n=nowTick(),left=clock(r,n),found=Object.fromEntries(Object.entries(p.found||{}).filter(([,v])=>v)),count=Object.keys(found).length,step=p.step,total=r.levels.length*3,done=step>=total,a=r.levels[Math.min(Math.floor(step/3),r.levels.length-1)],m=a*3+step%3,row=rows[m],pieces=Math.floor(step/3)
 let paused=r.status==='pause'||(r.end&&left===0),waiting=r.status==='wait'
 useEffect(()=>{if(!music||paused||r.mute)return;let i=0,t=setInterval(()=>tone([262,330,392,523,494,392,330,294][i++%8]*(1+a*.06),.5),410);return()=>clearInterval(t)},[music,a,paused,r.mute])
 useEffect(()=>{if(r.status!=='intro')return;let t=setInterval(()=>T(j=>Math.min(3,j+1)),5000);return()=>clearInterval(t)},[r.status])
 useEffect(()=>{F(0);D(null);M("")},[step,r.status])
 function fx(h){if(sound&&!r.mute)tone(h)}
 function record(i){if(!found[i])save({['found']:{...found,[i]:true}});fx(622)}
 function lookup(){let k=r.easy?m:-1;if(k>=0)record(k);D(k)}
 function pick(i){
 if(i!==+row[5]){F(bad+1);fx(210);if(bad===2)lookup();return}
 fx(784);M(step%3===2?'piece':'win')
 }
 let title=count>=15?'낱말 박사':count>=8?'사전 연구가':count>=3?'낱말 수집가':'새싹 탐험가'
 let party=Object.values<any>(r.players||{}).filter(o=>o!==p&&o.online).map((o,i)=>({...o,x:o.x||35+i%11*32,y:o.y||114+Math.floor(i/11)*33}))
 return <main><Scene m={waiting?1:m} home={waiting||done||r.status==='intro'} pet={p.pet} party={waiting?party:[]} move={(x,y)=>waiting&&save({x,y})} pick={pick} help={bad>=4||r.hint===step} tip={lookup} low={low}/>
 <header><span>{p.name} · ★ {step+count}</span><span>{areas[a]} · 조각 {pieces}/{total/3} {left>0?' · '+left+'초':''}</span><div><button onClick={()=>M('map')}>지도</button><button onClick={()=>M('settings')}>설정</button></div></header>
 {waiting?<div className="quest">{r.title} · 친구 {party.length+1}명과 함께 기다려요</div>:!done&&<><div className="quest">{row[3].split(row[0])[0]}<b onClick={lookup}>{row[0]}</b>{row[3].split(row[0])[1]}</div>
 <footer><span>{error||r.message||['알맞은 곳을 찾아 눌러 봐!', '편지를 다시 읽어 볼까?', '작은 사전을 펼쳐 볼까?', '뜻과 그림을 살펴봐!', '금빛 표시를 따라가 봐!'][Math.min(4,bad)]}</span><div><button onClick={()=>D(-2)}>도감 {count}</button><button className="primary" onClick={()=>D(-1)}>작은 사전</button></div></footer></>}
 {r.status==='intro'?modal(<><Avatar i={[0,1,2,6][slide]}/><h2>{['평화로운 낱말 왕국에 안개가 몰려왔어.','안개 마법사가 황금사전을 다섯 조각으로 나눠 숨겼어!','친구들이 말뜻을 잊어버렸어. 우리 함께 조각을 찾자!','낯선 낱말은 마법의 작은 사전에서 찾아봐!'][slide]}</h2>{!r.owner?<button onClick={()=>slide<3?T(slide+1):save({intro:false})}>{slide<3?'다음':'숲으로 출발'}</button>:'잠시 뒤 출발해요'}</>):r.status==='end'?modal(<><h2>어떤 낱말이 어려웠나요?</h2>{rows.slice(0,15).map(([w],i)=>r.levels.includes(Math.floor(i/3))&&<button key={w} className={p.vote===i?'active':''} onClick={()=>save({vote:i})}>{w}</button>)}<p>{questions[r.question||0]}</p><button onClick={()=>location.replace(base)}>나가기</button></>):paused?modal(<><h2>잠시 탐험을 멈추고 선생님을 바라보세요.</h2>{r.message}</>):book!==null?<Book found={found} start={book} album={book===-2} record={record} close={()=>D(null)}/>:popup?modal(<>
 {popup==='settings'?<><button onClick={()=>A(!music)}>음악 {music?'켜짐':'꺼짐'}</button><button onClick={()=>H(!sound)}>효과음 {sound?'켜짐':'꺼짐'}</button><button onClick={()=>U(!low)}>절전 {low?'켜짐':'꺼짐'}</button><button onClick={()=>location.replace(base)}>나가기</button></>:popup==='map'?r.levels.map((j,k)=><h2 key={j}>{k<pieces?'★':k===pieces?'▶':'·'} {areas[j]}</h2>):<><Avatar i={0} s={popup==='piece'?'chest':'key'}/><h2>{popup==='piece'?'황금사전 조각 획득!':'미션 성공!'}</h2>{row[0]} · {row[1]}</>}
 <br/><button className="primary" onClick={()=>{if(['win','piece'].includes(popup))save({step:step+1});M('')}}>{popup==='piece'?'조각 모으기':popup==='win'?'다음 편지':'닫기'}</button></>):done?modal(<><div className="finish">★ ★ ★ ★ ★</div><Avatar i={p.pet}/><h2>황금사전의 수호자 · {p.name}</h2>탐험 완료! 미션 {total}개 · 낱말 {count}개 · {title}<p>모르는 낱말이 나오면 다시 사전을 펼쳐 봐!</p><button onClick={()=>D(-2)}>내 도감</button><button onClick={()=>D(-1)}>낱말 더 찾기</button><button onClick={()=>location.replace(base)}>처음으로</button></>):null}
 </main>
}

function Board({r,code}){
 let n=nowTick(),[qr,Q]=state(''),[big,B]=state(false),[msg,M]=state(''),[err,E]=state('')
 let link=base+'?room='+code,players=Object.entries<any>(r.players||{}),size=players.length,groups=r.groups||0,left=clock(r,n),total=r.levels.length
 function set(o){write(code,'',o).catch(()=>E('저장 실패 · 연결을 확인하세요.'))}
 useEffect(()=>{QR.toDataURL(link,{width:560}).then(Q)},[])
 useEffect(()=>{if(r.status==='intro'&&n>=r.start)set({status:'run',end:r.minutes?n+r.minutes*60000:0})},[n,r.status])
 let pct=(ps)=>Math.round(100*ps.reduce((s,[,p])=>s+Math.floor(p.step/3),0)/(Math.max(1,ps.length)*total))
 let percent=pct(players),team=(id,i)=>r.teams?.[id]||i%groups+1
 let tally=rows.map(([word],i)=>({word,num:players.filter(([,p])=>p.found?.[i]).length,votes:players.filter(([,p])=>p.vote===i).length})).filter(x=>x.num||x.votes).sort((a,b)=>b.num-a.num)
 return <div className="board"><h2>{r.title} · {code} · 접속 {players.filter(([,p])=>p.online).length}/{size}명 {left>0&&' · '+left+'초'}</h2>
 {!live&&<p>같은 브라우저에서만 작동하는 시연 방입니다.</p>}
 {r.status==='wait'||big?<><img alt="접속 QR" width={big?480:175} src={qr} onClick={()=>B(!big)}/><button onClick={()=>navigator.clipboard.writeText(link)}>주소 복사</button><a href={link} target="_blank" rel="noopener">참여 화면</a></>:<button onClick={()=>B(true)}>QR 보기</button>}
 <button onClick={()=>set({locked:!r.locked})}>{r.locked?'입장 허용':'입장 잠금'}</button>
 {r.status==='wait'?<button className="primary" onClick={()=>{B(false);set({status:'intro',start:n+21000})}}>탐험 시작</button>:r.status==='end'?<section><h2>{questions[r.question||0]}</h2><button onClick={()=>set({question:((r.question||0)+1)%questions.length})}>다음 질문</button><button onClick={()=>{if(confirm('진행 기록을 초기화할까요?'))set({status:'wait',end:0,left:0,locked:false,message:'',hint:-1,question:0,players:Object.fromEntries(players.map(([k,p])=>[k,{name:p.name,pet:p.pet,online:p.online,step:0}]))})}}>다시 시작</button></section>:<>
 <button onClick={()=>set(r.status==='run'?{status:'pause',left,end:0}:{status:'run',left:0,end:r.status==='intro'?(r.minutes?n+r.minutes*60000:0):left?n+left*1000:0})}>{r.status==='intro'?'도입 건너뛰기':r.status==='run'?'일시정지':'계속하기'}</button>
 <button onClick={()=>set(r.status==='pause'?{left:left+300}:{end:n+(left+300)*1000})}>5분 연장</button>
 <button onClick={()=>set({mute:!r.mute})}>{r.mute?'소리 허용':'전체 음소거'}</button>
 <button onClick={()=>set({status:'end',end:0,left:0})}>수업 정리</button></>}
 <div className="bar">{['안개 속 마을','안개가 걷혀요','꽃이 피었어요','동물이 돌아왔어요','황금빛 성','왕국 축제'][Math.floor(percent/20)]} · 황금사전 복구 {percent}% <progress value={percent} max="100"/> · 완료 {players.filter(([,p])=>p.step>=total*3).length}명</div>
 <div className="flex justify-center flex-wrap">{r.levels.map((a,k)=><section key={a}><strong>{areas[a]}</strong><div>{players.filter(([,p])=>Math.min(total-1,Math.floor(p.step/3))===k).map(([id,p])=><span key={id}><Avatar i={p.pet}/>{p.name}</span>)}</div>
 <button onClick={()=>{if(confirm('모두 이 지역으로 이동할까요?'))set(Object.fromEntries(players.map(([id])=>['players/'+id+'/step',k*3])))}}>이동</button></section>)}</div>
 {Array.from({length:groups},(_,i)=><span key={i}> {i+1}모둠 {pct(players.filter(([id],j)=>team(id,j)===i+1))}% </span>)}
 <div><input placeholder="학생에게 보낼 말" value={msg} onChange={e=>M(e.target.value)}/><button onClick={()=>set({message:msg})}>안내</button>
 <select value="" onChange={e=>set({message:e.target.value})}><option value="">뜻 보여 주기</option>{rows.slice(0,15).map(([w,d])=><option key={w} value={w+' · '+d}>{w}</option>)}</select>
 <select value={r.hint??-1} onChange={e=>set({hint:+e.target.value})}><option value="-1">힌트 끄기</option>{r.levels.flatMap(a=>[0,1,2].map(i=><option key={3*a+i} value={3*r.levels.indexOf(a)+i}>{rows[3*a+i][0]} 힌트</option>))}</select><button onClick={()=>set({message:'',hint:-1})}>안내 지우기</button></div>
 <section>찾아본 낱말 · 어려운 낱말 투표<br/>{tally.map(o=><button key={o.word} onClick={()=>alert(rows.find(([w])=>w===o.word).slice(0,3).join('\n'))}>{o.word} {o.num}명 / {o.votes}표</button>)}</section>
 <table><tbody>{players.map(([id,p],i)=><tr key={id}><td>{p.online?'접속':'자리 비움'} · {p.name}</td><td>미션 {p.step}/{total*3} · 도감 {Object.values(p.found||{}).filter(Boolean).length}</td><td>{!!groups&&<select value={team(id,i)} onChange={e=>set({['teams/'+id]:+e.target.value})}>{Array.from({length:groups},(_,k)=><option key={k} value={k+1}>{k+1}모둠</option>)}</select>}
 <button onClick={()=>{let name=prompt('새 별명',p.name);if(name)set({['players/'+id+'/name']:name.slice(0,12)})}}>이름</button>
 <button onClick={()=>{if(confirm('이 학생 기록을 초기화할까요?'))set({['players/'+id]:{name:p.name,pet:p.pet,step:0,online:p.online}})}}>초기화</button>
 <button onClick={()=>{if(confirm('내보낼까요?'))set({['players/'+id]:null,['blocked/'+id]:true})}}>내보내기</button></td></tr>)}</tbody></table>
 {err}<button onClick={()=>location.replace(base)}>홈</button><button onClick={()=>{if(confirm('방과 모든 기록을 지울까요?'))write(code,'',null,true)}}>방 삭제</button></div>
}
createRoot(document.getElementById('root')).render(<App/>)
