import {validate,combineCatalog,filterRecords,topicCounts,exportCsv,bibliography} from './core.mjs';
const $=id=>document.getElementById(id), E=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
let catalog=null,selected=[],saved=new Set();
const KEY='public-research-index.saved.v1';
try{const found=JSON.parse(localStorage.getItem(KEY)||'[]');if(Array.isArray(found))saved=new Set(found.filter(v=>typeof v==='string'));}catch{}
const link=(text,url)=>{const a=E('a',text);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a};
function persist(){try{localStorage.setItem(KEY,JSON.stringify([...saved]));return true;}catch{return false;}}
function download(data,name,type){const url=URL.createObjectURL(new Blob([data],{type})),a=E('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function option(id,values){for(const [v,label] of values){const o=E('option',label);o.value=v;$(id).append(o);}}
function values(items){return [...new Set(items)].sort((a,b)=>a.localeCompare(b,'ko')).map(x=>[x,x]);}
function filters(){return {query:$('query').value,org:$('org').value,topic:$('topic').value,kind:$('kind').value,year:$('year').value,sort:$('sort').value,origin:$('origin').value,savedOnly:$('savedOnly').checked};}
function render(){
 selected=filterRecords(catalog.records,filters(),saved);
 $('savedCount').textContent=String(catalog.records.filter(r=>saved.has(r.id)).length);
 $('count').textContent=selected.length+'건 / '+catalog.records.length+'건 · 날짜 미확인은 마지막에 표시';
 $('csv').disabled=$('bib').disabled=!selected.length;
 $('topics').replaceChildren(...topicCounts(selected).map(([t,n])=>E('span',t+' '+n+'건','chip')));
 $('results').replaceChildren();
 if(!selected.length){$('results').append(E('p','조건과 일치하는 자료가 없습니다.','muted'));return;}
 const frag=document.createDocumentFragment();
 for(const r of selected){
   const s=catalog.sources.find(x=>x.id===r.source),article=E('article',undefined,'record');
   article.append(E('span',r.kind+(r.id.startsWith('rss-')?(s.status==='feed_stale'?' · RSS 이전 자료':' · RSS'):' · 선별'),'badge'),E('p',r.organization+' · '+(r.date?r.date_kind+' '+r.date:'날짜 미확인'),'meta'),E('h3',r.title));
   article.append(E('p',r.tags.join(' · '),'meta'),E('p','출처: '+s.organization+' / '+s.name,'meta'));
   const bottom=E('div',undefined,'bottom');bottom.append(link('공식 원문/목록 ↗',r.url));
   for(const a of r.alternates)bottom.append(link(catalog.sources.find(x=>x.id===a.source).organization+' 원문 ↗',a.url));
   const btn=E('button',saved.has(r.id)?'✓ 읽기목록':'＋ 읽기목록');btn.type='button';btn.setAttribute('aria-pressed',String(saved.has(r.id)));
   btn.addEventListener('click',()=>{if(saved.has(r.id))saved.delete(r.id);else saved.add(r.id);if(!persist())$('status').textContent='저장 공간 제한: 현재 탭에서만 읽기목록을 유지합니다.';render();});bottom.append(btn);article.append(bottom);frag.append(article);
 }
 $('results').append(frag);
}
function renderSources(){
 const labels={manual:'서지 확인·수동 갱신',directory:'자료실 안내·목록 미확인',unavailable:'접속 실패·미수집',feed_ok:'공식 RSS 정상',feed_stale:'RSS 실패·이전 자료',feed_unavailable:'RSS 실패·미수집'};
 for(const s of catalog.sources){
  const card=E('article',undefined,'source');card.append(E('span',labels[s.status],['manual','feed_ok'].includes(s.status)?'badge ok':'badge'),E('h3',s.organization+' · '+s.name),E('p',s.relationship,'meta'),E('p',s.note),E('p','확인일 '+s.checked+' · 직접 수록 '+catalog.records.filter(r=>r.source===s.id).length+'건 · 대체 원문 '+catalog.records.filter(r=>r.alternates.some(a=>a.source===s.id)).length+'건','meta'),link('공식 출처 열기 ↗',s.url));if(s.endpoint){card.append(E('p','마지막 성공: '+(s.last_success_at||'없음'),'meta'),link('RSS 주소 ↗',s.endpoint));}$('sources').append(card);
 }
}
try{
 const response=await fetch('./catalog.json',{cache:'no-cache'});if(!response.ok)throw Error('HTTP '+response.status);
 catalog=validate(await response.json());$('status').textContent='선별 목록 확인일 '+catalog.checked+' · '+catalog.scope;
 try{const f=await fetch('./feeds.json',{cache:'no-cache'});if(!f.ok)throw Error('HTTP '+f.status);const snapshot=await f.json();catalog=combineCatalog(catalog,snapshot);const ok=snapshot.sources.filter(s=>s.status==='feed_ok').length;const timestamp=new Date(snapshot.checked_at);const age=Date.now()-timestamp.getTime();const status=age>48*3600000?' · 48시간 이상 경과, 갱신 확인 필요':'';$('feedStatus').textContent='공식 RSS '+ok+'/'+snapshot.sources.length+' 정상 · '+snapshot.records.length+'건 보관 · 마지막 점검 '+timestamp.toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})+' KST'+status+' · 기관 게시일 기준, 본문 수집 없음.';}catch(e){$('feedStatus').textContent='RSS 스냅샷을 열 수 없습니다. 선별 목록만 표시합니다.';}
 $('total').textContent=String(catalog.records.length);$('sourceCount').textContent=String(catalog.sources.length);
 option('org',values(catalog.records.map(r=>r.organization)));option('topic',values(catalog.records.flatMap(r=>r.tags)));option('kind',values(catalog.records.map(r=>r.kind)));
 option('year',[...new Set(catalog.records.filter(r=>r.date).map(r=>r.date.slice(0,4)))].sort().reverse().map(y=>[y,y]));if(catalog.records.some(r=>!r.date))option('year',[['unknown','미확인']]);
 for(const id of ['org','topic','kind','year','sort','origin','savedOnly'])$(id).addEventListener('change',render);
 $('query').addEventListener('input',render);
 $('reset').addEventListener('click',()=>{for(const id of ['query','org','topic','kind','year','origin'])$(id).value='';$('sort').value='date';$('savedOnly').checked=false;render()});
 $('csv').addEventListener('click',()=>download(exportCsv(selected),'publications-'+catalog.checked+'.csv','text/csv;charset=utf-8'));
 $('bib').addEventListener('click',()=>download(bibliography(selected),'citations-'+catalog.checked+'.md','text/markdown;charset=utf-8'));
 renderSources();render();$('workspace').hidden=false;
}catch(e){$('status').textContent='자료를 불러오지 못했습니다. 새로고침하거나 GitHub 공개 자료를 확인해 주세요. ('+e.message+')';}
try{const t=localStorage.getItem('ohg-theme');if(['light','dark'].includes(t))document.documentElement.dataset.theme=t;}catch{}
$('theme').addEventListener('click',()=>{const next=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=next;try{localStorage.setItem('ohg-theme',next);}catch{}});
