// 회원가입·로그인 API  (이메일 + 구글)
const express = require('express');
const router = express.Router();
const bcrypt = require("bcrypt");
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const { authLimiter } = require('../middleware/rate-limit'); // 로그인 시도 횟수 제한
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
  const { handle, password, nickname } = req.body;
  // 앞뒤 공백을 지우고 소문자로 맞춤 (Test@A.com 과 test@a.com 을 같게)
  const email = (req.body.email || "").trim().toLowerCase();

  if (!email || !handle || !password || !nickname) {
    return res.status(400).json({ success: false, message: "이메일, 아이디, 비밀번호, 닉네임을 모두 입력해 주세요." });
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

module.exports = router;
