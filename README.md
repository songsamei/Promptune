# Promptune

AI로 만든 음악을 공유하고, 리믹스하고, 함께 만드는 창작자 SNS (풀스택학원 개인 프로젝트)

## 폴더 구성

```
promptune/
├─ server/   Express + Oracle (VS Code 창 하나)
├─ client/   Vite + React + MUI (VS Code 창 하나)
└─ sql/      테이블 만들기·예시 데이터 스크립트 (백업용)
```

GitHub에는 이 `promptune` 폴더 하나를 저장소로 올리고,
작업할 때는 지금처럼 `server`와 `client`를 VS Code 창 두 개로 따로 열면 돼요.

## 처음 설치

Node.js 20.19 이상(또는 22.12 이상)이 필요해요.

```
cd server
npm install

cd ../client
npm install
```

## .env 만들기

두 폴더 모두 `.env.example`을 복사해서 이름을 `.env`로 바꾸고 값을 채워요.
`.env`에는 비밀번호가 들어가서 GitHub에 올라가지 않게 `.gitignore`에 넣어 뒀어요.

**server/.env**

```
DB_ID = "promptune"
DB_PWD = "promptune 계정 비밀번호"
DB_ADDRESS = "localhost/xe"
JWT_KEY = "아무도 모르는 긴 문자열"
HASH_ROUND = 10
```

`DB_ADDRESS`는 SQL Developer의 promptune 접속 정보(호스트/서비스 이름)에 맞춰요.
학원 실습과 같다면 `localhost/xe` 그대로 두면 돼요.

**client/.env**

```
VITE_SERVER_URL=http://localhost:3000
```

## DB 준비

SQL Developer에서 promptune 접속으로 실행해요.

- **처음 만드는 경우:** `sql/promptune_create.sql` → `sql/promptune_sample.sql` 차례로 실행
- **이미 위 두 파일을 실행한 경우:** `sql/promptune_alter_01_handle.sql` 한 번만 실행
  (MEMBER에 @아이디 칸을 넣고, 예시 회원 5명에게 아이디를 붙이고, 직접 만든 테스트 계정은 user6처럼 채워요)

예시 회원들은 비밀번호가 진짜가 아니라서 로그인이 안 돼요. 회원가입으로 새 계정을 만들어 테스트해요.

## 실행

터미널 두 개(VS Code 창 두 개)에서:

```
# server 폴더
nodemon server.js        (또는 npm run dev)

# client 폴더
npm run dev
```

브라우저에서 http://localhost:5173 을 열어요.

## 지금까지 만든 것

**서버 API** (토큰 필요 = 헤더에 `Authorization: Bearer 토큰`)

| 주소 | 하는 일 |
|---|---|
| POST /member/join | 회원가입 (이메일, @아이디, 비밀번호, 닉네임) |
| POST /member/login | 로그인, JWT 토큰 발급 (1시간) |
| GET /member/me | 내 정보 + 팔로워·팔로잉·곡 수, 안 읽은 메시지·알림 수 (토큰 필요) |
| GET /member/recommend | 추천 창작자 3명 (토큰 필요) |
| POST /member/:memberId/follow | 팔로우 / 팔로우 취소 (토큰 필요) |
| GET /post?tab=following 또는 recommend&page=1&size=5 | 홈 피드 게시글 (토큰 필요) |
| POST /post | 글쓰기, 사진 1장까지 (FormData, 토큰 필요) |
| POST /post/:postId/like | 게시글 하트 / 취소 (토큰 필요) |
| GET /song?page=1&size=5 | 최신 곡 목록 (뮤직 화면에 쓸 예정) |
| GET /song/chart | 이번 주 차트 TOP 5 (최근 7일, 30초 이상 들은 재생만) |
| POST /song/:songId/play | 재생 기록 저장 (토큰 필요) |
| GET, POST /song/:songId/like | 곡 하트 상태 확인 / 하트·취소 (토큰 필요) |

재생 수로 세는 조건: 30초 이상 들었고, 내 곡이 아니고, 같은 곡을 10분 안에 이미 센 적이 없을 때.
하트·댓글·재생·리믹스·팔로워 수는 테이블에 저장한 숫자가 아니라 JOIN과 GROUP BY로 그때그때 세요.

**화면** (Figma 메인 페이지 기준)

- 로그인, 회원가입(@아이디 칸 포함)
- 위 바: 로고, 피드·뮤직·리믹스·차트·플레이리스트 탭, 검색창, 다크/라이트 스위치, 알림·메시지, 업로드, 내 프로필
- 왼쪽 메뉴: 홈, 탐색·차트, 리믹스, 플레이리스트, 메시지(안 읽은 수), 알림(점), 아래에 내 프로필과 ⋯ 메뉴(로그아웃)
- 가운데: 팔로잉/추천 탭, 글쓰기(글 + 사진), 게시글 피드(곡·사진·플레이리스트·리포스트·인용), 해시태그, 하트, 무한 스크롤
- 오른쪽: 이번 주 차트 TOP 5, 추천 창작자 팔로우, 사이트 링크
- 아래 플레이어: 이전·재생·다음, 진행 바, 곡 하트, 볼륨. 30초 이상 들으면 재생 기록이 저장돼요.

아직 모양만 있는 것: 검색, 댓글(개수만), 리믹스 버튼, DM 공유, 재생 목록 버튼, 게시글 ⋯ 메뉴.
뮤직·리믹스·차트·플레이리스트·메시지·알림·업로드·내 프로필은 "곧 만들 화면" 안내로 이어져요.

**예시 파일**

`server/uploads/audio`, `server/uploads/cover`, `server/uploads/post`에 예시 곡 6개의 임시 소리 파일(45초짜리 신호음),
커버 그림, 게시글 사진 1장이 있어요. 진짜 파일로 바꿔 넣으면 돼요. 글쓰기로 올린 사진은 `uploads/post`에 저장돼요.
`uploads` 폴더는 GitHub에 올라가지 않게 해 뒀어요.

## 학원 실습 코드와 다른 점

- SQL에 값을 넣을 때 `'${userId}'` 대신 `:email` 같은 **바인드 변수**를 써요. 문자열로 바로 넣으면 SQL 인젝션 공격에 뚫려요.
- `db.js`에 `oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT`를 넣어서, 결과가 바로 `{ TITLE: ..., NICKNAME: ... }` 객체로 나와요. 컬럼 이름을 붙이는 반복 코드가 필요 없어요.
- 모든 API가 실패할 때도 꼭 응답을 보내요 (응답이 없으면 화면이 계속 기다려요).
- 토큰 검사는 `server/auth.js` 하나로 모아서, 로그인이 필요한 주소에 `auth`만 붙이면 돼요.
- npm 패키지 `crypto`, `path`는 Node에 원래 들어 있어서 package.json에서 뺐어요.

## 다음에 만들 것

곡 업로드(multer), 곡 상세(제작 과정·리믹스 계보), 댓글, 내 프로필, 플레이리스트, DM
