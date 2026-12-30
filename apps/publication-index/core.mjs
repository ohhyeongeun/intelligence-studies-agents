const hostSet = new Set(['www.nis.go.kr','www.inss.re.kr','www.ncsc.go.kr','www.nsr.re.kr','www.nst.re.kr','www.kisa.or.kr']);
const statuses = new Set(['manual','directory','unavailable']);
const dKinds = new Set(['발간일','등록일','발행일','미확인']);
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
    if(!r||!nonempty(r.id,100)||ids.has(r.id)||!sources.has(r.source)||sources.get(r.source).status!=='manual'||!['organization','title','kind'].every(k=>nonempty(r[k]))||!dKinds.has(r.date_kind)||(r.date===null?r.date_kind!=='미확인':!validDate(r.date)||r.date_kind==='미확인')||!validUrl(r.url)||!validDate(r.checked)||!Array.isArray(r.tags)||!r.tags.length||r.tags.some(t=>!nonempty(t,100))||!Array.isArray(r.alternates)||r.alternates.some(a=>!a||!sources.has(a.source)||!validUrl(a.url)))throw Error('발간물 항목 오류');
    ids.add(r.id);
  }
  return c;
}
const norm=s=>String(s??'').normalize('NFKC').toLocaleLowerCase('ko').replace(/\s+/g,' ').trim();
export function filterRecords(records,filters={},saved=new Set()){
  const query=norm(filters.query).split(' ').filter(Boolean);
  return records.filter(r=>{
    const hay=norm([r.title,r.organization,r.kind,...r.tags].join(' '));
    return query.every(t=>hay.includes(t))&&(!filters.org||r.organization===filters.org)&&(!filters.topic||r.tags.includes(filters.topic))&&(!filters.kind||r.kind===filters.kind)&&(!filters.year||(r.date?r.date.slice(0,4):'unknown')===filters.year)&&(!filters.savedOnly||saved.has(r.id));
  }).sort((a,b)=>filters.sort==='title'?a.title.localeCompare(b.title,'ko'):(!a.date&&!b.date?0:!a.date?1:!b.date?-1:filters.sort==='old'?a.date.localeCompare(b.date):b.date.localeCompare(a.date))||a.title.localeCompare(b.title,'ko'));
}
export function topicCounts(records){const m=new Map();for(const r of records)for(const t of new Set(r.tags))m.set(t,(m.get(t)||0)+1);return [...m].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'ko'));}
export function csvCell(v){let s=String(v??'');if(/^\s*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';}
export function exportCsv(records){
 const rows=[['id','organization','title','date','date_kind','kind','topics','source_id','original_url','alternate_urls','checked'],...records.map(r=>[r.id,r.organization,r.title,r.date,r.date_kind,r.kind,r.tags.join('; '),r.source,r.url,r.alternates.map(a=>a.url).join('; '),r.checked])];
 return '\uFEFF'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n');
}
export function bibliography(records){return '# 공개자료 인용목록 (원문 확인 필요)\n\n'+records.map(r=>'- '+r.organization+'. '+r.title+'. '+(r.date? r.date_kind+' '+r.date:'일자 미확인')+'. '+r.url+' (목록 확인 '+r.checked+')').join('\n')+'\n';}
