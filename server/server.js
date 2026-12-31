require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const db = require("./db");
const authRouter = require("./routes/auth");
const memberRouter = require("./routes/member");
const songRouter = require("./routes/song");
const postRouter = require("./routes/post");
const helmet = require('helmet'); // 보안 헤더를 한 번에 붙여 주는 라이브러리

const app = express();
// 보안 헤더 붙임
// 화면(5173)이 서버(3000)의 사진·음원을 불러와야 해서 그것만 다른 주소에도 허용함
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
}));
// 우리 화면 주소에서 온 요청만 받음 (다른 사이트가 우리 API를 몰래 못 쓰게 막음)
app.use(cors({
  origin: process.env.CLIENT_URL,
}));
// JSON 요청은 1MB까지만 받음 (엄청 큰 데이터를 보내 서버를 멈추게 하는 공격 막음)
app.use(express.json({ limit: '1mb' }));

// 사진·음원을 저장할 폴더가 없으면 만든다
["post", "audio", "cover"].forEach(folder => {
  fs.mkdirSync(path.join(__dirname, "uploads", folder), { recursive: true });
});

// 음원·커버·사진 파일: http://localhost:3000/uploads/audio/sample-1.mp3
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.get("/", async (req, res) => {
  res.send("Promptune server");
});

// 서버 시작
async function startServer() {
  await db.init();
  let connection = await db.getConnection();
  authRouter.setConnection(connection);
  memberRouter.setConnection(connection);
  songRouter.setConnection(connection);
  postRouter.setConnection(connection);

  // 라우팅
  app.use("/auth", authRouter);       // 회원가입, 로그인
  app.use("/member", memberRouter);   // 내 정보, 추천 창작자, 팔로우
  app.use("/post", postRouter);       // 게시글 피드, 글쓰기, 하트
  app.use("/song", songRouter);       // 곡 목록, 차트, 재생 기록, 곡 하트

  app.listen(3000, () => {
    console.log('Server is running on port 3000');
  });
}

startServer().catch((error) => {
  console.error("서버를 시작하지 못했어요. .env의 DB 정보를 확인해 주세요.", error);
  process.exit(1);
});
