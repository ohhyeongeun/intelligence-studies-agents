# 국가정보학 에이전트 10종

국가정보학을 공부하고 연구하는 사람을 위한 한국어 Codex 워크플로입니다. 정보와 민주적 통제, 정보기관 책무성, 공개보고와 정보공개를 주제로 공개자료 읽기부터 세미나 준비까지 연습할 수 있습니다.

## 공개 발간물 연구 인덱스

[공개 웹앱](https://ohhyeongeun.github.io/apps/publication-index/) · [소스 및 검증·갱신 방법](apps/publication-index/README.md). 국가정보원 및 관련 연구기관의 선별 공개 서지 메타데이터를 검색하고 원문·인용목록을 확인합니다. 비공식 독립 프로젝트입니다.

## 시작하기

1. Codex에서 이 저장소 폴더를 작업공간으로 엽니다.
2. 아래 표에서 워크플로를 고른 다음 실습의 요청문을 복사합니다. 저장소 루트에서 첫 실습을 실행하려면 다음처럼 요청합니다.

   > `workflows/05-literature-review`의 `AGENTS.md`와 `실습.md`를 읽고 예제 입력으로 문헌 검토를 실행해 줘.

3. `outputs/05-literature-review/문헌_검토.md`를 열고 실습의 검산 기준과 비교합니다.

실습은 이 저장소에 포함된 가상 자료로 진행할 수 있습니다. Codex가 입력을 읽고 Markdown 또는 CSV를 만듭니다. 발표 구성안은 슬라이드 원고이며, 발표 파일은 별도의 작업으로 제작할 수 있습니다. 실제 공개자료를 조사할 때는 원문 링크나 내려받은 자료를 함께 제공하세요.

## 10가지 워크플로

| 워크플로 | 활용 |
| --- | --- |
| [읽을거리 선별](workflows/01-reading-triage/실습.md) | 국가정보와 민주적 통제 세미나 준비 |
| [세미나 기록](workflows/02-seminar-notes/실습.md) | 수업 토론과 연구모임에서 합의한 일 정리 |
| [공개출처 대장](workflows/03-source-register/실습.md) | 법령·공개보고서·논문 등 연구자료 목록 관리 |
| [공개 통계 분석](workflows/04-disclosure-analysis/실습.md) | 정보공개·감독 관련 집계자료를 비교하고 해석의 한계 기록 |
| [문헌 검토](workflows/05-literature-review/실습.md) | 정보기관 책무성과 공개보고의 관계에 관한 연구 메모 |
| [정책 메모](workflows/06-policy-memo/실습.md) | 정보 거버넌스의 제도 선택지를 한 페이지에서 비교 |
| [발표 구성](workflows/07-seminar-deck/실습.md) | 국가정보학 세미나 발제용 슬라이드 원고와 발표자 노트 |
| [근거·인용 검토](workflows/08-evidence-audit/실습.md) | 수치·인용·단정 표현을 원자료와 대조 |
| [주간 연구 정리](workflows/09-weekly-review/실습.md) | 논문 읽기, 공개자료 검토, 세미나 준비의 진척과 다음 주 과제 정리 |
| [오늘의 연구 브리핑](workflows/10-study-brief/실습.md) | 일정·연구 마감·읽을거리를 한 화면에 요약 |

## 내 연구에 맞추기

- [프로필 예제](profile.example.md)를 같은 폴더의 `profile.local.md`로 복사한 뒤 관심 주제, 시간대, 문서 분량, 인용 방식만 정합니다. 워크플로 실행 시 해당 파일이 있으면 Codex가 읽습니다.
- 실제 자료는 로컬 `inputs/`에 넣고 요청문에서 파일 경로를 지정합니다. 예를 들어 “`inputs/감독보고서.md`를 사용하고 연구 질문은 ‘공개 항목을 어떻게 비교할 수 있는가’로 해 줘”라고 요청할 수 있습니다.
- `inputs/`, `outputs/`, `profile.local.md`는 Git에서 기본으로 무시합니다. 공개용 새 예제는 워크플로의 `sample/`에 가상 자료로 추가합니다.

## GitHub에 공개하기

이 폴더를 저장소의 루트로 사용합니다. GitHub에서 README나 라이선스 자동 생성을 끄고 빈 공개 저장소를 만든 뒤 해당 URL로 연결합니다.

```sh
git init -b main
git add -- .gitattributes .gitignore AGENTS.md LICENSE README.md profile.example.md workflows
git diff --cached --check
git diff --cached --stat
git commit -m "Add Korean intelligence studies workflows"
git remote add origin https://github.com/YOUR-ACCOUNT/intelligence-studies-agents.git
git push -u origin main
```

Git에 이미 초기화된 상태라면 첫 명령을 건너뜁니다. 커밋 작성자 정보는 로컬 Git 설정을 사용합니다. 가상 자료나 워크플로의 개선은 GitHub 이슈 또는 PR로 제안할 수 있습니다.

## 라이선스

[MIT License](LICENSE)
