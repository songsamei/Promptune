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

const app = express();
app.use(cors());
app.use(express.json());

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

  // 라우팅 (기능별로 파일을 나눴어요)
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
