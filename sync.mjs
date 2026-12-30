import {seal,unseal,summarize} from './model.mjs'

const api='https://api.github.com/repos/silverbullet522/cinema-2026/contents/archive.json'
export const desktop=typeof location!=='undefined' && location.hostname==='127.0.0.1' && document.querySelector('meta[name="local-sync"]')!==null
const url=desktop?'./sync':api
const enc=new TextEncoder()
const decode64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const conflict=()=>{throw new SyncError('conflict')}
export class SyncError extends Error{}
export async function deviceKey(raw){
 const material=await crypto.subtle.importKey('raw',decode64(raw.replace(/-/g,'+').replace(/_/g,'/')+'='),'HKDF',false,['deriveKey'])
 return crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:enc.encode('cinelog-2026'),info:enc.encode('local-github-credential')},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
function encode64(s){
 return btoa(Array.from(enc.encode(s),x=>String.fromCharCode(x)).join(''))
}
async function request(token,data,legacy=false){
 const headers={Accept:'application/vnd.github+json'}
 if(token&&!desktop)headers.Authorization='Bearer '+token
 if(data)headers['Content-Type']='application/json'
 const response=await fetch(legacy?api+'?ref=84333d7c6f9103c4ae0cc55224c9bd7ebdca32af':url+(data?'':'?ref=main'),{
   method:data?'PUT':'GET',headers,body:data?JSON.stringify(data):undefined,
   credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',
   signal:AbortSignal.timeout(16000)
 })
 if(!response.ok){
  if([409,422].includes(response.status))throw new SyncError('race')
  if(response.status===429||response.headers.get('x-ratelimit-remaining')==='0')throw new SyncError('limit')
  if([401,403,404].includes(response.status))throw new SyncError('auth')
  throw new SyncError('offline')
 }
 return response.json()
}
export async function latest(token,legacy=false){
 const {content,sha}=await request(token,null,legacy)
 if(!/^[a-f0-9]{40,64}$/.test(sha)||!content)throw new SyncError('invalid')
 const data=JSON.parse(new TextDecoder().decode(decode64(content)))
 if(data.version!==1||!data.vault?.box||!Array.isArray(data.catalog)||data.catalog.some(f=>!/^[a-zA-Z0-9-]+$/.test(f.id)))throw new SyncError('invalid')
 return {sha,data}
}
export function merge(base,local,remote){
 const merged={}
 for (const list of ['films','shows']){
  const index=rows=>new Map(rows.map(r=>[r.id,r]))
  const a=index(base[list]),b=index(local[list]),c=index(remote[list])
  const rows=[]
  for (const id of new Set([...c.keys(),...b.keys()])){
   const before=a.get(id),mine=b.get(id),theirs=c.get(id)
   let result
   if(equal(before,mine))result=theirs
   else if(equal(before,theirs)||equal(mine,theirs))result=mine
   else if(!before||!mine||!theirs)conflict()
   else{
    result={...theirs}
    for (const field of new Set([...Object.keys(before),...Object.keys(mine)])){
     if(equal(mine[field],before[field]))continue
     if(!equal(theirs[field],before[field])&&!equal(mine[field],theirs[field]))conflict()
     result[field]=mine[field]
    }
   }
   if(result)rows.push(result)
  }
  merged[list]=rows
 }
 const ids=new Set(merged.films.map(f=>f.id))
 const slots=new Set()
 for(const s of merged.shows){
  const slot=JSON.stringify([s.date,s.start,s.venue,s.screen])
  if(!ids.has(s.film)||slots.has(slot))conflict()
  slots.add(slot)
 }
 merged.films=merged.films.filter(f=>merged.shows.some(s=>s.film===f.id))
 return merged
}
export async function openCloud(archive,key){
 try{return await unseal(archive.vault,key)}catch{throw new SyncError('invalid')}
}
export async function publish({token,key,draft,onCurrent=()=>true}){
 if(!desktop&&!token)throw new SyncError('auth')
 const mine=await unseal(draft,key)
 for(let attempt=0;attempt<3;attempt++){
  const {sha,data}=await latest(token)
  const theirs=await openCloud(data,key)
  if(equal(mine,theirs))return {archive:data,records:theirs}
  let records=mine
  if(draft.parent!==data.vault.iv){
   if(!draft.base||draft.base.iv!==draft.parent)conflict()
   records=merge(await unseal(draft.base,key),mine,theirs)
   if(equal(records,theirs))return {archive:data,records}
  }
  const vault=await seal(records,key)
  const archive={version:1,...summarize(records),vault}
  if(!onCurrent())throw new SyncError('stale')
  const author={name:'silverbullet522',email:'33773466+silverbullet522@users.noreply.github.com'}
  try{
   const result=await request(token,{message:'Sync cinema journal',branch:'main',sha,author,committer:author,content:encode64(JSON.stringify(archive,null,1))})
   if(!result.content?.sha)throw new SyncError('offline')
   return {archive,records}
  }catch(e){if(!(e instanceof SyncError&&e.message==='race'))throw e}
 }
 throw new SyncError('race')
}
