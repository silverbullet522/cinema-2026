// Only these aggregates and movie metadata leave the encrypted archive.
export function formats(tags) {
  const keys = new Set()
  for (const t of tags) {
    const s = t.toUpperCase()
    if (s.includes("IMAX")) keys.add("IMAX")
    else if (s.includes("4D")) keys.add("4DX")
    else if (s.includes("SCREENX")) keys.add("ScreenX")
    else if (/DOLBY|ATMOS/.test(s)) keys.add("Dolby")
    else if (s.includes("4K")) keys.add("4K")
    else if (/先行|提前|首映|特别|特別|应援|応援/.test(s)) keys.add("特别场")
    else if (/BESTIA|INFINITY VISION|3D|MX4D/.test(s)) keys.add("其他制式")
  }
  return [...keys]
}
export function minutes(row) {
  if(!row.end)return 0
  const toMin = t => Number(t.slice(0,2))*60+Number(t.slice(-2))
  return (toMin(row.end)-toMin(row.start)+1440)%1440
}
export function summarize({films,shows}) {
  const months=Array(12).fill(0)
  let tickets=0, together=0, duration=0, special=0
  const byFormat={}
  for (const s of shows) {
    months[+s.date.slice(5,7)-1]++
    tickets+=s.seats.length
    together+=Number(s.seats.length>1)
    duration+=minutes(s)
    const keys=formats(s.tags)
    if (keys.length) special++
    for (const k of keys) byFormat[k]=(byFormat[k]||0)+1
  }
  const catalog=films.map(({id,zh,ja,poster,provisional})=>{
    const rows=shows.filter(x=>x.film===id)
    const labels=new Set(rows.flatMap(x=>formats(x.tags)))
    return {id,zh,ja,poster,provisional:!!provisional,count:rows.length,formats:[...labels].sort()}
  }).filter(f=>f.count)
  return {catalog,summary:{months,tickets,together,duration,unknown:shows.filter(s=>!s.end).length,special,byFormat,count:shows.length,venues:new Set(shows.map(s=>s.venue)).size}}
}
const un64=x=>Uint8Array.from(atob(x.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))
export function b64(bytes) {
  return btoa(Array.from(new Uint8Array(bytes),x=>String.fromCharCode(x)).join('')).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
}
const context = new TextEncoder().encode('cinelog:2026:v1')
export async function importKey(s) {
  if (!/^[\w-]{43}$/.test(s)) throw Error('Invalid key')
  return crypto.subtle.importKey('raw',un64(s),'AES-GCM',false,['encrypt','decrypt'])
}
export async function seal(data,key) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const raw = new TextEncoder().encode(JSON.stringify(data))
  const box = await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:context},key,raw)
  return {iv:b64(iv),box:b64(box)}
}
export async function unseal({iv,box},key) {
  const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(iv),additionalData:context},key,un64(box))
  return JSON.parse(new TextDecoder().decode(bytes))
}
