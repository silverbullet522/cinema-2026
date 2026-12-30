import {test} from 'node:test'
import assert from 'node:assert/strict'
import {canEdit, latest, merge, openCloud, publish, SyncError} from './sync.mjs'
import {minutes, summarize} from './model.mjs'

const repo = 'https://api.github.com/repos/silverbullet522/cinema-2026'
const file = repo + '/contents/archive.json'
const film = {id:'a',zh:'示例',ja:'見本',poster:'mark.svg'}
const first = {id:'r1',film:'a',venue:'sample',date:'2026-01-01',start:'10:00',end:'',screen:'THEATER 1',seats:['A1'],tags:[]}
const second = {...first,id:'r2',screen:'2',ticket:'一般',seats:['A1','A2'],tags:['IMAX'],start:'23:00',end:'01:05'}
const base = {films:[film],shows:[first,second]}
const changed = {films:[film],shows:[{...first,seats:['Z99']},second]}
const removed = {films:[film],shows:[first]}
const archive = records => ({version:2,...records})
const draft = (records,from=base) => ({id:'local-1',base:from,records})
const token = 'mock-credential'
const expectedError = kind => error => error instanceof SyncError && error.message===kind
const sha = version => String(version).repeat(40)
const encoded = value => Buffer.from(JSON.stringify(value)).toString('base64')
const response = (data,version=1) => Response.json({sha:sha(version),content:encoded(data)})

test('an optional screening poster syncs independently of movie artwork and other visits',()=>{
  const ticketPoster='https://example.org/special-art.jpg'
  const local={...base,shows:[{...first,ticketPoster},second]}
  const updated=merge(base,local,changed)
  assert.equal(updated.shows[0].ticketPoster,ticketPoster)
  assert.deepEqual(updated.shows[0].seats,['Z99'])
  assert.deepEqual(updated.shows[1],second)
  assert.deepEqual(updated.films,base.films)
  for(const invalidArt of ['file:///photo.jpg','https://user:pass@example.org/','https://example.org/?token=abc','img/m01-teaser.jpg']){
    const bad=archive({...base,shows:[{...first,ticketPoster:invalidArt}]})
    assert.throws(()=>openCloud(bad),expectedError('invalid'))
  }
})

test('public records are copied, including optional values and unknown end times',()=>{
  const data = archive({...base,films:[{...film,zh:'',provisional:true,poster:'img/m002.webp'}]})
  const records = openCloud(data)
  assert.deepEqual(archive(records),data)
  assert.notEqual(records.shows[0].seats,data.shows[0].seats)
  assert.equal(minutes(records.shows[0]),0)
  const {summary} = summarize(records)
  assert.equal(summary.unknown,1)
  assert.equal(summary.duration,125)
  assert.equal(summary.together,1)
  assert.equal(summary.byFormat.IMAX,1)
  assert.deepEqual(openCloud(archive({films:[],shows:[]})),{films:[],shows:[]})
  const external = {...film,poster:'https://example.org/poster.png?width=40'}
  assert.deepEqual(openCloud(archive({...base,films:[external]})).films,[external])
})

test('rejects non-v2 files, extra properties, credentials, malformed fields and bad relationships',()=>{
  const root = archive(base)
  const invalid = [
    undefined,null,[],{},base,{...root,version:1},{...root,version:'2'},
    {...root,vault:{}},{...root,summary:{}},{...root,auth:token},
    {...root,films:null},{...root,films:[null]},{...root,shows:{}},
    {...root,films:[film,film]},{...root,shows:[first,first]},
    {...root,shows:[first,{...first,id:'r3'}]},
    ...[{id:'__proto__'},{id:'../bad'},{id:'constructor'},{id:'a"b'},{ja:''},{zh:null},
      {provisional:1},{poster:'../img/m2.webp'},{poster:'javascript:alert(0)'},
      {poster:'https://user:pass@example.org/'},{poster:'https://example.org/?access_token=secret'},
      {token},{name:'unexpected'}].map(overrides=>({...root,shows:[],films:[{...film,...overrides}]})),
    ...[{id:''},{id:'constructor'},{film:'absent'},{venue:''},{screen:1},{tags:'IMAX'},
      {tags:[{}]},{tags:null},{tags:['']},{seats:[]},{seats:['F1','F1']},
      {date:'2026-02-29'},{date:'2026-13-01'},{start:'24:15'},{end:'10:00'},{end:null},
      {ticket:3},{ticket:'\n'},{password:token},{name:'unexpected'}]
      .map(overrides=>({...root,shows:[{...first,...overrides}]}))
  ]
  for (const data of invalid) assert.throws(()=>openCloud(data),expectedError('invalid'))
})

test('merges distinct rows and distinct fields, including removing an optional field',()=>{
  assert.deepEqual(merge(base,changed,removed).shows,[changed.shows[0]])
  const other = {...base,shows:[{...first,tags:['IMAX']},second]}
  assert.deepEqual(merge(base,changed,other).shows[0],{...changed.shows[0],tags:['IMAX']})
  const {ticket,...withoutTicket} = second
  const mine = {...base,shows:[first,withoutTicket]}
  const remote = {...base,shows:[first,{...second,screen:'3'}]}
  assert.deepEqual(merge(base,mine,remote).shows[1],{...withoutTicket,screen:'3'})
  assert.equal(second.ticket,ticket)
  assert.deepEqual(merge(base,{...base,shows:[second]},removed),{films:[],shows:[]})
})

