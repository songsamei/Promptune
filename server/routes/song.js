const express = require('express');
const router = express.Router();
const auth = require("../middleware/jwt");

let connection;
router.setConnection = (conn) => {
  connection = conn;
};

// 홈 피드 곡 목록  GET /song?page=1&size=10
// 하트 수, 재생 수는 SONG 테이블 숫자 대신 SONG_LIKE, PLAY_HISTORY를 GROUP BY로 세요.
// 무한 스크롤: 화면이 page를 1, 2, 3... 올리며 계속 부르고, hasMore가 false면 멈춰요.
router.get("/", async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const size = Math.min(Math.max(Number(req.query.size) || 10, 1), 30);
  const offset = (page - 1) * size;

  try {
    const result = await connection.execute(
      `SELECT S.SONG_ID, S.TITLE, S.DESCRIPTION, S.AUDIO_URL, S.COVER_URL, S.DURATION_SEC,
              S.MODEL_VERSION, S.PARENT_SONG_ID, S.CREATED_AT,
              P.TITLE AS PARENT_TITLE,
              M.MEMBER_ID, M.NICKNAME, M.PROFILE_IMG,
              G.NAME AS GENRE_NAME,
              T.NAME AS AI_TOOL_NAME,
              NVL(L.LIKE_CNT, 0) AS LIKE_CNT,
              NVL(H.PLAY_CNT, 0) AS PLAY_CNT
         FROM SONG S
         JOIN MEMBER M ON M.MEMBER_ID = S.MEMBER_ID
         LEFT JOIN SONG P ON P.SONG_ID = S.PARENT_SONG_ID
         LEFT JOIN GENRE G ON G.GENRE_ID = S.GENRE_ID
         LEFT JOIN AI_TOOL T ON T.AI_TOOL_ID = S.AI_TOOL_ID
         LEFT JOIN (
              SELECT SONG_ID, COUNT(*) AS LIKE_CNT
                FROM SONG_LIKE
               GROUP BY SONG_ID
         ) L ON L.SONG_ID = S.SONG_ID
         LEFT JOIN (
              SELECT SONG_ID, COUNT(*) AS PLAY_CNT
                FROM PLAY_HISTORY
               WHERE IS_COUNTED = 'Y'
               GROUP BY SONG_ID
         ) H ON H.SONG_ID = S.SONG_ID
        WHERE S.DELETED_AT IS NULL
          AND S.VISIBILITY = 'PUBLIC'
        ORDER BY S.CREATED_AT DESC, S.SONG_ID DESC
        OFFSET :startRow ROWS FETCH NEXT :pageSize ROWS ONLY`,
      { startRow: offset, pageSize: size }  // OFFSET·SIZE는 Oracle 예약어라 바인드 이름으로 못 써요
    );

    res.json({
      success: true,
      list: result.rows,
      page,
      hasMore: result.rows.length === size
    });
  } catch (error) {
    console.error('곡 목록 에러', error);
    res.status(500).json({ success: false, message: "서버 오류가 났어요." });
  }
});

// 이번 주 차트 TOP 5  GET /song/chart
// 최근 7일 동안 IS_COUNTED = 'Y' (30초 이상 들은) 재생만 셉니다.
router.get("/chart", async (req, res) => {
  try {
    const result = await connection.execute(
      `SELECT S.SONG_ID, S.TITLE, S.AUDIO_URL, S.COVER_URL, S.DURATION_SEC,
              M.NICKNAME, COUNT(*) AS PLAY_CNT
         FROM PLAY_HISTORY H
         JOIN SONG S ON S.SONG_ID = H.SONG_ID
         JOIN MEMBER M ON M.MEMBER_ID = S.MEMBER_ID
        WHERE H.IS_COUNTED = 'Y'
          AND H.PLAYED_AT >= SYSDATE - 7
          AND S.DELETED_AT IS NULL
        GROUP BY S.SONG_ID, S.TITLE, S.AUDIO_URL, S.COVER_URL, S.DURATION_SEC, M.NICKNAME
        ORDER BY PLAY_CNT DESC, S.SONG_ID
        FETCH FIRST 5 ROWS ONLY`
    );
    res.json({ success: true, list: result.rows });
  } catch (error) {
    console.error('차트 에러', error);
    res.status(500).json({ success: false, message: "서버 오류가 났어요." });
  }
});

