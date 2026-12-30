import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {renderMemento,posterHue} from './memento.mjs'
import {summarize} from './model.mjs'
import {press,screeningFilm,stock} from './tickets.mjs'

const archive=JSON.parse(readFileSync(new URL('./archive.json',import.meta.url),'utf8'))
const {catalog}=summarize(archive)
const index=press(archive.shows)

// Capture text on the ticket and on any intermediate canvases, including
// stamps where a word can be printed one curved letter at a time.
function mockBrowser(t){
  const text=[]
  const noop=()=>{}
  const gradient=()=>({addColorStop:noop})
  const record=value=>text.push(String(value))
  function canvas(){
    const sheet={dataset:{}}
    const ctx=new Proxy({
      canvas:sheet,globalAlpha:1,font:'16px sans-serif',
      fillText:record,strokeText:record,
      createLinearGradient:gradient,createRadialGradient:gradient,
      createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4),width:w,height:h}),
      measureText(value){
        const size=Number(this.font.match(/([\d.]+)px/)?.[1])||16
        const width=Array.from(String(value)).length*size
        return {width,actualBoundingBoxLeft:0,actualBoundingBoxRight:width,
          actualBoundingBoxAscent:size*.8,actualBoundingBoxDescent:size*.2}
      }
    },{get:(obj,key)=>obj[key]??noop})
    sheet.getContext=()=>ctx
    return sheet
  }
  class Poster{
    naturalWidth=566
    naturalHeight=800
    complete=true
    set src(_){queueMicrotask(()=>this.onload?.())}
    async decode(){}
  }
  const globals={
    document:{createElement:canvas,fonts:{load:async()=>[],ready:Promise.resolve()}},
    location:new URL('https://example.invalid/cinema-2026/'),Image:Poster
  }
  for(const [key,value] of Object.entries(globals)){
    const old=Object.getOwnPropertyDescriptor(globalThis,key)
    Object.defineProperty(globalThis,key,{configurable:true,value})
    t.after(()=>{
      if(old)Object.defineProperty(globalThis,key,old)
      else delete globalThis[key]
    })
  }
  return text
}

// Ignore line breaks, punctuation and half-width/full-width differences.
const compact=s=>s.normalize('NFKC').replace(/[^\p{L}\p{N}]/gu,'').toUpperCase()
const digits=s=>s.normalize('NFKC').replace(/\D/g,'')
async function checkTicket(text,film,show,ja,texture){
  const {watch,serial}=index.get(show.id)
  const context=show.id+' '+(ja?'ja':'zh')
  text.length=0
  const canvas=await renderMemento({film,show,watch,serial,ja,texture,...stock(film.id)})
  assert.deepEqual([canvas.width,canvas.height],[2680,1024],context)
  const printed=compact(text.join(''))
  const numbers=digits(text.join(''))
  assert.equal(printed.match(/CINELOG/g)?.length,film.poster?2:3,context)
  assert.ok(printed.includes('CINEMAJOURNALCINELOG'),context)
  assert.ok(printed.includes(ja?'SOUVENIR鑑賞記念券':'SOUVENIR观影纪念票'),context)
  const title=ja?film.ja:(film.zh||film.ja)
  for(const value of [title,show.venue,...show.seats]){
    assert.ok(printed.includes(compact(value)),context+' missing '+value)
  }
  if(ja&&film.zh&&!compact(film.ja).includes(compact(film.zh))){
    assert.ok(!printed.includes(compact(film.zh)),context+' also has a Chinese title')
  }
  for(const value of [show.date,show.start,show.end].filter(Boolean)){
    assert.ok(numbers.includes(digits(value)),context+' missing '+value)
  }
  // A single-digit screen must not be satisfied by a digit in the date.
  const screen=compact(show.screen)
  const found=/^\d+$/.test(screen)
    ? text.some(s=>s.normalize('NFKC').match(/\d+/g)?.some(n=>Number(n)===Number(screen)))
    : printed.includes(screen)
  assert.ok(found,context+' missing screen '+show.screen)
}

for(const ja of [false,true]){
  const lang=ja?'ja':'zh'
  test(lang+' ticket details and lettering for all '+archive.shows.length+' screenings',async t=>{
    const text=mockBrowser(t)
    assert.ok(archive.shows.length)
    for(const show of archive.shows){
      const film=catalog.find(f=>f.id===show.film)
      await checkTicket(text,screeningFilm(film,show,index.get(show.id).watch),show,ja)
    }
  })
  test(lang+' posterless ticket keeps details with the CINELOG fallback',async t=>{
    const text=mockBrowser(t)
    const show={...archive.shows[0],screen:'THEATER 42（別館）',seats:['A-1','B-25','K-42']}
    const film={...catalog.find(f=>f.id===show.film),poster:''}
    for(const texture of ['original','washi','linen','kraft'])await checkTicket(text,film,show,ja,texture)
  })
}

test('paper sampling follows the current artwork and ignores monochrome or transparent pixels',()=>{
  const grey=[183,183,183,255,12,9,0,255,250,12,1,0]
  assert.equal(posterHue(grey),null)
  assert.equal(posterHue([...grey,230,35,35,255]),0)
  assert.equal(posterHue([...grey,12,162,162,255]),180)
  assert.equal(posterHue([...grey,30,30,156,255]),240)
  assert.equal(posterHue([244,194,161,255,214,162,118,255,11,117,117,255]),180)
})
