import {test} from 'node:test'
import assert from 'node:assert/strict'
import {press,stock,ticketBook} from './tickets.mjs'
const first={id:'first',film:'m01',date:'2026-01-08',start:'19:59',end:'',venue:'Demo',screen:'3',seats:['A'],tags:[]}
const next={...first,id:'again',date:'2026-01-19',start:'20:00',end:'00:10',seats:['C','D'],tags:['IMAX']}
test('stamp membership and annual serials are independent of sort order',()=>{
 const morning={...first,id:'morning',film:'other',date:'2026-02-05',start:'05:00'}
 const rows=[next,morning,first]
 const index=press(rows)
 assert.deepEqual(index.get(first.id),{serial:'001',watch:1,seals:['standard']})
 assert.deepEqual(index.get(next.id),{serial:'002',watch:2,seals:['duo','repeat','special','night']})
 assert.deepEqual(index.get(morning.id).seals,['standard'])
 assert.deepEqual(index,press([...rows].reverse()))
 assert.match(stock('m01').paper,/^#[0-9a-f]{6}$/)
 assert.match(stock('ad15-fce').paper,/^#[0-9a-f]{6}$/)
})
test('show details are public, write actions are reserved for editors',()=>{
 const film=()=>({id:'m01',ja:'見本',zh:'示例'})
 for(const editor of [false,true]){
  const book=ticketBook([next,first],{editor,ja:true,tr:(_,jp)=>jp,film,title:f=>f.ja,titleHTML:f=>f.ja,poster:()=>'',ico:()=>'',mini:action=>action,term:x=>x,esc:String})
  const markup=book.gallery([next],'night')
  assert.match(markup,/Demo/)
  assert.match(markup,/翌日/)
  assert.match(markup,/CL 26 · 002/)
  assert.match(markup,/2回目/)
  assert(!markup.includes('示例'))
  assert.equal(markup.includes('editdelete'),editor)
  assert.equal(book.compact(next).includes('editdelete'),editor)
  assert(book.applies(next,'repeat'))
  assert(!book.applies(first,'duo'))
 }
})
