import {test} from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {ticketBook} from './tickets.mjs'
import {ticketFilename} from './ticket-pack.mjs?v=15'
import {imprint} from './album.mjs'
import {groupTickets} from './stitch.mjs'
import {albumLayout,sheetSize,renderSheet} from './contact-sheet.mjs?v=15'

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

test('classic is the default and four full tickets match the original strip exactly',()=>{
  const four=albumLayout(4)
  assert.deepEqual(four,albumLayout(4,1,undefined,'classic'))
  assert.deepEqual(sheetSize(4),{width:2792,height:4376})
  assert.deepEqual([four.w,four.h],[2680,1024])
  assert.deepEqual(four.positions,[{x:56,y:56},{x:56,y:1136},{x:56,y:2216},{x:56,y:3296}])
  assert.deepEqual(sheetSize(4,2),{width:5528,height:2216})
  assert.deepEqual(sheetSize(1,2),{width:2792,height:1136})
})

test('classic scales the same 56px gap on every side, between rows and between columns',()=>{
  for(const count of [1,2,3,4,39,100])for(const columns of [1,2]){
    const {w,h,cols,width,height,left,right,head,foot,gutter,gap,positions}=albumLayout(count,columns)
    assert.deepEqual([left,right,head,foot,gutter,gap],Array(6).fill(Math.round(w*56/2680)))
    assert.equal(width,cols*w+(cols+1)*gap)
    assert.equal(height,Math.ceil(count/cols)*(h+gap)+gap)
    assert.equal(positions.at(-1).y+h+gap,height)
    if(cols===2&&count%2)assert(Math.abs(2*positions.at(-1).x+w-width)<=1)
    if(cols===2)assert.equal(positions[1].x,positions[0].x+w+gap)
  }
})

test('short albums reserve a header, footer and wider left margin for the spine',()=>{
  assert.deepEqual(sheetSize(0),{width:0,height:0})
  assert.deepEqual(sheetSize(1,2),sheetSize(1))
  const single = albumLayout(1,2,undefined,'night')
  assert.equal(single.cols,1)
  assert.deepEqual([single.w,single.h],[2680,1024])
  for (const columns of [1,2]) {
    const {width,height,w,h,head,foot,left,right,positions} = albumLayout(4,columns,undefined,'night')
    assert(head>0 && foot>0 && left>right && right>0)
    assert.deepEqual(positions[0],{x:left,y:head})
    assert.equal(positions.at(-1).y+h,height-foot)
    assert.equal(positions.at(-1).x+w,width-right)
  }
})

test('an odd final ticket is centered between the spine margin and the right margin',()=>{
  for (const count of [3,15,57]) {
    const {width,w,left,right,positions} = albumLayout(count,2,undefined,'night')
    const last = positions.at(-1)
    assert(Math.abs((last.x-left)-(width-right-last.x-w))<=1)
    assert(last.y>positions.at(-2).y)
    assert.deepEqual(sheetSize(count,2,'night'),sheetSize(count+1,2,'night'))
  }
})

test('long albums fit the mobile limits without clipping or overlapping any ticket',()=>{
  for (const count of [7,32,57,120,250]) for (const columns of [1,2]) {
    const {width,height,w,h,cols,left,right,head,foot,gap,gutter,positions} = albumLayout(count,columns,undefined,'night')
    assert.deepEqual(sheetSize(count,columns,'night'),{width,height})
    assert.equal(cols,columns)
    assert.equal(positions.length,count)
    assert([width,height,w,h,gap,gutter].every(n=>Number.isInteger(n) && n>0))
    assert(Math.max(width,height)<=16384)
    assert(width*height<=15360000)
    for (const [i,{x,y}] of positions.entries()) {
      assert(x>=left && x+w<=width-right)
      assert(y>=head && y+h<=height-foot)
      if (i%cols) {
        assert.equal(y,positions[i-1].y)
        assert.equal(x,positions[i-1].x+w+gutter)
      } else if (i>0) {
        assert.equal(y,positions[i-1].y+h+gap)
      }
    }
  }
})

test('the imprint counts only the selection and covers its dates in either order',()=>{
  const showA=book.entry(first.id),showB=book.entry(again.id)
  const later={...showB,show:{...showB.show,date:'2026-10-02',venue:'Evening'}}
  const picked=[later,showA]
  const info=imprint(picked,false)
  assert.deepEqual(info,{title:'电影票收藏册',dates:['2026.04.11','2026.10.02'],counts:[[1,'部电影'],[2,'场'],[2,'家影院']]})
  assert.deepEqual(info,imprint([...picked].reverse(),false,'  '))
  assert.equal(picked[0],later)
  assert.equal(imprint(picked,true,'  映画日和  ').title,'映画日和')
  assert.deepEqual(imprint(book.entries(),true),{
    title:'映画半券帖',dates:['2026.04.11'],counts:[[2,'作品'],[3,'回'],[1,'館']]
  })
})

