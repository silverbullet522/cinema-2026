import {test} from 'node:test'
import assert from 'node:assert/strict'
import {ticketBook} from './tickets.mjs'
import {ticketFilename} from './ticket-pack.mjs'
import {sheetSize,renderSheet} from './contact-sheet.mjs'

const films = [
  {id:'sky',zh:'云/与海?',ja:'雲と海'},
  {id:'moon',zh:'',ja:'月の駅'}
]
const first = {id:'morning',film:'sky',date:'2026-04-11',start:'09:05',end:'11:10',
  venue:'Demo',screen:'1',seats:['B2'],tags:[]}
const other = {...first,id:'noon',film:'moon',start:'12:00',end:'13:40'}
const again = {...first,id:'evening',start:'20:30',end:'',seats:['J3','J4'],tags:['IMAX']}
const book = ticketBook([again,first,other],{
  film:id=>films.find(f=>f.id===id),ja:true,tr:(_,jp)=>jp,ico:()=>'',term:String,esc:String
})

test('one entry per screening, with stable annual numbers when selecting a single film',()=>{
  const all = book.entries()
  assert.deepEqual(all.map(e=>e.show.id),['morning','noon','evening'])
  const selected = all.filter(e=>e.film.id==='sky')
  assert.deepEqual(selected.map(e=>[e.serial,e.watch]),[['001',1],['003',2]])
  assert.deepEqual(selected,[book.entry(first.id),book.entry(again.id)])
  assert.equal(book.entry('missing'),undefined)
})

test('two seats stay together and missing end time displays only the opening time',()=>{
  const {show} = book.entry(again.id)
  assert.deepEqual(show.seats,['J3','J4'])
  assert.equal(show.end,'')
  const html = book.compact(show)
  assert.match(html,/J3.*J4/)
  assert.match(html,/2人で鑑賞/)
  assert.match(html,/20:30.*開映/)
  assert.doesNotMatch(html,/翌日|00:00|undefined/)
})

test('repeat screenings have distinct safe filenames in the chosen language',()=>{
  const names = book.entries().map(entry=>ticketFilename(entry))
  assert.deepEqual(names,[
    '001 2026-04-11 0905 云与海.png',
    '002 2026-04-11 1200 月の駅.png',
    '003 2026-04-11 2030 云与海.png'
  ])
  assert.equal(ticketFilename(book.entry(again.id),true),'003 2026-04-11 2030 雲と海.png')
})

test('short sheets keep native tickets with equal gutters and room for an odd final row',()=>{
  const w=2680, h=1024, gap=56
  assert.deepEqual(sheetSize(0),{width:0,height:0})
  assert.deepEqual(sheetSize(1,2),sheetSize(1))
  assert.deepEqual(sheetSize(3),{width:w+2*gap,height:3*h+4*gap})
  assert.deepEqual(sheetSize(3,2),{width:2*w+3*gap,height:2*h+3*gap})
  assert.deepEqual(sheetSize(3,2),sheetSize(4,2))
})

test('long sheets respect both the mobile area cap and edge cap for both layouts',()=>{
  for (const count of [7,32,57,120,250]) for (const columns of [1,2]) {
    const {width,height} = sheetSize(count,columns)
    assert(Number.isInteger(width) && width>0)
    assert(Number.isInteger(height) && height>0)
    assert(Math.max(width,height)<=16384)
    assert(width*height<=15360000)
  }
})

test('empty and cancelled exports stop before allocating a canvas',async()=>{
  await assert.rejects(renderSheet({entries:[]}),RangeError)
  await assert.rejects(renderSheet({entries:book.entries(),signal:AbortSignal.abort()}),{name:'AbortError'})
})
