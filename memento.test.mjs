import {annualReview} from './recap.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {renderMemento,posterHue} from './memento.mjs'
import {renderSouvenir} from './souvenir.mjs'
import {summarize} from './model.mjs'
import {press,screeningFilm,stock,annualPapers,texturePicker} from './tickets.mjs'

const archive=JSON.parse(readFileSync(new URL('./archive.json',import.meta.url),'utf8'))
const {catalog}=summarize(archive)
const index=press(archive.shows)

// Capture text on the ticket and on any intermediate canvases, including
// stamps where a word can be printed one curved letter at a time.
function mockBrowser(t,drawn=[],inks=[]){
  const text=[]
  const noop=()=>{}
  const gradient=()=>({addColorStop:noop})
  const record=value=>text.push(String(value))
  function canvas(){
    const sheet={dataset:{}}
    const ctx=new Proxy({
      canvas:sheet,globalAlpha:1,font:'16px sans-serif',
      fillText(value){record(value);if(sheet.width>=600)inks.push([String(value),this.fillStyle])},strokeText:record,
      fillRect(x,y,w,h){if(sheet.width>=600&&w===sheet.width&&h===sheet.height)sheet.layers.push(this.fillStyle)},
      drawImage(im){if(im instanceof Poster&&sheet.width>=600)drawn.push(im.path)},
      getImageData:()=>({data:[20,150,168,255]}),
      createLinearGradient:gradient,createRadialGradient:gradient,
      createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4),width:w,height:h}),
      measureText(value){
        const size=Number(this.font.match(/([\d.]+)px/)?.[1])||16
        const width=Array.from(String(value)).length*size
        return {width,actualBoundingBoxLeft:0,actualBoundingBoxRight:width,
          actualBoundingBoxAscent:size*.8,actualBoundingBoxDescent:size*.2}
      }
    },{get:(obj,key)=>obj[key]??noop})
    sheet.layers=[]
    sheet.getContext=()=>ctx
    return sheet
  }
  class Poster{
    naturalWidth=566
    naturalHeight=800
    complete=true
    set src(path){this.path=path;queueMicrotask(()=>this.onload?.())}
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

// Capture the finished print, including text drawn inside the circular seal.
for(const ja of [false,true]){
  test((ja?'ja':'zh')+' annual poster shares the ticket press and prints only three totals',async t=>{
    const drawn=[]
    const text=mockBrowser(t,drawn)
    const view=summarize(archive)
    view.summary.special=71492
    const cache=new Map()
    for(const [texture,width,height,dark] of [
      ['original',2904,3468,false],['washi',2800,5483,true],
      ['linen',2160,3840,false],['kraft',3000,3000,true],['original',3000,4000,false]
    ]){
      text.length=0
      drawn.length=0
      const canvas=await renderSouvenir({view,ja,width,height,texture,dark,cache})
      assert.deepEqual([canvas.width,canvas.height],[width,height])
      assert.deepEqual(drawn,view.catalog.map(f=>f.poster))
      for(const mark of ['CINELOG','2026','SOUVENIR',ja?'映画鑑賞記録':'观影手记',ja?'鑑賞済':'已观影']){
        assert.ok(text.includes(mark),mark)
      }
      const labels=ja?['作品数','鑑賞回数','映画館数']:['电影作品','观影场次','到访影院']
      const values=[view.catalog.length,view.summary.count,view.summary.venues]
      labels.forEach((l,i)=>assert.equal(text[text.indexOf(l)-1],String(values[i])))
      assert.doesNotMatch(text.join(''),/特殊场次|特別上映|71492|IMAX|4DX/)
    }
    text.length=drawn.length=0
    await renderSouvenir({view,ja,cache,pure:true,texture:'linen'})
    assert.deepEqual(text,[])
    assert.deepEqual(drawn,view.catalog.map(f=>f.poster))
  })
}

test('annual swatches and both prints use fixed colours while ticket controls keep poster matching',async t=>{
  mockBrowser(t)
  const view=summarize(archive)
  const papers=new Set()
  for(const texture of ['washi','linen']){
    const {paper}=annualPapers[texture]
    papers.add(paper)
    for(const tr of [(zh)=>zh,(_,jp)=>jp]){
      assert.ok(texturePicker(tr,true).includes('--stock:'+paper))
      const hint=tr('随海报配色','ポスターに合わせた色')
      assert.ok(!texturePicker(tr,true).includes(hint))
      assert.ok(texturePicker(tr).includes(hint))
    }
    for(const review of [null,annualReview(archive.shows)]){
      const canvas=await renderSouvenir({view:{...view,review},texture,width:800,height:960,dark:!!review})
      assert.equal(canvas.layers[1],paper)
    }
  }
  assert.equal(papers.size,2)
})

test('three tied double features keep every date, time and part label on the portrait recap',async t=>{
  const text=mockBrowser(t)
  const films=['01','02','03','04','14','15'].map(id=>({id,zh:id,ja:id,poster:'img/m25'+id+'.jpg'}))
  const shows=films.map(({id},i)=>({
    id,film:id,venue:'A',seats:['A1'],tags:[],date:'2025-09-0'+(1+Math.floor(i/2)),
    start:(10+i*2)+':00',end:(11+i*2)+':00'
  }))
  const view={...summarize({films,shows}),review:annualReview(shows)}
  await renderSouvenir({view,ja:true,width:3000,height:4000})
  for(const s of shows){
    assert.ok(text.includes(s.date.slice(5).replace('-','.')))
    assert.ok(text.includes(s.start))
  }
  for(const label of ['PART 1','PART 2'])assert.ok(text.includes(label))
})

test('annual recaps print the annual record and day strip at every preset in both languages',async t=>{
  const drawn=[]
  const inks=[]
  const text=mockBrowser(t,drawn,inks)
  const view={...summarize(archive),review:annualReview(archive.shows)}
  const {first,last,busiest}=view.review
  const expected=[first,last,...busiest].map(s=>view.catalog.find(f=>f.id===s.film).poster)
  const cache=new Map()
  for(const ja of [false,true]){
    for(const [width,height] of [[2904,3468],[2800,5483],[3000,3000],[2800,3500],[3000,4000],[2800,4200],[2160,3840],[1920,1080]]){
      drawn.length=text.length=inks.length=0
      const canvas=await renderSouvenir({view,ja,width,height,texture:'washi',cache})
      assert.deepEqual([canvas.width,canvas.height],[width,height])
      assert.deepEqual(drawn,expected)
      for(const label of [ja?'年間まとめ':'年度回顾',ja?'鑑賞日数':'观影天数',ja?'鑑賞済':'已观影','SOUVENIR','CINELOG',...busiest.map(s=>s.start)]){
        assert.ok(text.includes(label),label)
      }
      assert.ok(text.includes(String(Math.floor(view.summary.duration/60))))
      assert.ok(text.includes(String(view.summary.duration%60)))
      assert.ok(text.includes(busiest[0].date.slice(5).replace('-','.')))
      assert.deepEqual(inks.filter(([,ink])=>ink==='#fff8e9').map(([value])=>value),[String(busiest.length),ja?'回':'场'])
      assert.doesNotMatch(text.join(''),/特殊场次|特別上映/)
    }
  }
})
