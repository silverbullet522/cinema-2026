// The recap intentionally reads only the aggregate data visible on the public page.
export function recap({view, ja, esc, poster, title}) {
  const t = (cn, jp) => ja ? jp : cn
  const {summary: s, catalog} = view
  const count = n => Math.max(0, Math.trunc(Number(n)) || 0)
  const months = Array.from({length:12}, (_,i) => count(s.months[i]))
  const peak = Math.max(...months)
  const total = months.reduce((a,b) => a+b, 0)
  const minutes = count(s.duration)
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
      <p class="recap-duration"><b>${Math.floor(minutes/60)}</b> ${t('小时','時間')} <b>${minutes%60}</b> 分</p>
      <p class="recap-note">${note}</p>
      <div class="recap-stub">
        <p><b>${count(s.tickets)}</b>${t('电影票','チケット枚数')}</p>
        <p><b>${count(s.together)}</b>${t('多人同行场次','複数人で鑑賞した回数')}</p>
      </div>
    </section>
    <section class="recap-rewinds">
      <h3>${t('一看再看','繰り返し観た作品')}</h3>
      ${posterCards ? `<div class="recap-films">${posterCards}</div>` : empty}
    </section>
    <section class="recap-formats">
      <h3>${t('特殊放映','特別上映')} <small>${t('同一场可计入多种制式','複数の上映形式を含む回は重複集計')}</small></h3>
      ${formatRows || empty}
    </section>
  </div>`
}