test('empty and cancelled exports stop before allocating a canvas',async()=>{
  await assert.rejects(renderSheet({entries:[]}),RangeError)
  await assert.rejects(renderSheet({entries:book.entries(),signal:AbortSignal.abort()}),{name:'AbortError'})
})

// Intercept only this test's renderer imports. The canvas records the actual
// fills, draw coordinates and ticket settings without decoding any images.
async function sheetRecorder(t){
  const source=new URL('./contact-sheet.mjs?record-draws',import.meta.url).href
  const stubs={
    './memento.mjs':'export const renderMemento=async entry=>({entry})',
    './album.mjs':`
      export const loadType=async()=>{}
      export const bindAlbum=(ctx,size,{theme})=>{ctx.cover=theme}
      export const mountTicket=(ctx,{w,h},{x,y},ticket)=>ctx.drawImage(ticket,x,y,w,h)
    `
  }
  const hooks=registerHooks({resolve(specifier,context,next){
    const code=stubs[specifier.split('?')[0]]
    if(context.parentURL!==source||!code)return next(specifier,context)
    return {shortCircuit:true,url:'data:text/javascript,'+encodeURIComponent(code)}
  }})
  let render
  try{render=(await import(source)).renderSheet}finally{hooks.deregister()}
  const old=globalThis.document
  t.after(()=>{if(old===undefined)delete globalThis.document;else globalThis.document=old})
  return async options=>{
    const ctx={
      draws:[],save(){},restore(){},
      fillRect(...rect){this.fill=[this.fillStyle,...rect]},
      drawImage({entry},...rect){
        this.draws.push({entry,rect,shadow:[this.shadowColor,this.shadowOffsetY,this.shadowBlur]})
      }
    }
    globalThis.document={createElement:()=>({
      getContext:()=>ctx,toBlob:resolve=>resolve(new Blob(['test']))
    })}
    await render(options)
    return ctx
  }
}

test('classic and simple share contact shadows on either background while keeping their own margins',async t=>{
  const draw=await sheetRecorder(t)
  const entries=book.entries()
  for(const theme of ['classic','simple'])for(const columns of [1,2]){
    const plan=albumLayout(entries.length,columns,undefined,theme)
    for(const background of [undefined,'warm','black']){
      const ctx=await draw({entries,theme,columns,background})
      const black=background==='black'||(!background&&theme==='classic')
      assert.deepEqual(ctx.fill,[black?'#101113':'#efeee9',0,0,plan.width,plan.height])
      assert.equal(ctx.draws.length,entries.length)
      ctx.draws.forEach(({rect,shadow},i)=>{
        const {x,y}=plan.positions[i]
        assert.deepEqual(rect,[x,y,plan.w,plan.h])
        assert.deepEqual(shadow,[black?'rgba(0,0,0,0.78)':'rgba(48,40,30,0.17)',plan.h*.012,plan.h*.024])
      })
    }
  }
})

test('paper can override each ticket independently of the background and album cover',async t=>{
  const draw=await sheetRecorder(t)
  const entries=[Object.freeze({texture:'linen'}),Object.freeze({texture:'washi'})]
  for(const theme of ['classic','simple','night','wine','pine']){
    for(const texture of [undefined,'original','washi','linen','kraft']){
      const ctx=await draw({entries,texture,theme,background:'black'})
      assert.deepEqual(ctx.draws.map(d=>d.entry.texture),texture?[texture,texture]:['linen','washi'])
      if(['night','wine','pine'].includes(theme)){
        assert.equal(ctx.cover,theme)
        assert.equal(ctx.fill,undefined)
      }
    }
  }
})

test('minimal collages have equal small margins and no cover or footer area',()=>{
  for(const count of [2,3,4,39,100])for(const columns of [1,2]){
    const {left,right,head,foot,gap,gutter,width,height,positions,w,h}=albumLayout(count,columns,undefined,'simple')
    assert.deepEqual(sheetSize(count,columns,'simple'),{width,height})
    assert.equal(left,right)
    assert.equal(head,foot)
    assert.equal(left,head)
    assert(head<h*.13 && width*height<=15360000 && height<=16384)
    assert.equal(gap,gutter)
    assert.equal(positions.at(-1).y+h+foot,height)
    if(columns===2&&count%2)assert(Math.abs(2*positions.at(-1).x+w-width)<=1)
  }
})

