import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {editionFor,yearLink} from './edition.mjs'

// Import the browser modules in a fresh 2025 document, isolated by node --test.
globalThis.location=new URL('https://example.org/cinema-2026/?year=2025')
const {openCloud,publish,SyncError}=await import('./sync.mjs?v=18')
const {ticketBook,screeningFilm}=await import('./tickets.mjs?v=18')
const {postmark}=await import('./postmarks.mjs?v=18')
const {year,shortYear}=await import('./edition.mjs?v=18')
const a={id:'a',zh:'影片',ja:'作品',poster:'img/m2510.jpg'}
const s={id:'s',film:a.id,date:'2025-08-20',start:'15:30',end:'17:54',venue:'シネクイント',screen:'1',seats:['H6'],tags:[]}
const doc={version:2,films:[a],shows:[s]}
const other={...doc,shows:[{...s,date:'2026-01-02'}]}

test('year switch retains language and section but leaves film and print selections behind',()=>{
  assert.equal(year,'2025')
  assert.equal(shortYear,'25')
  for(const page of ['wall','diary','year']){
    const search=new URLSearchParams(yearLink('2025',page,true))
    assert.equal(search.get('lang'),'ja')
    assert.equal(search.get('tab'),({wall:null,year:'year',diary:'tickets'})[page])
    assert.equal(editionFor(search).archiveFile,'archive-2025.json')
  }
  const current=editionFor('?year=2026')
  assert.equal(current.archiveFile,'archive.json')
  assert.deepEqual(editionFor('?tab=tickets&show=s01'),current)
  assert.deepEqual(editionFor('?year=../unknown'),current)
  for(const key of ['desktopRoute','draftKey','archiveFile'])assert.notEqual(editionFor('?year=2025')[key],current[key])
})

test('the 2025 view accepts only the corresponding backup and calendar dates',()=>{
  const data=JSON.parse(readFileSync(new URL('archive-2025.json',import.meta.url)))
  assert.doesNotThrow(()=>openCloud(data))
  assert.throws(()=>openCloud(other),SyncError)
  assert.throws(()=>openCloud({...doc,shows:[{...s,date:'2025-02-29'}]}),SyncError)
  assert.doesNotThrow(()=>openCloud(doc))
})

test('2025 saves use the matching GitHub file and reject cross-year changes before a write',async t=>{
  const base=openCloud(doc),records={...base,shows:[{...s,seats:['H6','H7']}]}
  const file='/contents/archive-2025.json'
  const fetch=t.mock.method(globalThis,'fetch',async(url,options)=>{
    if(options.method==='GET'){
      assert.ok(url.endsWith(file+'?ref=main'))
      return Response.json({sha:'a'.repeat(40),content:Buffer.from(JSON.stringify(doc)).toString('base64')})
    }
    assert.ok(url.endsWith(file))
    const data=JSON.parse(Buffer.from(JSON.parse(options.body).content,'base64'))
    assert.deepEqual(data,{version:2,...records})
    return Response.json({content:{sha:'b'.repeat(40)}})
  })
  const save=records=>publish({token:'sample',draft:{id:'draft',base,records}})
  await assert.rejects(save({films:other.films,shows:other.shows}),SyncError)
  assert.equal(fetch.mock.callCount(),0)
  await save(records)
  assert.equal(fetch.mock.callCount(),2)
})

test('annual ticket numbering, repeat posters and stamps belong to the active edition',()=>{
  const film={...a,id:'m2510'}
  const first={...s,id:'earlier',film:film.id}
  const next={...first,id:'s2511',date:'2025-09-29'}
  assert.equal(screeningFilm(film,first,1).poster,film.poster)
  assert.equal(screeningFilm(film,next,1).poster,'img/m2510-classic.jpg')
  assert.equal(screeningFilm(film,next,2).poster,'img/m2510-classic.jpg')
  const book=ticketBook([next,first],{editor:false,ja:true,tr:(_,jp)=>jp,film:()=>film,title:f=>f.ja,titleHTML:f=>f.ja,poster:()=>'',ico:()=>'',mini:action=>action,term:x=>x,esc:String})
  const gallery=book.gallery([next,first])
  assert.match(gallery,/№ 25 · 001/)
  assert.doesNotMatch(gallery,/№ 26|2026/)
  assert.notEqual(postmark('night').length,0)
})
