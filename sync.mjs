import {year,archiveFile,desktopRoute,posterFile,ticketArt} from './edition.mjs?v=18'
const repo = 'https://api.github.com/repos/silverbullet522/cinema-2026'
export const desktop = typeof location !== 'undefined' && location.hostname === '127.0.0.1' &&
  typeof document !== 'undefined' && document.querySelector('meta[name="local-sync"]') !== null
const endpoint = desktop ? desktopRoute : repo + '/contents/' + archiveFile
const author = {name:'silverbullet522',email:'33773466+silverbullet522@users.noreply.github.com'}
const shaPattern = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/
const clock = /^(?:[01]\d|2[0-3]):[0-5]\d$/
const safeId = /^[a-zA-Z0-9][a-zA-Z0-9-]{0,79}$/
const equal = (a,b) => JSON.stringify(a) === JSON.stringify(b)
export class SyncError extends Error {}
const invalid = () => { throw new SyncError('invalid') }
const conflict = () => { throw new SyncError('conflict') }

// Validate and copy exactly the public fields. An archive or backup cannot
// accidentally add a browser preference, credential, or transport property.
function shape(value, required, optional=[]) {
  if (!value || Object.getPrototypeOf(value) !== Object.prototype ||
      required.some(k => !Object.hasOwn(value,k)) ||
      Object.keys(value).some(k => !required.includes(k) && !optional.includes(k))) invalid()
}
function text(value, max, allowEmpty=false) {
  if (typeof value !== 'string' || value.length > max || (!allowEmpty && !value.trim()) ||
      /[\u0000-\u001f\u007f]/.test(value) ||
      /(?:github_pat_|gh[opusr]_)[a-zA-Z0-9_]{16,}/.test(value)) invalid()
  return value
}
function id(value) {
  if (!safeId.test(text(value,80)) || Object.hasOwn(Object.prototype,value)) invalid()
  return value
}
function poster(value) {
  text(value,1200)
  if (value === 'mark.svg' || posterFile(value)) return value
  if (!/^https:\/\/[^\s\\]+$/.test(value)) invalid()
  let url
  try { url = new URL(value) } catch { invalid() }
  if (url.username || url.password || /[?&#](?:access_token|token|key|password|authorization)=/i.test(value)) invalid()
  return value
}
function list(value) {
  if (!Array.isArray(value) || Object.keys(value).length !== value.length) invalid()
  const items = value.map(v => text(v,150))
  if (new Set(items).size !== items.length) invalid()
  return items
}
function film(row) {
  shape(row,['id','zh','ja','poster'],['provisional'])
  const out = {id:id(row.id), zh:text(row.zh,100,true), ja:text(row.ja,160), poster:poster(row.poster)}
  if (Object.hasOwn(row,'provisional')) {
    if (typeof row.provisional !== 'boolean') invalid()
    out.provisional = row.provisional
  }
  return out
}
function show(row) {
  shape(row,['id','film','date','start','end','venue','screen','seats','tags'],['ticket','ticketPoster'])
  const date = text(row.date,10)
  if (!date.startsWith(year+'-') || !/^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/.test(date) ||
      new Date(date + 'T00:00:00Z').toISOString().slice(0,10) !== date) invalid()
  const start = text(row.start,5), end = text(row.end,5,true)
  if (!clock.test(start) || (end && !clock.test(end)) || start===end) invalid()
  const out = {
    id:id(row.id), film:id(row.film), date, start, end,
    venue:text(row.venue,90), screen:text(row.screen,60),
    seats:list(row.seats), tags:list(row.tags)
  }
  if (!out.seats.length) invalid()
  if (Object.hasOwn(row,'ticket')) out.ticket = text(row.ticket,80,true)
  if (Object.hasOwn(row,'ticketPoster')) {
    const value=text(row.ticketPoster,1200)
    if(value==='main'||(ticketArt(value)&&value.startsWith('img/'+out.film+'-')))
      out.ticketPoster=value
    else if(value.startsWith('https://'))out.ticketPoster=poster(value)
    else invalid()
  }
  return out
}
function readRecords(value, fail=invalid) {
  shape(value,['films','shows'])
  const rows = (items,parse) => {
    if (!Array.isArray(items) || Object.keys(items).length !== items.length) invalid()
    const result = items.map(parse)
    if (new Set(result.map(r=>r.id)).size !== result.length) fail()
    return result
  }
  const films = rows(value.films,film), shows = rows(value.shows,show)
  const ids = new Set(films.map(f=>f.id)), slots = new Set()
  for (const row of shows) {
    const slot = JSON.stringify([row.date,row.start,row.venue,row.screen])
    if (!ids.has(row.film) || slots.has(slot)) fail()
    slots.add(slot)
  }
  return {films,shows}
}
export function openCloud(archive) {
  shape(archive,['version','films','shows'])
  if (archive.version !== 2) invalid()
  return readRecords({films:archive.films,shows:archive.shows})
}

async function request(url, token, body) {
  const headers = {Accept:'application/vnd.github+json'}
  if (token && !desktop) headers.Authorization = 'Bearer ' + token
  if (body) headers['Content-Type'] = 'application/json'
  const response = await fetch(url,{
    method:body?'PUT':'GET',headers,body:body?JSON.stringify(body):undefined,
    credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',
    signal:AbortSignal.timeout(16000)
  })
  if (!response.ok) {
    if ([409,422].includes(response.status)) throw new SyncError('race')
    if (response.status===429 || response.headers.get('x-ratelimit-remaining')==='0') throw new SyncError('limit')
    if ([401,403,404].includes(response.status)) throw new SyncError('auth')
    throw new SyncError('offline')
  }
  try { return await response.json() } catch { invalid() }
}

// The host checks the local Git identity; the browser checks the authenticated
// account's repository role. The final write is always authorized by GitHub.
export async function canEdit(token) {
  if (desktop) return true
  if (typeof token !== 'string' || !token.trim()) return false
  try {
    const {permissions} = await request(repo,token)
    return permissions?.push===true || permissions?.admin===true
  } catch { return false }
}
export async function latest(token) {
  const file = await request(endpoint+'?ref=main',token)
  if (typeof file?.sha !== 'string' || !shaPattern.test(file.sha) ||
      typeof file.content !== 'string' || !file.content) invalid()
  let parsed
  try {
    const bytes = Uint8Array.from(atob(file.content),c=>c.charCodeAt(0))
    parsed = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))
  } catch { invalid() }
  return {sha:file.sha,data:{version:2,...openCloud(parsed)}}
}

