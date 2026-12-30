import {test} from 'node:test'
import assert from 'node:assert/strict'
import {packSheets,timeStamp} from './ticket-pack.mjs'

// A short payload with a well-known CRC-32 keeps this test independent of canvas.
const png = () => new Blob(['123456789'],{type:'image/png'})
const at = new Date(2026,0,9,6,4,3)

test('save time sets every filename and both ZIP headers, without re-rendering',async()=>{
  const events = []
  const save = await packSheets({count:2,render:async i=>{
    events.push('render'+i)
    await Promise.resolve()
    const blob = png()
    blob.arrayBuffer = async ()=>{
      events.push('read'+i)
      return Blob.prototype.arrayBuffer.call(blob)
    }
    return blob
  }})
  assert.equal(timeStamp(at),'20260109-060403')
  const zip = save(at)
  assert(zip instanceof Blob)
  assert.equal(zip.type,'application/zip')
  const b = Buffer.from(await zip.arrayBuffer())
  const end = b.length-22
  assert.equal(b.readUInt32LE(end),0x06054b50)
  assert.equal(b.readUInt16LE(end+10),2)
  let c = b.readUInt32LE(end+16)
  for (const id of ['01','02']) {
    const name = '20260109-060403-'+id+'.png'
    assert.equal(b.readUInt32LE(c),0x02014b50)
    const local = b.readUInt32LE(c+42)
    assert.equal(b.readUInt32LE(local),0x04034b50)
    assert.equal(b.readUInt16LE(local+10),(6<<11)|(4<<5)|1) // DOS seconds come in pairs
    assert.equal(b.readUInt16LE(local+12),(46<<9)|(1<<5)|9)
    assert.equal(b.readUInt32LE(local+14),0xcbf43926)
    assert.deepEqual(b.subarray(c+6,c+32),b.subarray(local+4,local+30))
    assert.equal(b.toString('utf8',c+46,c+46+name.length),name)
    const start = local+30+name.length
    assert.equal(b.toString('utf8',local+30,start),name)
    assert.equal(b.toString('utf8',start,start+9),'123456789')
    c += 46+name.length
  }
  assert.equal(c,end)
  assert.match(await save(new Date(2027,10,11,12,13,14)).text(),/20271111-121314-01\.png/)
  assert.deepEqual(events,['render0','read0','render1','read1'])
})

test('sequence width follows total sheet count',async()=>{
  const save = await packSheets({count:100,render:png})
  const text = await save(at).text()
  assert.match(text,/060403-001\.png/)
  assert.match(text,/060403-100\.png/)
})

test('invalid requests and cancellation stop rendering or saving',async()=>{
  for (const count of [0,-1,1.5,NaN,65535])
    await assert.rejects(packSheets({count,render:png}),RangeError)
  for (const render of [null,()=>null,()=>new Blob(),()=>new Blob(['bad'],{type:'text/plain'})])
    await assert.rejects(packSheets({count:1,render}),TypeError)
  const controller = new AbortController()
  const {signal} = controller
  const save = await packSheets({count:1,render:png,signal})
  assert.throws(()=>save(new Date(NaN)),RangeError)
  await assert.rejects(packSheets({count:3,signal,render:i=>{
    assert.equal(i,0)
    controller.abort()
    return png()
  }}),{name:'AbortError'})
  assert.throws(()=>save(at),{name:'AbortError'})
  await assert.rejects(packSheets({count:1,render:()=>assert.fail(),signal}),{name:'AbortError'})
})
