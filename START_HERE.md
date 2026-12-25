# LCK MANAGER 개발 인계
배포 기준 352fddd. 한국어로 협업합니다. Node.js 24에서 프로젝트 루트에서 node build.mjs 실행 후 node render-test.mjs, node trade-confirm-test.mjs, node parallel-test.mjs, node test.mjs로 검증합니다.
클라이언트는 public/index.html과 public/*.mjs, 서버는 server.mjs 및 storage.txt를 수정합니다. dist는 빌드 산출물입니다. 로컬 서버 테스트는 소스 복사본에서 public 폴더 내용과 server.mjs를 같은 디렉터리에 두고 node server.mjs로 실행합니다.
Sites 배포는 별도 권한이 필요합니다. 배포 전에 최신 원격 코드와 비교하고 운영 DB는 초기화하지 마세요.
reference/LCK_2027_Style.xlsx는 아직 게임에 적용하지 않은 50명 추천 능력치입니다. 명시적 요청 전에는 반영하지 마세요. 다른 엑셀은 2027시즌 13경기 시점과 기본 선수단 비교용입니다. 라이브 세이브는 포함하지 않습니다.
