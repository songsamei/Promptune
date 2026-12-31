// 회원가입·로그인 API  (이메일 + 구글)
const express = require('express');
const router = express.Router();
const bcrypt = require("bcrypt");
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const crypto = require('crypto'); // 랜덤 숫자
const { authLimiter, mailLimiter, checkLimiter } = require('../middleware/rate-limit'); // 시도 횟수 제한
const { sendMail } = require('../utils/mailer'); // 메일 보내기
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

let connection;
router.setConnection = (conn) => {
  connection = conn;
};

// @아이디 규칙: 영문 대소문자, 숫자, _ 로 3~20자
const HANDLE_RULE = /^[A-Za-z0-9_]{3,20}$/;
// 비밀번호 규칙: 8자 이상, 영문과 숫자를 하나씩은 포함
const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;
// 닉네임 규칙: 앞뒤 공백 빼고 1~30자
const NICKNAME_MAX = 15;
// 이메일 모양 규칙: 글자@글자.글자 (공백 없이)
const EMAIL_RULE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;


// 1분 안에 다시 요청했으면 false를 돌려줌
async function sendCode(email, title) {
  const recent = await connection.execute(
    `SELECT COUNT(*) AS CNT FROM EMAIL_VERIFY
      WHERE EMAIL = :email AND CREATED_AT > SYSDATE - 1/1440`,
    { email }
  );
  if (recent.rows[0].CNT > 0) return false;

  const code = crypto.randomInt(0, 1000000).toString().padStart(6, '0');
  const codeHash = await bcrypt.hash(code, 10);

  await connection.execute(
    `MERGE INTO EMAIL_VERIFY v
     USING (SELECT :email AS email FROM dual) s
        ON (v.email = s.email)
      WHEN MATCHED THEN UPDATE SET
           code_hash = :codeHash, expires_at = SYSDATE + 5/1440,
           fail_count = 0, verified_at = NULL, created_at = SYSDATE
      WHEN NOT MATCHED THEN INSERT (email, code_hash, expires_at)
           VALUES (:email, :codeHash, SYSDATE + 5/1440)`,
    { email, codeHash },
    { autoCommit: true }
  );

  await sendMail(
    email,
    `[Promptune] ${title}`,
    `인증번호: ${code}\n\n5분 안에 입력해 주세요.\n직접 요청하지 않았다면 이 메일은 무시해 주세요.`
  );
  return true;
}



// 없는 이메일로 로그인할 때도 비밀번호 비교를 한 번 하려고 만든 가짜 해시
// (비교를 건너뛰면 응답이 빨라져서, 걸린 시간으로 가입 여부를 알아낼 수 있음)
const DUMMY_HASH = bcrypt.hashSync("promptune-dummy-password", 10);

// 로그인 토큰 만드는 부분을 한 곳에 모아둠 (이메일 로그인·구글 로그인 같이 씀)
function makeToken(member) {
  return jwt.sign(
    { memberId: member.MEMBER_ID, handle: member.HANDLE, nickname: member.NICKNAME, role: member.ROLE },
    process.env.JWT_KEY,
    { expiresIn: '1h' }
  );
}

