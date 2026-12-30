import {test} from 'node:test'
import assert from 'node:assert/strict'
import {press,stock,ticketBook,screeningFilm,bindTexture,texturePicker} from './tickets.mjs'
const first={id:'first',film:'m01',date:'2026-01-08',start:'19:59',end:'',venue:'Demo',screen:'3',seats:['A'],tags:[]}
const next={...first,id:'again',date:'2026-01-19',start:'20:00',end:'00:10',seats:['C','D'],tags:['IMAX']}
test('ticket poster editions follow individual screenings while the film stays unchanged',()=>{
 const film={id:'m02',poster:'img/m02.webp'}
 const posters=['s23','s22','s21'].map((id,i)=>screeningFilm(film,{id},i+1).poster)
 assert.deepEqual(posters,['img/m02-screenx.jpg','img/m02-imax.jpg','img/m02.webp'])
 assert.equal(screeningFilm(film,{id:'s23'},2).poster,posters[0])
 assert.equal(screeningFilm(film,{id:'s23',ticketPoster:'main'},1),film)
 assert.equal(screeningFilm(film,{id:'s21',ticketPoster:posters[1]},3).poster,posters[1])
 assert.equal(film.poster,'img/m02.webp')
 for(const id of ['m01','m03']){
  const f={id,poster:'img/'+id+'.webp'}
  assert.notEqual(screeningFilm(f,first,1).poster,screeningFilm(f,next,2).poster)
 }
})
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
  assert.match(markup,/№ 26 · 002/)
  assert.match(markup,/2回目/)
  assert(!markup.includes('示例'))
  assert.equal(markup.includes('editdelete'),editor)
  assert.equal(book.compact(next).includes('editdelete'),editor)
  assert(book.applies(next,'repeat'))
  assert(!book.applies(first,'duo'))
 }
})

test('both individual and batch tickets use the selected Japanese typeface',()=>{
 const film=()=>({id:first.film,ja:'見本',zh:'示例'})
 let face='kaku'
 const book=ticketBook([first,next],{ja:true,film,tr:(_,jp)=>jp,ticketFace:()=>face})
 assert.equal(book.entry(first.id).typeface,'kaku')
 const current=book.entries()
 face='mincho'
 assert.deepEqual(book.entries().map(e=>e.typeface),['mincho','mincho'])
 assert.equal(book.entry(next.id).typeface,'mincho')
 assert.ok(current.every(e=>e.typeface==='kaku'))
})

test('paper choice updates new single and batch prints without modifying an active export',()=>{
 const book=ticketBook([first,next],{film:()=>({id:first.film}),tr:zh=>zh})
 const original=book.entries()
 assert.ok(original.every(e=>e.texture==='original'))
 const options=['original','washi','linen','kraft'].map(texture=>({
  dataset:{texture},setAttribute(key,value){this[key]=value}
 }))
 let refreshes=0
 bindTexture({querySelectorAll:()=>options},()=>refreshes++)
 for(const i of [1,2,3,0]){
  options[i].onclick()
  options[i].onclick()
  const id=options[i].dataset.texture
  assert.equal(options[i]['aria-pressed'],'true')
  assert.equal(options.filter(b=>b['aria-pressed']==='true').length,1)
  assert.equal(book.entry(first.id).texture,id)
  assert.ok(book.entries().every(e=>e.texture===id))
  assert.ok(texturePicker((_,ja)=>ja).includes('data-texture="'+id+'" aria-pressed="true"'))
  assert.ok(original.every(e=>e.texture==='original'))
 }
 assert.equal(refreshes,4)
})
