const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const oracledb = require('oracledb');
const auth = require("../middleware/jwt");

let connection;
router.setConnection = (conn) => {
  connection = conn;
};

// 게시글 사진 올리기 설정: uploads/post 폴더에 "시간+확장자" 이름으로 저장, 5MB까지, 그림 파일만
const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, path.join(__dirname, "..", "uploads", "post")),
    filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname).toLowerCase()),
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, file.mimetype.startsWith("image/")),
});

// 홈 피드  GET /post?tab=following&page=1&size=5   (헤더에 토큰 필요)
// tab=following : 내가 팔로우한 사람 + 내 글, 최신순
// tab=recommend : 모든 공개 글, 하트 많은 순
// 게시글에 붙은 곡·플레이리스트·인용한 글, 하트·댓글·재생·리믹스 수를 JOIN과 GROUP BY로 한 번에 가져와요.
router.get("/", auth, async (req, res) => {
  const memberId = req.user.memberId;
  const tab = req.query.tab === "recommend" ? "recommend" : "following";
  const page = Math.max(Number(req.query.page) || 1, 1);
  const size = Math.min(Math.max(Number(req.query.size) || 5, 1), 30);

  // 탭에 따라 바뀌는 부분 (사용자 입력이 아니라 정해진 글자라서 이어 붙여도 안전해요)
  const tabWhere = tab === "following"
    ? `AND (P.MEMBER_ID = :memberId
            OR P.MEMBER_ID IN (SELECT FOLLOWING_ID FROM FOLLOW WHERE FOLLOWER_ID = :memberId))`
    : ``;
  const orderBy = tab === "following"
    ? `P.CREATED_AT DESC, P.POST_ID DESC`
    : `LIKE_CNT DESC, P.CREATED_AT DESC, P.POST_ID DESC`;

  try {
    const result = await connection.execute(
      `SELECT P.POST_ID, P.POST_TYPE, P.CONTENT, P.IMAGE_URL, P.CREATED_AT,
              M.MEMBER_ID, M.HANDLE, M.NICKNAME, M.PROFILE_IMG,
              Q.CONTENT AS QUOTE_CONTENT, QM.NICKNAME AS QUOTE_NICKNAME,
              S.SONG_ID, S.TITLE, S.AUDIO_URL, S.COVER_URL, S.DURATION_SEC, S.MODEL_VERSION,
              CASE WHEN S.PROMPT_PUBLIC = 'Y' THEN S.PROMPT END AS PROMPT,
              SM.NICKNAME AS SONG_NICKNAME,
              G.NAME AS GENRE_NAME, T.NAME AS AI_TOOL_NAME,
              PS.SONG_ID AS PARENT_SONG_ID, PS.TITLE AS PARENT_TITLE, PSM.NICKNAME AS PARENT_NICKNAME,
              PL.PLAYLIST_ID, PL.TITLE AS PLAYLIST_TITLE, PL.DESCRIPTION AS PLAYLIST_DESC,
              NVL(PLC.SONG_CNT, 0) AS PLAYLIST_SONG_CNT,
              NVL(LK.LIKE_CNT, 0) AS LIKE_CNT,
              NVL(CM.COMMENT_CNT, 0) AS COMMENT_CNT,
              NVL(PH.PLAY_CNT, 0) AS PLAY_CNT,
              NVL(RX.REMIX_CNT, 0) AS REMIX_CNT,
              CASE WHEN MY.POST_ID IS NULL THEN 'N' ELSE 'Y' END AS LIKED,
              (SELECT LISTAGG(PT.TAG_NAME, ' ') WITHIN GROUP (ORDER BY PT.TAG_NAME)
                 FROM POST_TAG PT WHERE PT.POST_ID = P.POST_ID) AS TAGS
         FROM POST P
         JOIN MEMBER M ON M.MEMBER_ID = P.MEMBER_ID
         -- 리포스트·인용한 원래 글
         LEFT JOIN POST Q ON Q.POST_ID = P.QUOTE_POST_ID AND Q.DELETED_AT IS NULL
         LEFT JOIN MEMBER QM ON QM.MEMBER_ID = Q.MEMBER_ID
         -- 글에 붙은 곡 (리포스트는 원래 글의 곡)
         LEFT JOIN SONG S ON S.SONG_ID = NVL(P.SONG_ID, Q.SONG_ID) AND S.DELETED_AT IS NULL
         LEFT JOIN MEMBER SM ON SM.MEMBER_ID = S.MEMBER_ID
         LEFT JOIN GENRE G ON G.GENRE_ID = S.GENRE_ID
         LEFT JOIN AI_TOOL T ON T.AI_TOOL_ID = S.AI_TOOL_ID
         -- 리믹스라면 원곡
         LEFT JOIN SONG PS ON PS.SONG_ID = S.PARENT_SONG_ID
         LEFT JOIN MEMBER PSM ON PSM.MEMBER_ID = PS.MEMBER_ID
         -- 글에 붙은 플레이리스트와 곡 수
         LEFT JOIN PLAYLIST PL ON PL.PLAYLIST_ID = P.PLAYLIST_ID AND PL.DELETED_AT IS NULL
         LEFT JOIN (SELECT PLAYLIST_ID, COUNT(*) AS SONG_CNT FROM PLAYLIST_SONG GROUP BY PLAYLIST_ID) PLC
                ON PLC.PLAYLIST_ID = PL.PLAYLIST_ID
         -- 숫자들
         LEFT JOIN (SELECT POST_ID, COUNT(*) AS LIKE_CNT FROM POST_LIKE GROUP BY POST_ID) LK
                ON LK.POST_ID = P.POST_ID
         LEFT JOIN (SELECT POST_ID, COUNT(*) AS COMMENT_CNT FROM COMMENTS
                     WHERE POST_ID IS NOT NULL AND DELETED_AT IS NULL GROUP BY POST_ID) CM
                ON CM.POST_ID = P.POST_ID
         LEFT JOIN (SELECT SONG_ID, COUNT(*) AS PLAY_CNT FROM PLAY_HISTORY
                     WHERE IS_COUNTED = 'Y' GROUP BY SONG_ID) PH
                ON PH.SONG_ID = S.SONG_ID
         LEFT JOIN (SELECT PARENT_SONG_ID, COUNT(*) AS REMIX_CNT FROM SONG
                     WHERE PARENT_SONG_ID IS NOT NULL AND DELETED_AT IS NULL GROUP BY PARENT_SONG_ID) RX
                ON RX.PARENT_SONG_ID = S.SONG_ID
         -- 내가 하트를 눌렀는지
         LEFT JOIN POST_LIKE MY ON MY.POST_ID = P.POST_ID AND MY.MEMBER_ID = :memberId
        WHERE P.DELETED_AT IS NULL
          AND P.VISIBILITY = 'PUBLIC'
          ${tabWhere}
        ORDER BY ${orderBy}
        OFFSET :startRow ROWS FETCH NEXT :pageSize ROWS ONLY`,
      { memberId, startRow: (page - 1) * size, pageSize: size }  // OFFSET·SIZE는 Oracle 예약어라 이름을 바꿨어요
    );

    res.json({ success: true, list: result.rows, page, hasMore: result.rows.length === size });
  } catch (error) {
    console.error('피드 에러', error);
    res.status(500).json({ success: false, message: "서버 오류가 났어요." });
  }
});

