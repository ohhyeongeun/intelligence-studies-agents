"""Fetch only explicitly documented, public RSS feeds; retain bounded title/link metadata."""
from __future__ import annotations

import argparse
from datetime import date, datetime, timezone, timedelta
from email.utils import parsedate_to_datetime
import hashlib
import json
from pathlib import Path
import re
from urllib.parse import urlsplit, urlunsplit, parse_qs
from urllib.request import Request, HTTPRedirectHandler, build_opener
import xml.etree.ElementTree as ET

KST = timezone(timedelta(hours=9))
MAX_BYTES = 512_000
MAX_RECORDS = 60
RSS_DOC = "https://www.kisa.kr/702"
MOU_DOC = "https://www.unikorea.go.kr/web/unikorea/contents/Information_rss"
SOURCES = {
    'kisa-research-rss': dict(organization='한국인터넷진흥원', name='연구보고서 RSS',
        endpoint='https://kisa.or.kr/rss/201', url=RSS_DOC, channel='연구보고서',
        kind='연구보고서', tags=['사이버·AI','정책']),
    'kisa-press-rss': dict(organization='한국인터넷진흥원', name='보도자료 RSS',
        endpoint='https://kisa.or.kr/rss/402', url=RSS_DOC, channel='보도자료',
        kind='보도자료', tags=['사이버·AI','정책']),
    'mou-press-rss': dict(organization='통일부', name='공개 정책 보도자료 RSS',
        endpoint='https://unikorea.go.kr/web/unikorea/rss/bbs_0000000000000004',
        url=MOU_DOC, channel='보도자료', kind='보도자료', tags=['북한·한반도','정책']),
}
# Public bibliographic policy/research subjects only; exclude meetings and operational incident details.
KISA_POLICY = ('정보보호','개인정보','사이버','보안','인공지능','공급망','디지털','랜섬웨어','블록체인','법제','정책')
MOU_POLICY = ('문서 공개','시행령','법령','기본계획','정책자료','백서','통계','실태조사','연구보고서','정책 발표','공공데이터')
EXCLUDE = ('인사발령','채용','입찰','포상','방문','예방','세밑인사','일정','사망','폭발','공격 방법','무기 사용')
def selected(source: str, title: str) -> bool:
    # KISA's published prevention/defence policy items are appropriate even when titled 예방.
    if source == 'kisa-research-rss':
        return not any(x in title for x in ('공격 방법','무기 사용','사망','폭발','채용','입찰'))
    if source == 'kisa-press-rss':
        return any(x in title for x in KISA_POLICY) and not any(x in title for x in ('채용','입찰','사망','폭발','공격 방법','무기 사용'))
    return any(x in title for x in MOU_POLICY) and not any(x in title for x in EXCLUDE)

def normalized_link(source: str, link: str) -> str:
    u=urlsplit(link.strip())
    if u.scheme not in ('http','https') or u.username or u.password or u.port or u.fragment:
        raise ValueError('invalid item URL')
    if source.startswith('kisa-'):
        section = '201' if source == 'kisa-research-rss' else '402'
        if u.hostname not in ('www.kisa.or.kr','kisa.or.kr') or u.path != f'/{section}/form':
            raise ValueError('unexpected KISA URL')
        query=parse_qs(u.query,strict_parsing=True)
        if set(query)!= {'postSeq'} or len(query['postSeq'])!=1 or not re.fullmatch(r'\d{1,12}',query['postSeq'][0]):
            raise ValueError('invalid KISA ID')
        return urlunsplit(('https','www.kisa.or.kr',u.path,'postSeq='+query['postSeq'][0],''))
    if u.hostname not in ('unikorea.go.kr','www.unikorea.go.kr') or u.query or not re.fullmatch(r'/web/unikorea/bbs/bbs_0000000000000004/\d{1,12}',u.path):
        raise ValueError('unexpected MOU URL')
    return urlunsplit(('https','unikorea.go.kr',u.path,'',''))

def item_date(raw: str) -> str:
    raw=raw.strip()
    if re.fullmatch(r'\d{4}-\d{2}-\d{2}',raw):
        return date.fromisoformat(raw).isoformat()
    d=parsedate_to_datetime(raw)
    if d is None or d.tzinfo is None:
        raise ValueError('missing date zone')
    return d.astimezone(KST).date().isoformat()