test('portrait sheets keep four undistorted tickets and centre the final partial group',async t=>{
  const draw=await sheetRecorder(t)
  const items=Array.from({length:10},(_,i)=>({serial:i+1}))
  const groups=groupTickets(items,4)
  assert.deepEqual(groups.map(g=>g.length),[4,4,2])
  for(const theme of ['classic','simple','night','wine','pine']){
    for(const count of [1,2,3,4]){
      const {w,h,width,height,positions,head,foot}=albumLayout(count,1,undefined,theme,true)
      assert.deepEqual(sheetSize(count,1,theme,true),{width:3000,height:4000})
      assert.ok(Math.abs(w*1024/2680-h)<=.5)
      assert.ok(Math.abs(positions[0].y-head-(height-foot-positions.at(-1).y-h))<=1)
      positions.forEach(({x,y},i)=>{
        assert.ok(x>0 && x+w<width && y>0 && y+h<height)
        if(i)assert.ok(y>positions[i-1].y+h)
      })
    }
    const ctx=await draw({entries:groups[0],portrait:true,theme})
    assert.deepEqual(ctx.draws.map(d=>d.entry.serial),[1,2,3,4])
    if(ctx.fill)assert.deepEqual(ctx.fill.slice(-2),[3000,4000])
    const small=albumLayout(4,1,{edge:2048,ticket:1340,pixels:2400000},theme,true)
    assert.equal(small.width*4,small.height*3)
    assert.ok(small.width*small.height<=2400000 && small.height<=2048)
  }
  assert.throws(()=>albumLayout(5,1,undefined,'simple',true),RangeError)
})

test('partial simple portrait pages keep the full-page stagger starting on the left',async t=>{
  const draw=await sheetRecorder(t)
  for(const limit of [undefined,{edge:2048,ticket:1340,pixels:2400000}]){
    const full=albumLayout(4,1,limit,'simple',true)
    for(const count of [1,2,3]){
      const {positions,w,h,gap,width,height,left,right}=albumLayout(count,1,limit,'simple',true)
      assert.deepEqual([w,h,gap],[full.w,full.h,full.gap])
      assert.deepEqual(positions.map(p=>p.x),full.positions.slice(0,count).map(p=>p.x))
      assert.ok(Math.abs(positions[0].y-(height-positions.at(-1).y-h))<=1)
      assert.equal(left,Math.min(...positions.map(p=>p.x)))
      assert.equal(right,width-w-Math.max(...positions.map(p=>p.x)))
      for(const [i,{x}] of positions.entries()){
        assert.ok(i%2 ? x+w/2>width/2 : x+w/2<width/2)
      }
      if(!limit){
        const entries=book.entries().slice(0,count)
        const ctx=await draw({entries,portrait:true,theme:'simple'})
        assert.deepEqual(ctx.draws.map(d=>d.rect),positions.map(({x,y})=>[x,y,w,h]))
      }
    }
  }
})

test('simple portrait leaves room for shadows with tighter margins than the long strip',()=>{
  const {positions,w,h,height,gap}=albumLayout(4,1,undefined,'simple',true)
  const top=positions[0].y
  assert.ok(top>=68 && top<=72 && gap>=51 && gap<=55)
  assert.ok(Math.abs(height-positions[3].y-h-top)<=1)
  assert.ok(positions[0].x<positions[1].x && w>2400)
  assert.equal(albumLayout(4,1,undefined,'simple').gap,86)
})

test('batch export sorts before splitting and keeps the final partial image',()=>{
  const items=Array.from({length:39},(_,i)=>({serial:String(39-i).padStart(3,'0')}))
  const groups=groupTickets(items,6,'old')
  assert.deepEqual(groups.map(g=>g.length),[6,6,6,6,6,6,3])
  assert.deepEqual(groups.flat(),[...items].reverse())
  assert.deepEqual(groupTickets(items,2,'new').at(-1),[{serial:'001'}])
  assert.deepEqual(groupTickets(items,39),[items])
  assert.deepEqual(groupTickets(items,1).flat(),items)
  assert.deepEqual(groupTickets([items[2],items[0],items[1]],2),[[items[2],items[0]],[items[1]]])
  for(const n of [0,-1,1.5,NaN])assert.throws(()=>groupTickets(items,n),RangeError)
})

test('monthly export skips empty months and preserves chosen order inside each group',()=>{
  const [jan,marA,marB,marC,dec]=['01-22','03-01','03-01','03-29','12-31'].map((md,i)=>({
    serial:String(i+1).padStart(3,'0'),show:{date:'2026-'+md}
  }))
  const picked=Object.freeze([marC,jan,marA,dec,marB])
  assert.deepEqual(groupTickets(picked,'month'),[[marC,marA,marB],[jan],[dec]])
  assert.deepEqual(groupTickets(picked,'month','old'),[[jan],[marA,marB,marC],[dec]])
  assert.deepEqual(groupTickets(picked,'month','new'),[[dec],[marC,marB,marA],[jan]])
  assert.deepEqual(groupTickets([],'month'),[])
  assert.deepEqual(groupTickets([jan],'month'),[[jan]])
  const nextYear={serial:'006',show:{date:'2027-01-01'}}
  assert.deepEqual(groupTickets([nextYear,jan],'month','old'),[[jan],[nextYear]])
  for(const theme of ['classic','simple','night','wine','pine'])for(const columns of [1,2]){
    for(const group of groupTickets(picked,'month')){
      const plan=albumLayout(group.length,columns,undefined,theme)
      assert.equal(plan.positions.length,group.length)
      assert(plan.width>0 && plan.height>0)
    }
  }
})
