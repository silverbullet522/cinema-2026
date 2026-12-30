import test from 'node:test'
import assert from 'node:assert/strict'
import {annualReview,reviewNumbers,recap} from './recap.mjs'
import {summarize} from './model.mjs'

const films=['a','b','c'].map(id=>({id,ja:'和'+id,zh:'中'+id,poster:'mark.svg'}))
const screening=(id,film,date,start,end,venue='A')=>({id,film,date,start,end,venue,tags:[],seats:['A1']})
const first=screening('1','a','2026-05-27','20:45','22:21')
const second={...screening('2','b','2026-05-27','23:20','01:00'),seats:['A1','A2']}
const last=screening('3','a','2026-05-30','10:00','','B')
const shows=Object.freeze([last,first,second])

test('annual totals use local start dates, not seat count or end date',()=>{
  const r=annualReview(shows)
  const {summary}=summarize({films,shows})
  assert.equal(summary.tickets,4)
  assert.equal(summary.duration,196)
  assert.equal(r.days,2)
  assert.equal(r.average,98)
  assert.equal(r.multi,1)
  assert.equal(r.weekend,1)
  assert.equal(r.late,2)
  assert.equal(r.rewatches,1)
  assert.deepEqual(r.week,[0,0,2,0,0,1,0])
  assert.deepEqual(r.repeats,[['a',2]])
  assert.deepEqual(r.venues,[['A',2],['B',1]])
  assert.deepEqual(r.busiest,[first,second])
  assert.equal(r.first,first)
  assert.equal(r.last,last)
  assert.equal(r.longest,second)
  assert.deepEqual(reviewNumbers(r,true).map(([n])=>n),[2,1,98,2,1])
})

test('tied dates are listed in calendar order and the night cutoff matches ticket stamps',()=>{
  const n1=screening('4','a','2026-06-02','04:59','06:25')
  const n2=screening('5','c','2026-06-02','05:00','06:30')
  const r=annualReview([n2,second,n1,first])
  assert.deepEqual(r.busiest,[first,second])
  assert.deepEqual(r.peakDays,[[first,second],[n1,n2]])
  assert.equal(r.late,3)
  assert.equal(r.days,2)
})

test('empty or incomplete recaps keep missing times distinct and names bilingual',()=>{
  for(const rows of [[],[last],shows]){
    for(const ja of [true,false]){
      const review=annualReview(rows)
      const view=summarize({films,shows:rows})
      const html=recap({review,view,ja,poster:()=>'',esc:String,title:f=>ja?f.ja:f.zh})
      assert.doesNotMatch(html,/NaN|Infinity|undefined/)
      if(ja)assert.doesNotMatch(html,/中[abc]/)
      if(rows.length<2)assert.equal(review.average,null)
      if(rows.length>1){
        assert.ok(html.includes('data-cinema="B"'))
        assert.ok(html.includes('<time datetime="2026-05-27">05.27</time>'))
        assert.ok(html.includes('<strong>2 <span>'+(ja?'回':'场')+'</span></strong>'))
      }else assert.ok(!html.includes('recap-peak'))
    }
  }
})