// 재생 기록 남기기  POST /song/:songId/play   (헤더에 토큰 필요)
// body: { listenedSec, source }
// 재생 수로 세는 조건 (IS_COUNTED = 'Y')
//   1) 30초 이상 들었고  2) 내 곡이 아니고  3) 같은 곡을 10분 안에 이미 센 적이 없을 때
router.post("/:songId/play", auth, async (req, res) => {
  const songId = Number(req.params.songId);
  const memberId = req.user.memberId;
  const listenedSec = Math.floor(Number(req.body.listenedSec) || 0);
  const source = req.body.source || "FEED";

  try {
    const songResult = await connection.execute(
      `SELECT MEMBER_ID FROM SONG WHERE SONG_ID = :songId AND DELETED_AT IS NULL`,
      { songId }
    );
    if (songResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: "없는 곡이에요." });
    }
    const isMySong = songResult.rows[0].MEMBER_ID === memberId;

    // 10분 = 10 / (24 * 60) 일
    const recentResult = await connection.execute(
      `SELECT COUNT(*) AS CNT
         FROM PLAY_HISTORY
        WHERE MEMBER_ID = :memberId AND SONG_ID = :songId
          AND IS_COUNTED = 'Y'
          AND PLAYED_AT >= SYSDATE - 10 / (24 * 60)`,
      { memberId, songId }
    );
    const playedRecently = recentResult.rows[0].CNT > 0;

    const isCounted = (listenedSec >= 30 && !isMySong && !playedRecently) ? 'Y' : 'N';

    await connection.execute(
      `INSERT INTO PLAY_HISTORY (MEMBER_ID, SONG_ID, LISTENED_SEC, IS_COUNTED, SOURCE)
       VALUES (:memberId, :songId, :listenedSec, :isCounted, :source)`,
      { memberId, songId, listenedSec, isCounted, source },
      { autoCommit: true }
    );
    res.json({ success: true, counted: isCounted === 'Y' });
  } catch (error) {
    console.error('재생 기록 에러', error);
    res.status(500).json({ success: false, message: "서버 오류가 났어요." });
  }
});

// 곡 하트 상태  GET /song/:songId/like   (헤더에 토큰 필요)  플레이어의 하트에 써요
router.get("/:songId/like", auth, async (req, res) => {
  try {
    const result = await connection.execute(
      `SELECT COUNT(*) AS CNT FROM SONG_LIKE WHERE MEMBER_ID = :memberId AND SONG_ID = :songId`,
      { memberId: req.user.memberId, songId: Number(req.params.songId) }
    );
    res.json({ success: true, liked: result.rows[0].CNT > 0 });
  } catch (error) {
    console.error('곡 하트 상태 에러', error);
    res.status(500).json({ success: false, message: "서버 오류가 났어요." });
  }
});

// 곡 하트 / 하트 취소  POST /song/:songId/like   (헤더에 토큰 필요)
router.post("/:songId/like", auth, async (req, res) => {
  const songId = Number(req.params.songId);
  const memberId = req.user.memberId;

  try {
    const result = await connection.execute(
      `DELETE FROM SONG_LIKE WHERE MEMBER_ID = :memberId AND SONG_ID = :songId`,
      { memberId, songId },
      { autoCommit: true }
    );
    if (result.rowsAffected === 0) {
      await connection.execute(
        `INSERT INTO SONG_LIKE (MEMBER_ID, SONG_ID) VALUES (:memberId, :songId)`,
        { memberId, songId },
        { autoCommit: true }
      );
    }
    res.json({ success: true, liked: result.rowsAffected === 0 });
  } catch (error) {
    console.error('곡 하트 에러', error);
    res.status(500).json({ success: false, message: "서버 오류가 났어요." });
  }
});

module.exports = router;
