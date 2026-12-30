const hostSet = new Set(['www.nis.go.kr','www.inss.re.kr','www.ncsc.go.kr','www.nsr.re.kr','www.nst.re.kr','www.kisa.or.kr','www.kisa.kr','kisa.or.kr','unikorea.go.kr','www.unikorea.go.kr','opendata.mofa.go.kr','www.data.go.kr','www.kci.go.kr']);
const statuses = new Set(['manual','directory','unavailable','feed_ok','feed_stale','feed_unavailable']);
const dKinds = new Set(['발간일','등록일','발행일','게시일','미확인']);
const nonempty = (s,n=500)=>typeof s==='string'&&s.trim().length>0&&s.length<=n;
export function validUrl(raw){
  if(!nonempty(raw,2000))return false;
  try {const u=new URL(raw);return u.protocol==='https:'&&hostSet.has(u.hostname)&&!u.username&&!u.password&&!u.port;}catch{return false;}
}
export function validDate(s){
  if(typeof s!=='string'||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(s))return false;
  const n=new Date(s);return !Number.isNaN(+n)&&n.toISOString().slice(0,10)===s;
}
export function validate(c){
  if(!c||c.schema!==1||!validDate(c.checked)||!Array.isArray(c.sources)||!Array.isArray(c.records)||!nonempty(c.scope))throw Error('카탈로그 형식 오류');
  const sources=new Map();
  for(const s of c.sources){
    if(!s||!nonempty(s.id,100)||sources.has(s.id)||!['organization','name','relationship','note'].every(k=>nonempty(s[k]))||!statuses.has(s.status)||!validUrl(s.url)||!validDate(s.checked))throw Error('출처 항목 오류');
    sources.set(s.id,s);
  }
  const ids=new Set();
  for(const r of c.records){
    if(!r||!nonempty(r.id,100)||ids.has(r.id)||!sources.has(r.source)||!['manual','feed_ok','feed_stale'].includes(sources.get(r.source).status)||!['organization','title','kind'].every(k=>nonempty(r[k]))||!dKinds.has(r.date_kind)||(r.date===null?r.date_kind!=='미확인':!validDate(r.date)||r.date_kind==='미확인')||!validUrl(r.url)||!validDate(r.checked)||!Array.isArray(r.tags)||!r.tags.length||r.tags.some(t=>!nonempty(t,100))||!Array.isArray(r.alternates)||r.alternates.some(a=>!a||!sources.has(a.source)||!validUrl(a.url)))throw Error('발간물 항목 오류');
    ids.add(r.id);
  }
  return c;
}
const norm=s=>String(s??'').normalize('NFKC').toLocaleLowerCase('ko').replace(/\s+/g,' ').trim();
export function filterRecords(records,filters={},saved=new Set()){
  const query=norm(filters.query).split(' ').filter(Boolean);
  return records.filter(r=>{
    const hay=norm([r.title,r.organization,r.kind,...r.tags].join(' '));
    return query.every(t=>hay.includes(t))&&(!filters.org||r.organization===filters.org)&&(!filters.topic||r.tags.includes(filters.topic))&&(!filters.kind||r.kind===filters.kind)&&(!filters.year||(r.date?r.date.slice(0,4):'unknown')===filters.year)&&(!filters.origin||(filters.origin==="rss")===r.id.startsWith("rss-"))&&(!filters.savedOnly||saved.has(r.id));
  }).sort((a,b)=>filters.sort==='title'?a.title.localeCompare(b.title,'ko'):(!a.date&&!b.date?0:!a.date?1:!b.date?-1:filters.sort==='old'?a.date.localeCompare(b.date):b.date.localeCompare(a.date))||a.title.localeCompare(b.title,'ko'));
}
export function topicCounts(records){const m=new Map();for(const r of records)for(const t of new Set(r.tags))m.set(t,(m.get(t)||0)+1);return [...m].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'ko'));}
export function csvCell(v){let s=String(v??'');if(/^\s*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';}
export function exportCsv(records){
 const rows=[['id','organization','title','date','date_kind','kind','topics','source_id','original_url','alternate_urls','checked'],...records.map(r=>[r.id,r.organization,r.title,r.date,r.date_kind,r.kind,r.tags.join('; '),r.source,r.url,r.alternates.map(a=>a.url).join('; '),r.checked])];
 return '\uFEFF'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n');
}
export function bibliography(records){return '# 공개자료 인용목록 (원문 확인 필요)\n\n'+records.map(r=>'- '+r.organization+'. '+r.title+'. '+(r.date? r.date_kind+' '+r.date:'일자 미확인')+'. '+r.url+' (목록 확인 '+r.checked+')').join('\n')+'\n';}

export function combineCatalog(c,f){
 validate(c);
 if(!f||f.schema!==1||!Array.isArray(f.sources)||!Array.isArray(f.records)||typeof f.checked_at!=='string'||Number.isNaN(Date.parse(f.checked_at)))throw Error('RSS 스냅샷 형식 오류');
 for(const s of f.sources){
   if(!s||!['feed_ok','feed_stale','feed_unavailable'].includes(s.status)||!validUrl(s.endpoint)||typeof s.checked_at!=='string'||Number.isNaN(Date.parse(s.checked_at))||
      (s.status==='feed_unavailable'?s.last_success_at!==null:typeof s.last_success_at!=='string'||Number.isNaN(Date.parse(s.last_success_at)))||
      (s.status==='feed_ok'&&(!Number.isInteger(s.received)||!Number.isInteger(s.selected)||s.received<s.selected||s.selected<0)))throw Error('RSS 출처 상태 오류');
 }
 const known={'kisa-research-rss':'https://kisa.or.kr/rss/201','kisa-press-rss':'https://kisa.or.kr/rss/402','mou-press-rss':'https://unikorea.go.kr/web/unikorea/rss/bbs_0000000000000004'};
 const ids=new Set(f.sources.map(s=>s.id));
 if(ids.size!==f.sources.length||ids.size!==Object.keys(known).length||f.sources.some(s=>known[s.id]!==s.endpoint))throw Error('알 수 없는 RSS 출처');
 for(const r of f.records){
   if(!r||!ids.has(r.source)||typeof r.id!=='string'||!/^rss-[a-f0-9]{24}$/.test(r.id)||!validUrl(r.url)||r.date_kind!=='게시일')throw Error('RSS 식별자 오류');
   const u=new URL(r.url);
   if(r.source==='mou-press-rss'?(u.hostname!=='unikorea.go.kr'||u.search||!/^\/web\/unikorea\/bbs\/bbs_0000000000000004\/\d+$/.test(u.pathname)):(u.hostname!=='www.kisa.or.kr'||u.pathname!==(r.source==='kisa-research-rss'?'/201/form':'/402/form')||!/^\?postSeq=\d+$/.test(u.search)))throw Error('RSS 원문 URL 오류');
 }
 const merged={...c,sources:[...c.sources,...f.sources],records:[...c.records,...f.records]};
 return validate(merged);
}
