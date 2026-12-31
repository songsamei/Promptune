const express = require('express');
const router = express.Router();
const auth = require("../middleware/jwt");
const bcrypt = require("bcrypt");
const { authLimiter } = require('../middleware/rate-limit');
const { autoCommit } = require('oracledb');

let connection;
router.setConnection = (conn) => {
  connection = conn;
};

router.get('/me', auth, async (req, res) => {
  try {
    const result = await connection.execute(
      `SELECT M.MEMBER_ID, M.EMAIL, M.HANDLE, M.NICKNAME, M.PROFILE_IMG, M.BIO, M.ROLE, M.CREATED_AT,
              M.EMAIL_PUBLIC, M.EMAIL_NOTIFY, M.PROVIDER,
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


router.put('/me', auth, async (req, res) => {
  const nickname = (req.body.nickname || "").trim();
  const bio = (req.body.bio || "").trim();
  const { emailPublic, emailNotify } = req.body;

  // 서버에서도 한 번 더 검사함 (화면은 우회할 수 있어서)
  if (nickname.length === 0 || nickname.length > 15) {
    return res.status(400).json({ success: false, message: "닉네임은 1~15자로 해 주세요." });
  }
  if (bio.length > 150) {
    return res.status(400).json({ success: false, message: "소개글은 150자까지 쓸 수 있어요." });
  }
  if (!['Y', 'N'].includes(emailPublic) || !['Y', 'N'].includes(emailNotify)) {
    return res.status(400).json({ success: false, message: "설정 값이 올바르지 않아요." });
  }

  try {
    await connection.execute(
      `UPDATE MEMBER
          SET NICKNAME = :nickname, BIO = :bio,
              EMAIL_PUBLIC = :emailPublic, EMAIL_NOTIFY = :emailNotify,
              UPDATED_AT = SYSDATE
        WHERE MEMBER_ID = :memberId`,
      // 바꿀 회원 번호는 body가 아니라 토큰에서 꺼냄 (남의 정보를 못 바꾸게)
      { nickname, bio: bio || null, emailPublic, emailNotify, memberId: req.user.memberId },
      { autoCommit: true }
    );
    res.json({ success: true, message: "프로필을 저장했어요." });
  } catch (error) {
    // 닉네임이 다른 사람과 겹칠 때 (UNIQUE 제약)
    if (error.errorNum === 1) {
      return res.status(409).json({ success: false, message: "이미 쓰는 닉네임이에요." });
    }
    console.error('프로필 수정 에러', error);
    res.status(500).json({ success: false, message: "서버 오류가 났어요." });
  }
});

router.delete('/me', auth, authLimiter, async (req, res) => {
  const memberId = req.user.memberId;

  try {
    const result = await connection.execute(
      `
      SELECT PASSWORD, PROVIDER FROM MEMBER WHERE MEMBER_ID =
      :memberId AND DELETED_AT IS NULL`, { memberId }
    );
    const member = result.rows[0];
    if (!member) {
      return res.status(404).json({
        success: false,
        message: "회원 정보를 찾을 수 없어요."
      });
    }
    if (member.PROVIDER === 'LOCAL') {
      const match = await bcrypt.compare(req.body.password || "", member.PASSWORD || "");
      if (!match) {
        return res.status(401).json({
          success: false,
          message: "비밀번호가 맞지 않아요."
        });
      }
    } else if (req.body.confirmText !== '탈퇴') {
      return res.status(400).json({
        success: false,
        message: "확인 칸에 '탈퇴'라고 입력해 주세요."
      });
    }

    // 개인정보 지우고 탈퇴표시 (같은 이멜아디로 가입할수있게바꿔둠)
    await connection.execute(
      `
      UPDATE MEMBER
      SET EMAIL = 'deleted_' || MEMBER_ID || '@deleted.local',
      HANDLE = 'deleted_' || MEMBER_ID,
      NICKNAME = '탈퇴회원' || MEMBER_ID,
      PASSWORD = NULL, PROVIDER_ID = NULL,
      PROFILE_IMG = NULL, BIO = NULL,
      DELETED_AT = SYSDATE
      WHERE MEMBER_ID = :memberId
      `,
      { memberId },
      { autoCommit: true }
    );
    res.json({
      success: true,
      message: "탈퇴 되었습니다. 그동안 고마웠어요."
    })
  } catch (error) {
    console.error('회원탈퇴 에러', error);
    res.status(500).json({
      success: false,
      message: "서버 오류가 났어요."
    });
  }
});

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
