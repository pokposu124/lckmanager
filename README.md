# LCK Manager 2027

LCK 팀을 운영하는 웹 기반 멀티플레이 감독 시뮬레이션 게임입니다. 선수단을 구성하고, 챔피언 숙련도와 시너지를 훈련하며, 밴픽과 운영 선택으로 컵·정규시즌·플레이오프를 치릅니다.

## 라이브 게임

https://lck-manager-7kx4.pokposu124.chatgpt.site/

로그인 없이 플레이할 수 있습니다. 게임 방에서 감독 이름과 팀을 선택하고 준비를 완료하면 시작합니다.

## 개발 시작

```bash
npm install
node build.mjs
node server.mjs
```

브라우저에서 `http://localhost:3000`을 엽니다. Node.js 24 기준입니다.

## 검증

```bash
node render-test.mjs
node trade-confirm-test.mjs
node parallel-test.mjs
node test.mjs
```

추가 테스트 파일은 기능별로 저장되어 있습니다. 예를 들어 `draft-test.mjs`, `mastery-test.mjs`, `synergy-test.mjs`, `tactics-test.mjs`, `form-test.mjs`가 있습니다.

## 구조

- `public/index.html` UI 진입점
- `public/*.mjs` 클라이언트 화면과 게임 로직
- `server.mjs` 멀티플레이 서버와 API
- `storage.txt` 기본 저장 데이터
- `reference/` 로스터 참고 자료
- `START_HERE.md` 다음 개발자를 위한 인계 문서
- `LCK_Manager_Guide.md` 수정 가능한 게임 설명서
- `LCK_Manager_Guide.pdf` 배포용 설명서

## 현재 구현된 주요 시스템

- LCK 컵, 정규시즌, 그룹·플레이오프 진행
- 밴픽과 챔피언 숙련도
- 성공 시 포텐셜을 사용하는 숙련도 3~5 훈련, 1~2 훈련 무료
- 선수 1명당 시그니처 챔피언 1개
- 사용자가 만드는 조합 시너지와 최대 +3 보너스
- 최근 선택 통계를 반영한 밴픽 판단
- 전술 상성, 미숙련 챔피언 페널티, 운영 선택
- 선수 폼, 라인 승패 기반 변화, 강팀·약팀 상대 보정
- 이적시장, FA, 샐러리캡, 계약 및 선수단 관리

## 다음 AI에게 전달할 작업 규칙

한국어로 협업합니다. 작업 전 `START_HERE.md`와 이 README를 읽고, 최신 원격 코드와 비교하세요. 운영 DB나 세이브를 초기화하지 마세요. `dist`는 `node build.mjs`로 생성되는 산출물이므로 커밋하지 않습니다. 변경 후 관련 테스트를 실행하고, 게임 규칙을 바꾼 경우 `LCK_Manager_Guide.md`도 함께 갱신하세요.

## 주의

`reference/LCK_2027_Style.xlsx`는 추천 능력치 자료이며 명시적인 요청 없이 게임에 반영하지 않습니다. 라이브 세이브 데이터는 저장소에 포함하지 않습니다.