// 회원가입  POST /auth/join
// body: { email, handle, password, nickname }
router.post('/join', authLimiter, async (req, res) => {
  const { handle, password, nickname, emailToken } = req.body;
  // 앞뒤 공백을 지우고 소문자로 맞춤 (Test@A.com 과 test@a.com 을 같게)
  const email = (req.body.email || "").trim().toLowerCase();

  if (!email || !handle || !password || !nickname) {
    return res.status(400).json({ success: false, message: "이메일, 아이디, 비밀번호, 닉네임을 모두 입력해 주세요." });
  }
  // 이메일 인증 토큰 확인
  try {
    const verified = jwt.verify(emailToken, process.env.JWT_KEY);
    if (verified.purpose !== 'email-verify' || verified.email !== email) {
      return res.status(400).json({ success: false, message: "이메일 인증을 먼저 해 주세요." });
    }
  } catch (error) {
    return res.status(400).json({ success: false, message: "이메일 인증 시간이 지났어요. 다시 인증해 주세요." });
  }

  if (!HANDLE_RULE.test(handle)) {
    return res.status(400).json({ success: false, message: "아이디는 영문, 숫자, _ 로 3~20자만 쓸 수 있어요." });
  }
  if (nickname.trim().length === 0 || nickname.trim().length > NICKNAME_MAX) {
    return res.status(400).json({ success: false, message: `닉네임은 1~${NICKNAME_MAX}자로 해 주세요.` });
  }
  if (!PASSWORD_RULE.test(password)) {
    return res.status(400).json({ success: false, message: "비밀번호는 영문과 숫자를 섞어 8자 이상으로 해 주세요." });
  }

  try {
    const hashPwd = await bcrypt.hash(password, Number(process.env.HASH_ROUND));
    // :email 처럼 쓰는 걸 "바인드 변수"라고 함. SQL 인젝션을 막아 줌
    await connection.execute(
      `INSERT INTO MEMBER (EMAIL, HANDLE, PASSWORD, NICKNAME) VALUES (:email, :handle, :hashPwd, :nickname)`,
      { email, handle, hashPwd, nickname: nickname.trim() },
      { autoCommit: true }
    );
    res.json({ success: true, message: "가입을 축하해요! 로그인해 주세요." });
  } catch (error) {
    if (error.errorNum === 1) {
      return res.status(409).json({ success: false, message: "이미 쓰고 있는 이메일, 아이디, 닉네임 중 하나가 있어요." });
    }
    console.error('회원가입 에러', error);
    res.status(500).json({ success: false, message: "서버 오류가 났어요." });
  }
});

router.post('/login', authLimiter, async (req, res) => {
  const email = (req.body.email || "").trim().toLowerCase();
  const password = req.body.password || "";

  // 어느 쪽이 틀렸는지 알려 주지 않음 (가입 여부를 숨기려고)
  const FAIL_MESSAGE = "이메일 또는 비밀번호가 맞지 않아요.";

  if (!email || !password) {
    return res.status(400).json({ success: false, message: "이메일과 비밀번호를 입력해 주세요." });
  }

  try {
    const result = await connection.execute(
      `SELECT MEMBER_ID, EMAIL, HANDLE, PASSWORD, NICKNAME, ROLE, STATUS
         FROM MEMBER
        WHERE EMAIL = :email AND DELETED_AT IS NULL`,
      { email }
    );

    const member = result.rows[0];
    // 회원이 없거나 구글 회원(비밀번호 없음)이어도 가짜 해시와 비교를 한 번 함
    const hash = member && member.PASSWORD ? member.PASSWORD : DUMMY_HASH;
    const match = await bcrypt.compare(password, hash);

    if (!member || !member.PASSWORD || !match) {
      return res.status(401).json({ success: false, message: FAIL_MESSAGE });
    }
    if (member.STATUS !== 'ACTIVE') {
      return res.status(403).json({ success: false, message: "이용이 정지된 계정이에요. 고객센터에 문의해 주세요." });
    }

    res.json({ success: true, message: "로그인 성공!", token: makeToken(member) });
  } catch (error) {
    console.error('로그인 에러', error);
    res.status(500).json({ success: false, message: "서버 오류가 났어요." });
  }
});


