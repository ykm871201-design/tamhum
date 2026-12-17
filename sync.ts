import {initializeApp} from 'firebase/app'
import {getAuth,GoogleAuthProvider,signInWithPopup,signInAnonymously} from 'firebase/auth'
import {getDatabase,ref,onValue,update,set,get,onDisconnect} from 'firebase/database'
const config=JSON.parse(import.meta.env.VITE_FIREBASE_CONFIG||'null')
export const live=!!config
const app=config&&initializeApp(config),auth=app&&getAuth(app),db=app&&getDatabase(app)
export async function login(teacher){
 if(!live)return sessionStorage.demoId ||= crypto.randomUUID()
 await auth.authStateReady()
 if(teacher&&(!auth.currentUser||auth.currentUser.isAnonymous))await signInWithPopup(auth,new GoogleAuthProvider())
 if(!auth.currentUser)await signInAnonymously(auth)
 return auth.currentUser.uid
}
function local(code){return JSON.parse(localStorage['room'+code]||'null')}
export async function read(code){return live?(await get(ref(db,'rooms/'+code))).val():local(code)}
export function write(code,path,data,replace=false){
 if(live)return (replace?set:update)(ref(db,'rooms/'+code+(path?'/'+path:'')),data)
 let obj=local(code)||{},ptr=obj,keys=path.split('/'),last=keys.pop()
 for(let k of keys)ptr=ptr[k]??={}
 if(!path&&replace)obj=data
 else if(!path){
 for(let [key,value] of Object.entries(data)){
 let bits=key.split('/'),field=bits.pop(),node=obj
 for(let bit of bits)node=node[bit]??={}
 if(value===null)delete node[field];else node[field]=value
 }
 }
 else ptr[last]=replace?data:{...ptr[last],...data}
 localStorage['room'+code]=JSON.stringify(obj)
 window.dispatchEvent(new Event('storage'))
 return Promise.resolve()
}
export function watch(code,id,teacher,fn,fail){
 if(!live){let f=()=>fn(local(code));window.addEventListener('storage',f);f();return ()=>window.removeEventListener('storage',f)}
 let stop=onValue(ref(db,'rooms/'+code),s=>fn(s.val()),fail)
 let off=teacher?()=>{}:onValue(ref(db,'.info/connected'),async s=>{
 if(s.val()){let p=ref(db,'rooms/'+code+'/players/'+id+'/online');try{await onDisconnect(p).set(false);await set(p,true)}catch{fail()}}})
 return ()=>{stop();off()}
}