def parse(source: str, body: bytes, checked: datetime) -> tuple[list[dict],int]:
    spec=SOURCES[source]
    if len(body)>MAX_BYTES or re.search(br'<!DOCTYPE|<!ENTITY',body,re.I):
        raise ValueError('unsafe or oversized XML')
    root=ET.fromstring(body)
    channel=root.find('channel')
    if root.tag!='rss' or root.get('version')!='2.0' or channel is None or spec['channel'] not in (channel.findtext('title') or ''):
        raise ValueError('unexpected RSS channel')
    rows=[];seen=set();items=channel.findall('item')
    if len(items)>200:
        raise ValueError('unexpected item count')
    for item in items:
        title=' '.join((item.findtext('title') or '').split())
        if not title or len(title)>500 or '<' in title or '>' in title:
            raise ValueError('invalid title')
        url=normalized_link(source,item.findtext('link') or '')
        day=item_date(item.findtext('pubDate') or '')
        if day>checked.astimezone(KST).date().isoformat():
            raise ValueError('publication date in future')
        if not selected(source,title) or url in seen:
            continue
        seen.add(url)
        id='rss-'+hashlib.sha256(url.encode()).hexdigest()[:24]
        rows.append(dict(id=id,source=source,organization=spec['organization'],
            title=title,date=day,date_kind='게시일',kind=spec['kind'],tags=spec['tags'],
            url=url,alternates=[],checked=checked.astimezone(KST).date().isoformat()))
    return rows,len(items)

class FixedRedirect(HTTPRedirectHandler):
    def __init__(self, original):
        self.original=urlsplit(original)
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        u=urlsplit(newurl)
        valid_hosts={'kisa.or.kr','www.kisa.or.kr'} if self.original.hostname=='kisa.or.kr' else {'unikorea.go.kr','www.unikorea.go.kr'}
        if u.scheme!='https' or u.hostname not in valid_hosts or u.path!=self.original.path or u.query or u.username or u.password or u.port:
            raise ValueError('unexpected redirect')
        return super().redirect_request(req,fp,code,msg,headers,newurl)

def fetch(source: str) -> bytes:
    endpoint=SOURCES[source]['endpoint']
    opener=build_opener(FixedRedirect(endpoint))
    req=Request(endpoint,headers={'User-Agent':'PublicPublicationIndex/1.1','Accept':'application/rss+xml,application/xml,text/xml'})
    with opener.open(req,timeout=20) as response:
        if response.status!=200:
            raise ValueError('HTTP not 200')
        return response.read(MAX_BYTES+1)

def prior_state(path: Path) -> dict:
    if not path.exists():
        return {'schema':1,'sources':[],'records':[]}
    data=json.loads(path.read_text())
    if data.get('schema')!=1 or not isinstance(data.get('sources'),list) or not isinstance(data.get('records'),list):
        raise ValueError('invalid prior snapshot')
    ids=set()
    for r in data['records']:
        if r['source'] not in SOURCES or normalized_link(r['source'],r['url'])!=r['url'] or r['id']!='rss-'+hashlib.sha256(r['url'].encode()).hexdigest()[:24] or r['id'] in ids:
            raise ValueError('invalid prior record')
        date.fromisoformat(r['date'])
        ids.add(r['id'])
    return data

def refresh(prior: dict, now: datetime, getter=fetch) -> dict:
    checked=now.astimezone(timezone.utc).isoformat(timespec='seconds').replace('+00:00','Z')
    records=[];sources=[]
    for id,spec in SOURCES.items():
        old=next((s for s in prior['sources'] if s['id']==id),{})
        old_records=[r for r in prior['records'] if r['source']==id]
        attrs=dict(id=id,organization=spec['organization'],name=spec['name'],
            relationship='관련 기관 공식 RSS (공공 정책·연구)',url=spec['url'],
            endpoint=spec['endpoint'],checked=now.astimezone(KST).date().isoformat(),checked_at=checked)
        try:
            fresh,received=parse(id,getter(id),now)
            combined={r['id']:r for r in old_records}
            combined.update({r['id']:r for r in fresh})
            keep=sorted(combined.values(),key=lambda r:(r['date'],r['id']),reverse=True)[:MAX_RECORDS]
            attrs.update(status='feed_ok',last_success_at=checked,received=received,selected=len(fresh),
                note=f'공식 RSS {received}건 응답, 정책·연구 범위 {len(fresh)}건 선택. 기존 항목 포함 최대 {MAX_RECORDS}건 보관.')
        except Exception as e:
            keep=old_records
            attrs.update(status='feed_stale' if old.get('last_success_at') else 'feed_unavailable',
                last_success_at=old.get('last_success_at'),received=None,selected=None,
                note='이번 수집 실패; 마지막 성공 자료 보존. '+type(e).__name__)
        records.extend(keep);sources.append(attrs)
    # Globally deduplicate normalized original URL.
    unique={r['url']:r for r in records}
    return {'schema':1,'checked_at':checked,'sources':sources,
            'records':sorted(unique.values(),key=lambda r:(r['date'],r['id']),reverse=True)}

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--output',type=Path,default=Path(__file__).with_name('feeds.json'))
    args=ap.parse_args()
    data=refresh(prior_state(args.output),datetime.now(timezone.utc))
    tmp=args.output.with_suffix('.tmp')
    tmp.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    tmp.replace(args.output)
    for s in data['sources']:
        print(s['id'],s['status'],s['received'],s['selected'],s['note'])
    print('records',len(data['records']))

if __name__=='__main__':
    main()