// 글쓰기  POST /post   (헤더에 토큰 필요, FormData로 보냄)
// content: 글, image: 사진 파일(없어도 됨)
// 글 안의 #태그는 POST_TAG에 따로 저장해요.
router.post("/", auth, upload.single("image"), async (req, res) => {
  const memberId = req.user.memberId;
  const content = (req.body.content || "").trim();
  const imageUrl = req.file ? `/uploads/post/${req.file.filename}` : null;

  if (!content && !imageUrl) {
    return res.status(400).json({ success: false, message: "글이나 사진 중 하나는 있어야 해요." });
  }

  try {
    // RETURNING ... INTO: 방금 만들어진 POST_ID를 돌려받는다
    const result = await connection.execute(
      `INSERT INTO POST (MEMBER_ID, POST_TYPE, CONTENT, IMAGE_URL)
       VALUES (:memberId, 'NORMAL', :content, :imageUrl)
       RETURNING POST_ID INTO :postId`,
      { memberId, content, imageUrl, postId: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER } }
    );
    const postId = result.outBinds.postId[0];

    // "#로파이 #Suno" → ['로파이', 'Suno'] (같은 태그는 한 번만, 10개까지)
    const tags = [...new Set((content.match(/#[^\s#]+/g) || []).map(tag => tag.slice(1, 51)))].slice(0, 10);
    for (const tagName of tags) {
      await connection.execute(
        `INSERT INTO POST_TAG (POST_ID, TAG_NAME) VALUES (:postId, :tagName)`,
        { postId, tagName }
      );
    }

    await connection.commit();   // 글과 태그를 한 번에 저장
    res.json({ success: true, message: "게시했어요!", postId });
  } catch (error) {
    await connection.rollback();
    console.error('글쓰기 에러', error);
    res.status(500).json({ success: false, message: "서버 오류가 났어요." });
  }
});

// 게시글 하트 / 하트 취소  POST /post/:postId/like   (헤더에 토큰 필요)
router.post("/:postId/like", auth, async (req, res) => {
  const postId = Number(req.params.postId);
  const memberId = req.user.memberId;

  try {
    const result = await connection.execute(
      `DELETE FROM POST_LIKE WHERE MEMBER_ID = :memberId AND POST_ID = :postId`,
      { memberId, postId },
      { autoCommit: true }
    );
    if (result.rowsAffected === 0) {
      await connection.execute(
        `INSERT INTO POST_LIKE (MEMBER_ID, POST_ID) VALUES (:memberId, :postId)`,
        { memberId, postId },
        { autoCommit: true }
      );
    }

    const countResult = await connection.execute(
      `SELECT COUNT(*) AS CNT FROM POST_LIKE WHERE POST_ID = :postId`,
      { postId }
    );
    res.json({ success: true, liked: result.rowsAffected === 0, likeCnt: countResult.rows[0].CNT });
  } catch (error) {
    console.error('게시글 하트 에러', error);
    res.status(500).json({ success: false, message: "서버 오류가 났어요." });
  }
});

module.exports = router;
