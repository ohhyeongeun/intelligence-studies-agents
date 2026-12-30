# 공개 안보자료 연구 인덱스 / Public Security Publications Index

국가정보학 연구용 독립 한국어 정적 웹앱입니다. NIS 본원 공개 발간자료와 관련 연구기관의 공개 서지 정보를 한곳에서 확인합니다. **국가정보원·관련 기관의 공식 서비스가 아니며 승인이나 후원을 받지 않았습니다.** 원문 내용을 수집·재배포하거나 개인·시설을 추적하지 않습니다.

## 실행 및 검증

```sh
python -m http.server 8080 --directory apps/publication-index
# http://localhost:8080/
node --test apps/publication-index/core.test.mjs
```

[공개 웹앱](https://ohhyeongeun.github.io/apps/publication-index/)

- 제목·기관·주제·종류·연도 검색, 주제별 건수, 날짜 종류(발행/등록) 구분.
- 현재 필터 CSV(UTF-8 BOM), Markdown 인용목록, 읽기목록(localStorage). 서버 전송이나 외부 CDN 없음.
- 출처별 수록 건수, 대체 원문, 수동 갱신/자료실 안내/미수집 상태. 자료 자체의 정확도·공식 입장을 보장하지 않음.
- 발간물은 NIS 목록 18건, INSS 19건, 총 37건. NCSC 연례보고서 2건은 NIS 목록에서 확인, KISA 공동 백서 링크는 동일 국문 백서에 대체 원문으로 연결. 15개 출처 항목에는 독립 수집 미확인 센터와 연구기관도 포함됩니다. 2026-12-30 확인일 기준 선별 목록이지 전수 수집이 아닙니다.

## 검토 후 갱신

1. 각 기관의 공개 발간자료 페이지를 정상 브라우저에서 읽고 제목·날짜·문서 종류·원문 링크를 확인합니다. NIS의 일반 크롤러 제한, 기타 기관 접근 상태/이용 조건을 존중합니다. 공식 RSS 외의 HTML 자동 크롤링과 문서 다운로드는 구현하지 않았습니다.
2. `catalog.json`의 `sources`와 `records`를 편집합니다. 안정적 ID(기존 ID 유지), 공식 HTTPS 허용 도메인, 직접 출처 ID, 제목, 기관, 날짜(미확인 null), 날짜 종류, 자료 유형, 편집자 분류 태그, 링크, 확인일을 기록합니다. 같은 자료의 다른 기관 게시 링크는 `alternates`에 추가합니다. 자료실 안내는 발간물으로 꾸며 넣지 않습니다.
3. 새 항목이 민감한 개별 사건 정보, 비공개 자료, 운영 정보가 아닌 일반 공개 정책·연구·예방 참고문헌인지 확인합니다. 전문, 표, 사진, 긴 인용문, 로고, 개인 식별 정보는 포함하지 않습니다. 원문의 이용 조건 및 권리 확인 전 재배포하지 않습니다.
4. 카탈로그 확인일을 수정하고 `node --test`와 브라우저 검색/export를 확인한 뒤 GitHub 변경사항을 검토합니다.

## 출처 및 한계

- NIS 공식 [발간자료](https://www.nis.go.kr/AF/1_7_7_1.do) 및 분야별 목록. 등록일/발간일을 구분했습니다. 일반 크롤러에 대한 robots.txt 금지 확인으로 자동 수집하지 않습니다.
- INSS [전략보고](https://www.inss.re.kr/publication/bbs/js_list.do), [이슈브리프](https://www.inss.re.kr/publication/bbs/ib_list.do?bbsId=ib), 정세전망 및 학술지 상세 페이지. 첫 페이지 ID·제목·발행일을 현재 공개 목록에서 확인했고 전략보고/이슈브리프 대표 상세 URL 2건 실제 응답을 확인했습니다. 모든 개별 상세 페이지/PDF는 검사하지 않았습니다.
- [NCSC](https://www.ncsc.go.kr/ko/main/main.html) 홈페이지, [NCIC](https://www.nis.go.kr/ID/1_7_5.do)·[TIIC](https://www.nis.go.kr/ID/1_7_4.do) 공식 센터 소개는 자료실 안내입니다. 독립적인 발간목록 확인 전 수집 건수를 부여하지 않았습니다.
- NSR 공식 홈페이지는 재확인 HTTP 503. [NST 전용 기관 소개](https://www.nst.re.kr/eng/contents.do?key=163) HTTP 200, 연구성과 보안상 생략 명시. 기관 소개 링크만 제공. [KISA 백서 상세](https://www.kisa.or.kr/20303/form?lang_type=KO&page=1&postSeq=12006)는 NIS 동일 자료 대체 원문.
- 제목과 날짜를 수록할 뿐 본문 사실검증·법적 효력·정책 평가 또는 전문 검색을 제공하지 않습니다. 주제 태그는 독립 편집 분류입니다. 모든 대응·연구에 앞서 원문 및 원문 내 정확한 기간/정의/출처를 확인하세요.

코드는 저장소 MIT 라이선스, 공공 기관 서지 정보와 원문에 대한 권리는 해당 발간기관에 있습니다.


## v1.1 공식 RSS 자동 갱신

KISA의 [공식 RSS 안내](https://www.kisa.kr/702) 연구보고서(201)·보도자료(402), [통일부 RSS 안내](https://www.unikorea.go.kr/web/unikorea/contents/Information_rss) 보도자료(0004) 3개를 실제 XML 응답으로 검증했습니다. 제목, 게시일, 원문 링크만 저장합니다. 정책·연구 중심으로 선별하며 장관 방문·인사발령 등 일반 일정/인사 등은 통일부 쪽에서 제외합니다. 보도자료는 발간 논문과 구분합니다. 2026-12-30 첫 조회 30건, 선별 20건(10/8/2) 저장. 기존 37개 서지와 별도 스냅샷입니다. 연구보고서 피드 최신 원문은 2025년 게시물로, 응답 시각과 발행/게시일은 다릅니다.

```sh
cd apps/publication-index
python -m unittest test_refresh_feeds.py
node --test core.test.mjs
python refresh_feeds.py # 공식 RSS 3회만 호출
```

자동 갱신은 검증한 고정 RSS endpoint만 매일 확인하고, 마지막 정상 자료 보존·실패/미수집 및 성공/점검 시각을 표시합니다. 원문 HTML/PDF, 개인 정보, 기사 전문 등은 수집하지 않습니다. 출처별 60건 한도 및 원문 URL 중복 제거. 사이트에서 수록 경로(선별 서지/RSS)를 구분해 검색할 수 있습니다. 네트워크 응답 오류 시 기존 성공 자료를 삭제하지 않습니다.

API 상태: 국립외교원 외교안보연구소 공식 [LOD SPARQL 안내](https://opendata.mofa.go.kr/lod/detailDataset.do?graph=http%3A%2F%2Fopendata.mofa.go.kr%2Fmofapub)는 존재하지만 표시된 HTTP/HTTPS 조회 모두 404, 자동 연동 제외. 통일부 [북한 연구자료 API](https://www.data.go.kr/data/15131892/openapi.do?recommendDataYn=Y)는 인증키 필요, 실제 응답 미검증. INSS 학술지 ISSN의 Crossref/OpenAlex 조회 404. 이들은 후보 또는 미수집 상태로 표시하고, 확인되지 않은 API 응답을 만들지 않습니다.

실제 공개 주소의 데이터는 갱신된 검증 스냅샷을 배포한 시점에 반영되며 RSS 원문 자체와 실시간 동기화는 아닙니다.
