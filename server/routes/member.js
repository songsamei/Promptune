// 회원 정보 API: 내 정보, 추천 창작자, 팔로우
// (회원가입·로그인은 routes/auth.js)
const express = require('express');
const router = express.Router();
const auth = require("../middleware/jwt");

let connection;
router.setConnection = (conn) => {
  connection = conn;
};

// 내 정보  GET /member/me   (헤더에 토큰 필요)
// 팔로워·팔로잉·곡 수, 안 읽은 메시지·알림 수는 따로 저장하지 않고 그때그때 COUNT 해요.
router.get('/me', auth, async (req, res) => {
  try {
    const result = await connection.execute(
      `SELECT M.MEMBER_ID, M.EMAIL, M.HANDLE, M.NICKNAME, M.PROFILE_IMG, M.BIO, M.ROLE, M.CREATED_AT,
              (SELECT COUNT(*) FROM FOLLOW F WHERE F.FOLLOWING_ID = M.MEMBER_ID) AS FOLLOWER_CNT,
              (SELECT COUNT(*) FROM FOLLOW F WHERE F.FOLLOWER_ID = M.MEMBER_ID) AS FOLLOWING_CNT,
              (SELECT COUNT(*) FROM SONG S WHERE S.MEMBER_ID = M.MEMBER_ID AND S.DELETED_AT IS NULL) AS SONG_CNT,
              (SELECT COUNT(*)
                 FROM CHAT_MEMBER CM
                 JOIN CHAT_MESSAGE CMSG ON CMSG.ROOM_ID = CM.ROOM_ID
                WHERE CM.MEMBER_ID = M.MEMBER_ID AND CM.LEFT_AT IS NULL
                  AND CMSG.MESSAGE_ID > NVL(CM.LAST_READ_MESSAGE_ID, 0)
                  AND NVL(CMSG.SENDER_ID, 0) <> M.MEMBER_ID
                  AND CMSG.DELETED_AT IS NULL) AS UNREAD_MSG_CNT,
              (SELECT COUNT(*) FROM NOTIFICATION N WHERE N.RECEIVER_ID = M.MEMBER_ID AND N.IS_READ = 'N') AS UNREAD_NOTI_CNT
         FROM MEMBER M
        WHERE M.MEMBER_ID = :memberId`,
      { memberId: req.user.memberId }
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: "회원 정보를 찾을 수 없어요." });
    }
    res.json({ success: true, info: result.rows[0] });
  } catch (error) {
    console.error('내 정보 에러', error);
    res.status(500).json({ success: false, message: "서버 오류가 났어요." });
  }
});

// 추천 창작자  GET /member/recommend   (헤더에 토큰 필요)
// 곡을 올린 사람 중에서 나와 내가 이미 팔로우한 사람을 빼고, 팔로워가 많은 순서로 3명
// GENRES: 그 사람이 올린 곡의 장르를 "로파이·EDM" 처럼 이어 붙인 글자
router.get('/recommend', auth, async (req, res) => {
  try {
    const result = await connection.execute(
      `SELECT M.MEMBER_ID, M.HANDLE, M.NICKNAME, M.PROFILE_IMG,
              (SELECT COUNT(*) FROM FOLLOW F WHERE F.FOLLOWING_ID = M.MEMBER_ID) AS FOLLOWER_CNT,
              (SELECT LISTAGG(G.NAME, '·') WITHIN GROUP (ORDER BY G.NAME)
                 FROM GENRE G
                WHERE G.GENRE_ID IN (SELECT S.GENRE_ID FROM SONG S
                                      WHERE S.MEMBER_ID = M.MEMBER_ID AND S.DELETED_AT IS NULL)) AS GENRES
         FROM MEMBER M
        WHERE M.MEMBER_ID <> :memberId
          AND M.ROLE = 'USER'
          AND M.DELETED_AT IS NULL
          AND M.MEMBER_ID NOT IN (SELECT FOLLOWING_ID FROM FOLLOW WHERE FOLLOWER_ID = :memberId)
          AND EXISTS (SELECT 1 FROM SONG S WHERE S.MEMBER_ID = M.MEMBER_ID AND S.DELETED_AT IS NULL)
        ORDER BY FOLLOWER_CNT DESC, M.MEMBER_ID
        FETCH FIRST 3 ROWS ONLY`,
      { memberId: req.user.memberId }
    );
    res.json({ success: true, list: result.rows });
  } catch (error) {
    console.error('추천 창작자 에러', error);
    res.status(500).json({ success: false, message: "서버 오류가 났어요." });
  }
});

// 팔로우 / 팔로우 취소  POST /member/:memberId/follow   (헤더에 토큰 필요)
// 이미 팔로우했으면 취소, 아니면 팔로우 (버튼 하나로 왔다 갔다)
router.post('/:memberId/follow', auth, async (req, res) => {
  const followingId = Number(req.params.memberId);
  const followerId = req.user.memberId;

  if (followingId === followerId) {
    return res.status(400).json({ success: false, message: "나 자신은 팔로우할 수 없어요." });
  }

  try {
    const result = await connection.execute(
      `DELETE FROM FOLLOW WHERE FOLLOWER_ID = :followerId AND FOLLOWING_ID = :followingId`,
      { followerId, followingId },
      { autoCommit: true }
    );

    // 지운 줄이 없으면 팔로우한 적이 없던 것 → 새로 팔로우
    if (result.rowsAffected === 0) {
      await connection.execute(
        `INSERT INTO FOLLOW (FOLLOWER_ID, FOLLOWING_ID) VALUES (:followerId, :followingId)`,
        { followerId, followingId },
        { autoCommit: true }
      );
      return res.json({ success: true, following: true });
    }
    res.json({ success: true, following: false });
  } catch (error) {
    // ORA-02291: FK 위반 (없는 회원 번호)
    if (error.errorNum === 2291) {
      return res.status(404).json({ success: false, message: "없는 회원이에요." });
    }
    console.error('팔로우 에러', error);
    res.status(500).json({ success: false, message: "서버 오류가 났어요." });
  }
});

module.exports = router;
