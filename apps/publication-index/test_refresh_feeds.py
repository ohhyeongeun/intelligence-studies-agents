import unittest
import xml.etree.ElementTree as ET
from datetime import datetime,timezone
from refresh_feeds import parse, normalized_link, item_date, refresh

NOW=datetime(2026,12,30,10,tzinfo=timezone.utc)
def fixture(channel,title,url,day='2026-12-30'):
    return (f'<rss version="2.0"><channel><title>{channel}</title><item>'
            f'<title>{title}</title><link>{url}</link><pubDate>{day}</pubDate>'
            '</item></channel></rss>').encode()
KISA=fixture('연구보고서','공개 정보보호 연구','http://www.kisa.or.kr/201/form?postSeq=101')
PRESS=fixture('보도자료','사이버보안 정책 공개','http://www.kisa.or.kr/402/form?postSeq=102')
MOU=fixture('보도자료','남북회담 문서 공개','https://unikorea.go.kr/web/unikorea/bbs/bbs_0000000000000004/103')
FIX={'kisa-research-rss':KISA,'kisa-press-rss':PRESS,'mou-press-rss':MOU}
class Tests(unittest.TestCase):
    def test_parse(self):
        rows,n=parse('kisa-research-rss',KISA,NOW)
        self.assertEqual(n,1);self.assertEqual(rows[0]['url'],'https://www.kisa.or.kr/201/form?postSeq=101')
        self.assertEqual(rows[0]['date'],'2026-12-30');self.assertEqual(rows[0]['date_kind'],'게시일')
    def test_date(self):
        self.assertEqual(item_date('Wed, 30 Dec 2026 10:32:47 +0900'),'2026-12-30')
        with self.assertRaises(ValueError):item_date('2026-02-29')
    def test_bad_xml(self):
        for body in [b'<html>error</html>',b'<!DOCTYPE x><rss/>',b'x'*512001,fixture('wrong','공개 연구','https://www.kisa.or.kr/201/form?postSeq=101')]:
            with self.assertRaises((ValueError,ET.ParseError)):parse('kisa-research-rss',body,NOW)
    def test_bad_links(self):
        for url in ['https://evil.invalid/201/form?postSeq=101','https://www.kisa.or.kr/402/form?postSeq=101','https://www.kisa.or.kr/201/form?postSeq=1&x=2','javascript:alert(1)']:
            with self.assertRaises(ValueError):normalized_link('kisa-research-rss',url)
    def test_mou_scope(self):
        body=fixture('보도자료','장관 방문 일정','https://unikorea.go.kr/web/unikorea/bbs/bbs_0000000000000004/103')
        self.assertEqual(parse('mou-press-rss',body,NOW),([],1))
    def test_dedup_and_failed_refresh_preserves_good(self):
        a=refresh({'sources':[],'records':[]},NOW,FIX.__getitem__)
        b=refresh(a,NOW,FIX.__getitem__)
        self.assertEqual(len(a['records']),3);self.assertEqual(a['records'],b['records'])
        def failed(_):raise TimeoutError()
        next_day=NOW.replace(day=31)
        c=refresh(b,next_day,failed)
        self.assertEqual(c['records'],b['records'])
        self.assertTrue(all(s['status']=='feed_stale' and s['last_success_at']==a['checked_at'] for s in c['sources']))
    def test_first_failure_is_not_success(self):
        def failed(_):raise TimeoutError()
        a=refresh({'sources':[],'records':[]},NOW,failed)
        self.assertEqual(a['records'],[]);self.assertTrue(all(s['status']=='feed_unavailable' and s['last_success_at'] is None for s in a['sources']))
if __name__=='__main__':unittest.main()
