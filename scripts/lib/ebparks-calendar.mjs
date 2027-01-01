// Parse only the official park-filtered calendar's dated event anchors. A
// listing is discovery evidence; callers still verify event detail content.
export function parseEbparksCalendar(html, base) {
  const months={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
  const plain=s=>s.replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/&#0?39;|&apos;/g,"'").replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
  const rows=[];
  for(const match of html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)){
    let url;try{url=new URL(match[1].replace(/&amp;/g,'&'),base);}catch{continue;}
    if(url.protocol!=='https:')continue;
    const firstParty=url.hostname==='www.ebparks.org' && /^\/events\/[^/]+\/?$/.test(url.pathname);
    const approvedTicket=url.hostname==='apm.activecommunities.com' && /^\/ebparks\/Activity_Search\/\d+$/i.test(url.pathname);
    if(!firstParty&&!approvedTicket)continue;
    const text=plain(match[2]);
    const m=text.match(/^(Drop-in Program|Registration Required)\s+(.+?)\s+(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),?\s+([A-Za-z]+)\.?\s+(\d{1,2}),?\s+(20\d{2}),?\s+(\d{1,2}):(\d{2})\s*(AM|PM)\s*,?\s*Fremont\b/i);
    if(!m)continue;
    const month=months[m[3].slice(0,3).toLowerCase()],hour=Number(m[6])%12+(m[8].toUpperCase()==='PM'?12:0);
    if(!month||Number(m[6])<1||Number(m[6])>12||Number(m[7])>59)continue;
    const day=m[5]+'-'+String(month).padStart(2,'0')+'-'+m[4].padStart(2,'0');
    const date=new Date(day+'T12:00:00Z'); if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==day)continue;
    rows.push({title:m[2],dateValue:day+'T'+String(hour).padStart(2,'0')+':'+m[7],url:url.href,registrationStatus:/drop-in/i.test(m[1])?'not-required':'required'});
  }
  return rows;
}
