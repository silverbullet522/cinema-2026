import {test} from 'node:test'
import assert from 'node:assert/strict'
import {merge,publish,deviceKey,SyncError} from './sync.mjs'
import {b64,seal,unseal,importKey,summarize,minutes} from './model.mjs'

const seed=b64(crypto.getRandomValues(new Uint8Array(32)))
const key=await importKey(seed)
const a={id:'a',zh:'示例',ja:'見本',poster:'mark.svg'}
const first={id:'r1',film:'a',venue:'sample',date:'2026-01-01',start:'10:00',end:'',screen:'1',seats:['A1'],tags:[]}
const second={...first,id:'r2',screen:'2'}
const base={films:[a],shows:[first,second]}
const changed={films:[a],shows:[{...first,seats:['Z99']},second]}
const removed={films:[a],shows:[first]}
const snapshot=async data=>({version:1,...summarize(data),vault:await seal(data,key)})
const original=await snapshot(base)
const draft=async data=>({...await seal(data,key),base:original.vault,parent:original.vault.iv})
test('unknown end time is excluded',()=>{
 assert.equal(minutes(first),0)
 assert.equal(summarize(base).summary.unknown,2)
})
test('separate changes on two devices are retained',()=>{
 const combined=merge(base,changed,removed)
 assert.deepEqual(combined.shows,[changed.shows[0]])
 const other={films:[a],shows:[{...first,tags:['IMAX']},second]}
 assert.deepEqual(merge(base,changed,other).shows[0],{...changed.shows[0],tags:['IMAX']})
})
test('conflicting edit and deletion are never overwritten',()=>{
 for(const shows of [[second],[{...first,seats:['Z5']},second]]){
  assert.throws(()=>merge(base,changed,{films:[a],shows}),/conflict/)
 }
})
test('local credentials are not decryptable as an archive',async()=>{
 const auth=await deviceKey(seed),wrapped=await seal('fixture',auth)
 await assert.rejects(unseal(wrapped,key))
 assert.equal(await unseal(wrapped,await deviceKey(seed)),'fixture')
})
test('retries concurrent file updates with newest SHA, merges, encrypts and supports undo',async t=>{
 let file=original,version=1,puts=0
 t.mock.method(globalThis,'fetch',async(url,init)=>{
  assert(url.startsWith('https://api.github.com/repos/silverbullet522/cinema-2026/contents/archive.json'))
  if(init.method==='GET')return Response.json({sha:String(version).repeat(40),content:Buffer.from(JSON.stringify(file)).toString('base64')})
  const req=JSON.parse(init.body)
  assert.equal(req.sha,String(version).repeat(40))
  puts++;version++
  if(puts===1){file=await snapshot(removed);return new Response(null,{status:409})}
  const bytes=Buffer.from(req.content,'base64').toString()
  assert(!bytes.includes('Z99')&&!bytes.includes('sample')&&!bytes.includes(seed))
  file=JSON.parse(bytes)
  return Response.json({content:{sha:String(version).repeat(40)}})
 })
 const x=await publish({key,draft:await draft(changed),token:'fixture'})
 assert.deepEqual(x.records.shows,[changed.shows[0]])
 assert.equal(puts,2)
 const stored=await unseal(file.vault,key)
 assert.deepEqual(stored,x.records)
 const reversal={...await seal(removed,key),parent:file.vault.iv,base:file.vault}
 await publish({key,draft:reversal,token:'fixture'})
 assert.deepEqual(await unseal(file.vault,key),removed)
 await publish({key,draft:reversal,token:'fixture'})
 assert.equal(puts,3)
})
test('no token or rejected permissions cause no PUT',async t=>{
 const m=t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:403}))
 for(const token of ['','fixture']){
  await assert.rejects(publish({key,draft:await draft(changed),token}),e=>e instanceof SyncError&&e.message==='auth')
 }
 assert.equal(m.mock.calls.length,1)
 assert.equal(m.mock.calls[0].arguments[1].method,'GET')
})