router.post('/google', authLimiter, async (req, res) => {
  try {
    // 1) 확인증이 진짜 구글 것인지, 우리 앱용이 맞는지 검사
    const ticket = await googleClient.verifyIdToken({
      idToken: req.body.credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const { sub, email, name, picture, email_verified } = ticket.getPayload();
    if (!email_verified) {
      return res.status(401).json({ success: false, message: "구글 이메일 인증이 안 된 계정이에요." });
    }

    // 2) 이미 구글로 가입한 사람인지 찾기
    const result = await connection.execute(
      `SELECT MEMBER_ID, HANDLE, NICKNAME, ROLE, STATUS
         FROM MEMBER
        WHERE PROVIDER = 'GOOGLE' AND PROVIDER_ID = :sub AND DELETED_AT IS NULL`,
      { sub }
    );
    const member = result.rows[0];

    if (member) {
      if (member.STATUS !== 'ACTIVE') {
        return res.status(403).json({ success: false, message: "이용이 정지된 계정이에요. 고객센터에 문의해 주세요." });
      }
      return res.json({ success: true, message: "로그인 성공!", token: makeToken(member) });
    }

    // 3) 처음 온 사람 → 10분짜리 가입용 토큰 (구글 정보를 담아 둠)
    const signupToken = jwt.sign(
      { sub, email: email.toLowerCase(), picture },
      process.env.JWT_KEY,
      { expiresIn: '10m' }
    );
    res.json({ success: true, needSignup: true, signupToken, suggestName: name });
  } catch (error) {
    console.error('구글 로그인 에러', error);
    res.status(401).json({ success: false, message: "구글 로그인을 확인하지 못했어요. 다시 시도해 주세요." });
  }
});


router.post('/google/join', async (req, res) => {
  const { signupToken, handle, nickname } = req.body;

  let google;
  try {
    google = jwt.verify(signupToken, process.env.JWT_KEY);
  } catch (error) {
    return res.status(401).json({ success: false, message: "시간이 지났어요. 구글 로그인을 다시 눌러 주세요." });
  }
  if (!handle || !nickname) {
    return res.status(400).json({ success: false, message: "아이디와 닉네임을 입력해 주세요." });
  }
  if (!HANDLE_RULE.test(handle)) {
    return res.status(400).json({ success: false, message: "아이디는 영문, 숫자, _ 로 3~20자만 쓸 수 있어요." });
  }
  if (nickname.trim().length === 0 || nickname.trim().length > NICKNAME_MAX) {
    return res.status(400).json({ success: false, message: `닉네임은 1~${NICKNAME_MAX}자로 해 주세요.` });
  }

  try {
    await connection.execute(
      `INSERT INTO MEMBER (EMAIL, HANDLE, NICKNAME, PROFILE_IMG, PROVIDER, PROVIDER_ID)
       VALUES (:email, :handle, :nickname, :picture, 'GOOGLE', :sub)`,
      { email: google.email, handle, nickname: nickname.trim(), picture: google.picture || null, sub: google.sub },
      { autoCommit: true }
    );

    const result = await connection.execute(
      `SELECT MEMBER_ID, HANDLE, NICKNAME, ROLE FROM MEMBER
        WHERE PROVIDER = 'GOOGLE' AND PROVIDER_ID = :sub`,
      { sub: google.sub }
    );
    res.json({ success: true, message: "가입을 축하해요!", token: makeToken(result.rows[0]) });
  } catch (error) {
    // 같은 이메일로 이미 이메일 가입을 했거나, 아이디·닉네임이 겹칠 때
    if (error.errorNum === 1) {
      return res.status(409).json({ success: false, message: "이미 쓰는 아이디나 닉네임이에요. 이 구글 이메일로 이메일 가입을 했다면 이메일로 로그인해 주세요." });
    }
    console.error('구글 가입 에러', error);
    res.status(500).json({ success: false, message: "서버 오류가 났어요." });
  }
});


router.post('/email/send', mailLimiter, async (req, res) => {
  const email = (req.body.email || "").trim().toLowerCase();
  if (!EMAIL_RULE.test(email) || email.length > 100) {
    return res.status(400).json({ success: false, message: "이메일 형식을 확인해 주세요." });
  }

  try {
    // 이미 가입한 이메일이면 보내지 않음
    const exist = await connection.execute(
      `SELECT COUNT(*) AS CNT FROM MEMBER WHERE EMAIL = :email`,
      { email }
    );
    if (exist.rows[0].CNT > 0) {
      return res.status(409).json({ success: false, message: "이미 가입된 이메일이에요." });
    }

    const sent = await sendCode(email, "이메일 인증번호");
    if (!sent) {
      return res.status(429).json({ success: false, message: "1분 뒤에 다시 받을 수 있어요." });
    }
    res.json({ success: true, message: "인증번호를 보냈어요. 메일함을 확인해 주세요." });
  } catch (error) {
    console.error('인증 메일 에러', error);
    res.status(500).json({ success: false, message: "메일을 보내지 못했어요. 잠시 뒤 다시 해 주세요." });
  }
});


router.post('/email/verify', authLimiter, async (req, res) => {
  const email = (req.body.email || "").trim().toLowerCase();
  const code = (req.body.code || "").trim();

  try {
    const result = await connection.execute(
      `SELECT CODE_HASH, FAIL_COUNT,
              CASE WHEN EXPIRES_AT < SYSDATE THEN 'Y' ELSE 'N' END AS EXPIRED
         FROM EMAIL_VERIFY
        WHERE EMAIL = :email`,
      { email }
    );
    const row = result.rows[0];

    if (!row) {
      return res.status(400).json({ success: false, message: "인증번호를 먼저 받아 주세요." });
    }
    if (row.EXPIRED === 'Y') {
      return res.status(400).json({ success: false, message: "시간이 지났어요. 인증번호를 다시 받아 주세요." });
    }
    // 5번 틀리면 이 번호는 더 못 씀 (6자리를 하나씩 다 넣어 보는 공격 막음)
    if (row.FAIL_COUNT >= 5) {
      return res.status(429).json({ success: false, message: "5번 틀렸어요. 인증번호를 다시 받아 주세요." });
    }

    const match = await bcrypt.compare(code, row.CODE_HASH);
    if (!match) {
      // 틀린 횟수 +1 저장함
      await connection.execute(
        `UPDATE EMAIL_VERIFY SET FAIL_COUNT = FAIL_COUNT + 1 WHERE EMAIL = :email`,
        { email },
        { autoCommit: true }
      );
      const left = 5 - (row.FAIL_COUNT + 1);
      return res.status(400).json({ success: false, message: `인증번호가 맞지 않아요. (남은 횟수 ${left}번)` });
    }

    // 맞으면 인증 시간 기록함
    await connection.execute(
      `UPDATE EMAIL_VERIFY SET VERIFIED_AT = SYSDATE WHERE EMAIL = :email`,
      { email },
      { autoCommit: true }
    );

    // 가입할 때 같이 보낼 30분짜리 인증 토큰 (어떤 이메일을 인증했는지 담음)
    const emailToken = jwt.sign(
      { email, purpose: 'email-verify' },
      process.env.JWT_KEY,
      { expiresIn: '30m' }
    );
    res.json({ success: true, message: "이메일 인증이 끝났어요!", emailToken });
  } catch (error) {
    console.error('인증번호 확인 에러', error);
    res.status(500).json({ success: false, message: "서버 오류가 났어요." });
  }
});

// 비밀번호찾기 번호 보내기
router.post('/password/send', mailLimiter, async (req, res) => {
  const email = (req.body.email || "").trim().toLowerCase();
  const answer = { success: true, message: "가입된 이메일이면 인증번호를 보냈어요. 메일함을 확인해 주세요." };

  if (!EMAIL_RULE.test(email) || email.length > 100) {
    return res.status(400).json({ success: false, message: "이메일 형식을 확인해 주세요." });
  }

  try {
    // 이메일 회원이고, 탈퇴 안 한 사람한테만 실제로 보냄 (구글 회원은 비밀번호가 없음)
    const result = await connection.execute(
      `SELECT COUNT(*) AS CNT FROM MEMBER
        WHERE EMAIL = :email AND PROVIDER = 'LOCAL' AND DELETED_AT IS NULL`,
      { email }
    );
    if (result.rows[0].CNT > 0) {
      const sent = await sendCode(email, "비밀번호 재설정 인증번호");
      if (!sent) console.log('비밀번호 찾기: 1분 안에 다시 요청해서 안 보냈음', email);
    } else {
      console.log('비밀번호 찾기: 이메일 회원이 아니라서 안 보냈음', email);
    }
    res.json(answer);
  } catch (error) {
    console.error('비밀번호 찾기 메일 에러', error);
    res.status(500).json({ success: false, message: "메일을 보내지 못했어요. 잠시 뒤 다시 해 주세요." });
  }
});

// 비밀번호 재설정
router.post('/password/reset', authLimiter, async (req, res) => {
  const email = (req.body.email || "").trim().toLowerCase();
  const code = (req.body.code || "").trim();
  const newPassword = req.body.newPassword || "";

  if (!PASSWORD_RULE.test(newPassword)) {
    return res.status(400).json({ success: false, message: "비밀번호는 영문과 숫자를 섞어 8자 이상으로 해 주세요." });
  }

  try {
    const result = await connection.execute(
      `SELECT CODE_HASH, FAIL_COUNT,
              CASE WHEN EXPIRES_AT < SYSDATE THEN 'Y' ELSE 'N' END AS EXPIRED
         FROM EMAIL_VERIFY
        WHERE EMAIL = :email`,
      { email }
    );
    const row = result.rows[0];

    // 번호가 없거나, 시간이 지났거나, 5번 틀렸으면 막음
    if (!row || row.EXPIRED === 'Y') {
      return res.status(400).json({ success: false, message: "인증번호를 다시 받아 주세요." });
    }
    if (row.FAIL_COUNT >= 5) {
      return res.status(429).json({ success: false, message: "5번 틀렸어요. 인증번호를 다시 받아 주세요." });
    }

    const match = await bcrypt.compare(code, row.CODE_HASH);
    if (!match) {
      await connection.execute(
        `UPDATE EMAIL_VERIFY SET FAIL_COUNT = FAIL_COUNT + 1 WHERE EMAIL = :email`,
        { email },
        { autoCommit: true }
      );
      const left = 5 - (row.FAIL_COUNT + 1);
      return res.status(400).json({ success: false, message: `인증번호가 맞지 않아요. (남은 횟수 ${left}번)` });
    }

    const hashPwd = await bcrypt.hash(newPassword, Number(process.env.HASH_ROUND));
    await connection.execute(
      `UPDATE MEMBER SET PASSWORD = :hashPwd, UPDATED_AT = SYSDATE
        WHERE EMAIL = :email AND PROVIDER = 'LOCAL' AND DELETED_AT IS NULL`,
      { hashPwd, email }
    );

    await connection.execute(
      `DELETE FROM EMAIL_VERIFY WHERE EMAIL = :email`,
      { email },
      { autoCommit: true }
    );
    res.json({ success: true, message: "비밀번호를 바꿨어요. 새 비밀번호로 로그인해 주세요." });
  } catch (error) {
    console.error('비밀번호 재설정 에러', error);
    res.status(500).json({ success: false, message: "서버 오류가 났어요." });
  }
});

// 아이디·닉네임 중복 확인
// 이메일은 확인 안 해 줌 (가입 여부를 숨기려고)
router.get('/check', checkLimiter, async (req, res) => {
  const type = req.query.type;
  const value = (req.query.value || "").trim();

  let sql;
  if (type === 'handle') {
    sql = `SELECT COUNT(*) AS CNT FROM MEMBER WHERE LOWER(HANDLE) = LOWER(:value)`;
  } else if (type === 'nickname') {
    sql = `SELECT COUNT(*) AS CNT FROM MEMBER WHERE NICKNAME = :value`;
  } else {
    return res.status(400).json({ success: false, message: "확인할 수 없는 항목이에요." });
  }
  if (!value) {
    return res.status(400).json({ success: false, message: "값을 입력해 주세요." });
  }

  try {
    const result = await connection.execute(sql, { value });
    res.json({ success: true, available: result.rows[0].CNT === 0 });
  } catch (error) {
    console.error('중복 확인 에러', error);
    res.status(500).json({ success: false, message: "서버 오류가 났어요." });
  }
});



module.exports = router;
