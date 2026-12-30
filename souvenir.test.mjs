import test from 'node:test'
import assert from 'node:assert/strict'
import {posterLayout,validSize} from './souvenir.mjs'

const ratios=n=>Array.from({length:n},(_,i)=>i===10?.799:1/Math.SQRT2)

test('poster presets keep the entire 35-film wall in complete rows',()=>{
  for(const pure of [true,false]){
    assert.equal(posterLayout(2904,3468,ratios(35),pure).cols,7)
    assert.equal(posterLayout(2800,5483,ratios(35),pure).cols,5)
  }
})

test('original aspect ratios survive changes of size, orientation and film count',()=>{
  for(const [w,h] of [[2904,3468],[2800,5483],[3000,3000],[2800,3500],[3000,4000],[2800,4200],[2160,3840],[1632,918],[600,8192],[8192,600]]){
    for(const pure of [false,true]){
      for(const n of [1,2,4,10,11,17,34,35,36,82]){
        const films=ratios(n)
        const {items,top,bottom}=posterLayout(w,h,films,pure)
        assert.equal(items.length,n)
        assert.ok(top>0&&bottom<h)
        if(!pure){
          assert.ok(top>=.14*Math.min(w,h))
          assert.ok(bottom<=h-.1*Math.min(w,h))
        }
        for(const [i,t] of items.entries()){
          assert.ok(t.w>0&&t.h>0&&t.x>0&&t.x+t.w<w&&t.y>=top&&t.y+t.h<bottom+.001)
          assert.ok(Math.abs(t.w/t.h-films[i])<1e-8)
          const prev=items[i-1]
          if(prev)assert.ok(prev.y===t.y?prev.x+prev.w<t.x:prev.y+prev.h<t.y)
        }
      }
    }
  }
})

test('invalid print sizes and empty film walls are rejected before allocating a canvas',()=>{
  assert.ok(validSize(2800,5483))
  assert.ok(validSize(4000,4000))
  for(const [w,h] of [[599,720],[800,8193],[4096,4096],[1200.3,700],[NaN,900],[640,Infinity]]){
    assert.equal(validSize(w,h),false)
    assert.throws(()=>posterLayout(w,h,[.7]),RangeError)
  }
  for(const rs of [[],[0],[-2],[NaN]])assert.throws(()=>posterLayout(600,600,rs),RangeError)
})