export function merge(base,local,remote) {
  const sources = [base,local,remote].map(data=>readRecords(data))
  const merged = {films:[],shows:[]}
  for (const name of ['films','shows']) {
    const [a,b,c] = sources.map(data=>new Map(data[name].map(r=>[r.id,r])))
    for (const key of new Set([...c.keys(),...b.keys()])) {
      const before = a.get(key), mine = b.get(key), theirs = c.get(key)
      let result
      if (equal(before,mine)) result = theirs
      else if (equal(before,theirs) || equal(mine,theirs)) result = mine
      else if (!before || !mine || !theirs) conflict()
      else {
        result = {...theirs}
        for (const field of new Set([...Object.keys(before),...Object.keys(mine)])) {
          if (equal(mine[field],before[field])) continue
          if (!equal(theirs[field],before[field]) && !equal(mine[field],theirs[field])) conflict()
          if (Object.hasOwn(mine,field)) result[field] = mine[field]
          else delete result[field]
        }
      }
      if (result) merged[name].push(result)
    }
  }
  const used = new Set(merged.shows.map(s=>s.film))
  merged.films = merged.films.filter(f=>used.has(f.id))
  return readRecords(merged,conflict)
}

export async function publish({token,draft,onCurrent=()=>true}) {
  if (!desktop && (typeof token !== 'string' || !token.trim())) throw new SyncError('auth')
  shape(draft,['id','base','records'])
  text(draft.id,160)
  const base = readRecords(draft.base), mine = readRecords(draft.records)
  for (let attempt=0; attempt<3; attempt++) {
    const {sha,data} = await latest(token)
    if (!onCurrent()) throw new SyncError('stale')
    const theirs = {films:data.films,shows:data.shows}
    const records = equal(base,theirs) ? mine : merge(base,mine,theirs)
    if (equal(records,theirs)) return {archive:data,records:theirs}
    const archive = {version:2,...records}
    const bytes = new TextEncoder().encode(JSON.stringify(archive,null,1))
    const content = btoa(Array.from(bytes,x=>String.fromCharCode(x)).join(''))
    try {
      const result = await request(endpoint,token,{
        message:'Sync cinema journal',branch:'main',sha,author,committer:author,content
      })
      if (!result?.content?.sha) throw new SyncError('offline')
      return {archive,records}
    } catch (e) {
      if (!(e instanceof SyncError && e.message==='race')) throw e
    }
  }
  throw new SyncError('race')
}