test('conflicting edits, edit vs deletion, and independently added duplicate slots require review',()=>{
  for (const shows of [[second],[{...first,seats:['Z5']},second]])
    assert.throws(()=>merge(base,changed,{films:[film],shows}),expectedError('conflict'))
  const other = {...base,shows:[first,{...second,id:'other'}]}
  assert.throws(()=>merge(removed,base,other),expectedError('conflict'))
  assert.throws(()=>merge(base,changed,{...removed,token}),expectedError('invalid'))
})

test('owner check sends the credential only in headers and requires GitHub push or admin permission',async t=>{
  let permissions
  const mock = t.mock.method(globalThis,'fetch',async()=>permissions===null
    ? new Response(null,{status:403}) : Response.json({permissions}))
  assert.equal(await canEdit(''),false)
  assert.equal(mock.mock.calls.length,0)
  for (const [value,allowed] of [[{push:true},true],[{admin:true},true],[{pull:true},false],
    [{push:'true'},false],[undefined,false],[null,false]]) {
    permissions = value
    assert.equal(await canEdit(token),allowed)
  }
  for (const {arguments:[url,init]} of mock.mock.calls) {
    assert.equal(url,repo)
    assert.equal(init.method,'GET')
    assert.equal(init.headers.Authorization,'Bearer '+token)
    assert.equal(init.body,undefined)
    assert.equal(init.redirect,'error')
  }
})

test('latest decodes UTF-8 and rejects malformed transport data before exposing it',async t=>{
  const data = archive(base)
  let reply = response(data)
  t.mock.method(globalThis,'fetch',async(url,init)=>{
    assert.equal(url,file+'?ref=main')
    assert.equal(init.method,'GET')
    assert.equal(init.headers.Authorization,undefined)
    return reply
  })
  assert.deepEqual(await latest(),{sha:sha(1),data})
  for (reply of [response({...data,auth:token}),Response.json({sha:'bad',content:encoded(data)}),
    Response.json({sha:sha(1),content:'!'}),Response.json({sha:sha(1),content:'/w=='}),
    new Response('invalid JSON')]) {
    await assert.rejects(latest(),expectedError('invalid'))
  }
})

test('concurrent updates reuse the newest SHA, merge public rows, support undo and skip no-op writes',async t=>{
  let data=archive(base), version=1, puts=0
  t.mock.method(globalThis,'fetch',async(url,init)=>{
    assert.equal(init.headers.Authorization,'Bearer '+token)
    if (init.method==='GET') {
      assert.equal(url,file+'?ref=main')
      return response(data,version)
    }
    assert.equal(url,file)
    assert.equal(init.method,'PUT')
    assert(!init.body.includes(token))
    const req=JSON.parse(init.body)
    assert.equal(req.branch,'main')
    assert.equal(req.sha,sha(version))
    const content=Buffer.from(req.content,'base64').toString()
    assert(!content.includes(token))
    version++
    if (++puts===1) { data=archive(removed); return new Response(null,{status:409}) }
    data=JSON.parse(content)
    return Response.json({content:{sha:sha(version)}})
  })
  const result = await publish({token,draft:draft(changed)})
  assert.deepEqual(result.records,{films:[film],shows:[changed.shows[0]]})
  assert.deepEqual(result.archive,archive(result.records))
  assert.deepEqual(data,result.archive)
  assert.equal(puts,2)
  const undo = draft(removed,result.records)
  await publish({token,draft:undo})
  assert.deepEqual(data,archive(removed))
  await publish({token,draft:undo})
  assert.equal(puts,3)
})

test('invalid drafts, missing permissions, stale edits and bad remote files never write',async t=>{
  let reply
  const mock = t.mock.method(globalThis,'fetch',async()=>reply)
  const options = {token,draft:draft(changed)}
  await assert.rejects(publish({...options,token:''}),expectedError('auth'))
  await assert.rejects(publish({token,draft:draft({...changed,auth:token})}),expectedError('invalid'))
  assert.equal(mock.mock.calls.length,0)
  reply = new Response(null,{status:403})
  await assert.rejects(publish(options),expectedError('auth'))
  reply = response(archive(base))
  await assert.rejects(publish({...options,onCurrent:()=>false}),expectedError('stale'))
  reply = response({...archive(base),vault:{}})
  await assert.rejects(publish(options),expectedError('invalid'))
  reply = response(archive({...base,shows:[second]}))
  await assert.rejects(publish(options),expectedError('conflict'))
  assert.deepEqual(mock.mock.calls.map(c=>c.arguments[1].method),Array(4).fill('GET'))
})

test('persistent GitHub write conflicts stop after three attempts',async t=>{
  const mock = t.mock.method(globalThis,'fetch',async(url,init)=>init.method==='GET'
    ? response(archive(base)) : new Response(null,{status:422}))
  await assert.rejects(publish({token,draft:draft(changed)}),expectedError('race'))
  assert.deepEqual(mock.mock.calls.map(c=>c.arguments[1].method),['GET','PUT','GET','PUT','GET','PUT'])
})

test('the desktop bridge uses only its local endpoint, with no browser credential',async t=>{
  const mock = t.mock.method(globalThis,'fetch',async(url,init)=>{
    assert.equal(init.headers.Authorization,undefined)
    if (init.method==='GET') {
      assert.equal(url,'./sync?ref=main')
      return response(archive(base))
    }
    assert.equal(url,'./sync')
    return Response.json({content:{sha:sha(2)}})
  })
  globalThis.location = {hostname:'127.0.0.1'}
  globalThis.document = {querySelector:()=>({})}
  try {
    const local = await import('./sync.mjs?desktop')
    assert.equal(await local.canEdit(),true)
    assert.equal(mock.mock.calls.length,0)
    assert.deepEqual((await local.publish({draft:draft(changed)})).records,changed)
  } finally {
    delete globalThis.location
    delete globalThis.document
  }
})
