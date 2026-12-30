import {minutes} from './model.mjs?v=18'

// Group by the local starting date. Two seats in one row are one visit.
// Stable chronological order breaks ties and keeps poster selections intact.
export function annualReview(shows){
  const ordered=[...shows].sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start)||a.id.localeCompare(b.id))
  const week=Array(7).fill(0),dates=new Map(),cinemas=new Map(),visits=new Map()
  let late=0,duration=0,known=0,longest=null
  for(const s of ordered){
    if(!dates.has(s.date))dates.set(s.date,[])
    dates.get(s.date).push(s)
    cinemas.set(s.venue,1+(cinemas.get(s.venue)||0))
    visits.set(s.film,1+(visits.get(s.film)||0))
    week[(new Date(s.date+'T00:00:00Z').getUTCDay()+6)%7]++
    if(s.start>='20:00'||s.start<'05:00')late++
    if(!s.end)continue
    const length=minutes(s)
    duration+=length
    known++
    if(!longest||length>minutes(longest))longest=s
  }
  const days=[...dates.values()]
  const busiest=days.reduce((best,group)=>group.length>best.length?group:best,[])
  const peakDays=busiest.length>1?days.filter(day=>day.length===busiest.length):[]
  return {
    days:days.length,multi:days.filter(day=>day.length>1).length,
    week,weekend:week[5]+week[6],late,average:known?Math.round(duration/known):null,
    first:ordered[0],last:ordered.at(-1),longest,busiest,peakDays,
    venues:[...cinemas].sort((a,b)=>b[1]-a[1]),
    rewatches:ordered.length-visits.size,
    repeats:[...visits].filter(([,n])=>n>1).sort((a,b)=>b[1]-a[1])
  }
}

export function reviewNumbers(r,ja){
  return ja?[
    [r.days,'鑑賞日数'],[r.multi,'はしごした日数'],[r.average??'—','平均時間（分）'],[r.late,'レイトショー'],[r.rewatches,'再鑑賞回数']
  ]:[
    [r.days,'观影天数'],[r.multi,'同日连看天数'],[r.average??'—','平均每场（分）'],[r.late,'夜场次数'],[r.rewatches,'重看次数']
  ]
}

export const weekNames=ja=>ja?'月火水木金土日':'一二三四五六日'

export function recap({view, review, ja, esc, poster, title}) {
  const t = (cn, jp) => ja ? jp : cn
  const {summary: s, catalog} = view
  const count = n => Math.max(0, Math.trunc(Number(n)) || 0)
  const months = Array.from({length:12}, (_,i) => count(s.months[i]))
  const peak = Math.max(...months)
  const total = months.reduce((a,b) => a+b, 0)
  const duration = count(s.duration)
  const unknown = count(s.unknown)
  const formats = Object.entries(s.byFormat).sort((a,b) => b[1]-a[1])
  const repeats = catalog.filter(f => f.count>1).sort((a,b) => b.count-a.count)
  const formatName = name => ja && name==='特别场' ? '特別上映' : ja && name==='其他制式' ? 'その他' : name
  const unit = t('场','回')
  const empty = `<p class="recap-none">${t('暂无记录','記録がありません')}</p>`
  const arrow = '<svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10h12m-5-5 5 5-5 5"/></svg>'

  // Native radios support touch and arrow keys even without extra event handlers.
  const monthBars = months.map((n,i) => {
    const share = total ? Math.round(n*100/total) : 0
    const month = `${i+1}月`
    const label = `${month} · ${n}${unit}`
    const ratio = t(`占全年 ${share}%`,`年間の${share}%`)
    return `<label class="recap-month">
      <input type="radio" name="recap-month" aria-label="${label} · ${ratio}" ${i===months.indexOf(peak)?'checked':''}>
      <span class="recap-bar" style="--level:${n*100/Math.max(peak,1)}%" aria-hidden="true">
        <b>${n}</b><i></i><em>${month}</em>
      </span>
      <span class="recap-readout" aria-hidden="true"><strong>${label}</strong>${ratio}</span>
    </label>`
  }).join('')

  const note = t('含映前时间','予告編等を含む') + (unknown ? t(` · 未计入缺少散场时间的 ${unknown} 场`,`・終了時刻不明の${unknown}回を除く`) : '')
  const formatRows = formats.map(([name,n]) => `
    <button type="button" data-format="${esc(name)}" class="recap-format">
      <strong>${esc(formatName(name))}</strong>
      <span aria-hidden="true"><i style="width:${count(n)*100/Math.max(count(formats[0][1]),1)}%"></i></span>
      <b>${count(n)} ${unit}</b>${arrow}
    </button>`).join('')

  const posterCards = repeats.map(f => `
    <button type="button" data-film="${esc(f.id)}" class="recap-film" aria-label="${esc(title(f))} · ${count(f.count)}${unit}">
      <span class="recap-art">
        ${poster(f, 'loading="lazy"')}
        <b><svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11V9q0-4 4-4h13m-4-3 4 3-4 3m5 5v2q0 4-4 4H4m4 3-4-3 4-3"/></svg>${count(f.count)}${t(' 刷','回')}</b>
      </span>
      <strong>${esc(title(f))}</strong>
      ${!ja&&f.zh ? `<small lang="ja">${esc(f.ja)}</small>` : ''}
    </button>`).join('')

const r=review
  const metrics=reviewNumbers(r,ja).map(([v,label])=>`<div><b>${v}</b><span>${label}</span></div>`).join('')
  const week=r.week.map((n,i)=>`<div class="${n&&n===Math.max(...r.week)?'is-peak':''}">
    <b>${n}</b><i style="height:${n*78/Math.max(1,...r.week)}%"></i>
    <span>${t('周','')+weekNames(ja)[i]}</span>
  </div>`).join('')
  const ranked=r.venues.map(([venue,n],i)=>`<button type="button" data-cinema="${esc(venue)}">
    <span>${String(i+1).padStart(2,'0')}</span><strong lang="ja">${esc(venue)}</strong>
    <b>${n} ${unit}</b>${arrow}
    <i aria-hidden="true" style="width:${100*n/r.venues[0][1]}%"></i>
  </button>`).join('')
  function scene(show,caption,strip=false){
    if(!show)return ''
    const f=catalog.find(f=>f.id===show.film)
    if(!f)return ''
    const detail=show.date.slice(5).replace('-','.')+' · '+show.start
    return `<button type="button" class="recap-film" data-show="${esc(show.id)}" data-film="${esc(f.id)}"
        aria-label="${esc(caption+' · '+title(f)+' · '+detail)}">
      <span class="recap-art">${poster(f,'loading="lazy"')}<b>${esc(caption)}</b></span>
      ${strip?'':`<small>${esc(detail)}</small>`}
      <strong>${esc(title(f))}</strong>
      ${!ja&&f.zh&&!strip?`<small lang="ja">${esc(f.ja)}</small>`:''}
    </button>`
  }
  const scenes=[
    scene(r.first,t('年度首场','最初の1本')),
    r.longest===r.first||r.longest===r.last?'':scene(r.longest,r.longest?t('最长 · '+minutes(r.longest)+' 分钟','最長 · '+minutes(r.longest)+'分'):''),
    r.last===r.first?'':scene(r.last,t('年度末场','最後の1本'))
  ].join('')
  const tied=r.peakDays.length>1
  const dateMark=day=>`<span class="recap-peak">
    <time datetime="${esc(day[0].date)}">${esc(day[0].date.slice(5).replace('-','.'))}</time>
    <strong>${day.length} <span>${unit}</span></strong>
  </span>`
  const strip=day=>`<div class="recap-films">${day.map(s=>scene(s,s.start,true)).join('')}</div>`
  const when=r.peakDays.length?`<section class="recap-rewinds recap-day">
    <h3>${t(tied?'连看最多的日子':'连看最多的一天','最多鑑賞日')}${tied?'':dateMark(r.busiest)}</h3>
    ${tied?`<div class="recap-ties">${r.peakDays.map(day=>`<div>${dateMark(day)}${strip(day)}</div>`).join('')}</div>`:strip(r.busiest)}
  </section>`:''
  const extra=total?`<section class="recap-extra">
    <div>${metrics}</div>
    <p>${t('按开场日统计。夜场从 20:00 到次日 05:00 前，重看从同一部电影的第二场算起。','上映開始日で集計。レイトショーは20時から翌朝5時前まで。再鑑賞は同じ作品の2回目以降です。')}</p>
  </section>
  <section class="recap-rewinds">
    <h3>${t('年度银幕记忆','映画の思い出')}</h3>
    <div class="recap-films">${scenes}</div>
  </section>
  <section class="recap-venues"><h3>${t('常去的影院','よく行った映画館')}</h3>${ranked}</section>
  ${when}
  <section class="recap-week${when?'':' span-week'}">
    <h3>${t('一周观影分布','曜日別の鑑賞回数')} <small>${t('周末 '+r.weekend+' 场','土日 '+r.weekend+'回')}</small></h3>
    <div>${week}</div>
  </section>`:''

  return `<div class="recap">
    <section class="recap-calendar">
      <h3 id="recap-chart-title">${t('每月观影','月別の鑑賞回数')}</h3>
      <div class="recap-chart" role="radiogroup" aria-labelledby="recap-chart-title">${monthBars}</div>
    </section>
    <section class="recap-pass">
      <div class="recap-print">
        <h3>${t('累计放映时长','合計上映時間')}</h3>
        <i class="recap-code" aria-hidden="true"></i>
      </div>
      <p class="recap-duration"><b>${Math.floor(duration/60)}</b> ${t('小时','時間')} <b>${duration%60}</b> 分</p>
      <p class="recap-note">${note}</p>
      <div class="recap-stub">
        <p><b>${count(s.tickets)}</b>${t('电影票','チケット枚数')}</p>
        <p><b>${count(s.together)}</b>${t('多人同行场次','複数人で鑑賞した回数')}</p>
      </div>
    </section>
    ${extra}
    <section class="recap-rewinds">
      <h3>${t('一看再看','繰り返し観た作品')}</h3>
      ${posterCards ? `<div class="recap-films">${posterCards}</div>` : empty}
    </section>
    <section class="recap-formats">
      <h3>${t('放映制式','上映形式')} <small>${t('同一场可计入多种制式','複数の上映形式を含む回は重複集計')}</small></h3>
      ${formatRows || empty}
    </section>
  </div>`
}
