// 회원가입·로그인 API  (구글 로그인도 나중에 여기에 들어가요)
// 토큰 검사(로그인했는지 확인)는 middleware/jwt.js
const express = require('express');
const router = express.Router();
const bcrypt = require("bcrypt");
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// 로그인 토큰 만드는 부분을 한 곳에 모아 둬요 (이메일 로그인·구글 로그인 같이 씀)
function makeToken(member) {
  return jwt.sign(
    { memberId: member.MEMBER_ID, handle: member.HANDLE, nickname: member.NICKNAME, role: member.ROLE },
    process.env.JWT_KEY,
    { expiresIn: '1h' }
  );
}

let connection;
router.setConnection = (conn) => {
  connection = conn;
};

// @아이디 규칙: 영문 소문자, 숫자, _ 로 3~20자 (DB의 CHECK 제약과 같음)
const HANDLE_RULE = /^[a-z0-9_]{3,20}$/;
// 비밀번호 규칙: 8자 이상, 영문과 숫자를 하나씩은 포함
const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

// 없는 이메일로 로그인할 때도 비밀번호 비교를 한 번 하려고 만든 가짜 해시
// (비교를 건너뛰면 응답이 빨라져서, 걸린 시간으로 가입 여부를 알아낼 수 있어요)
const DUMMY_HASH = bcrypt.hashSync("promptune-dummy-password", 10);

// 회원가입  POST /auth/join
// body: { email, handle, password, nickname }
router.post('/join', async (req, res) => {
  const { handle, password, nickname } = req.body;
  // 앞뒤 공백을 지우고 소문자로 맞춰요 (Test@A.com 과 test@a.com 을 같게)
  const email = (req.body.email || "").trim().toLowerCase();

  if (!email || !handle || !password || !nickname) {
    return res.status(400).json({ success: false, message: "이메일, 아이디, 비밀번호, 닉네임을 모두 입력해 주세요." });
  }
  if (!HANDLE_RULE.test(handle)) {
    return res.status(400).json({ success: false, message: "아이디는 영문 소문자, 숫자, _ 로 3~20자만 쓸 수 있어요." });
  }
  if (!PASSWORD_RULE.test(password)) {
    return res.status(400).json({ success: false, message: "비밀번호는 영문과 숫자를 섞어 8자 이상으로 해 주세요." });
  }

  try {
    // 비밀번호는 bcrypt로 해시(암호화)해서 저장해요. 원래 비밀번호는 DB에 남지 않아요.
    const hashPwd = await bcrypt.hash(password, Number(process.env.HASH_ROUND));
    // :email 처럼 쓰는 걸 "바인드 변수"라고 해요.
    // `${email}` 로 문자열에 바로 넣으면 SQL 인젝션 공격에 뚫리니 꼭 이렇게 씁니다.
    await connection.execute(
      `INSERT INTO MEMBER (EMAIL, HANDLE, PASSWORD, NICKNAME) VALUES (:email, :handle, :hashPwd, :nickname)`,
      { email, handle, hashPwd, nickname: nickname.trim() },
      { autoCommit: true }
    );
    res.json({ success: true, message: "가입을 축하해요! 로그인해 주세요." });
  } catch (error) {
    // ORA-00001: UNIQUE 제약 위반 (이미 있는 이메일, 아이디, 닉네임)
    if (error.errorNum === 1) {
      return res.status(409).json({ success: false, message: "이미 쓰고 있는 이메일, 아이디, 닉네임 중 하나가 있어요." });
    }
    console.error('회원가입 에러', error);
    res.status(500).json({ success: false, message: "서버 오류가 났어요." });
  }
});

// 로그인  POST /auth/login
// body: { email, password }
router.post('/login', async (req, res) => {
  const email = (req.body.email || "").trim().toLowerCase();
  const password = req.body.password || "";

  // 어느 쪽이 틀렸는지 알려 주지 않아요 (남이 아무 이메일이나 넣어 보고 가입 여부를 알 수 없게)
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
    // 회원이 없어도 가짜 해시와 비교를 한 번 해요 (응답 시간을 똑같이)
    const match = await bcrypt.compare(password, member ? member.PASSWORD : DUMMY_HASH);

    if (!member || !match) {
      return res.status(401).json({ success: false, message: FAIL_MESSAGE });
    }
    if (member.STATUS !== 'ACTIVE') {
      return res.status(403).json({ success: false, message: "이용이 정지된 계정이에요. 고객센터에 문의해 주세요." });
    }

    const token = jwt.sign(
      { memberId: member.MEMBER_ID, handle: member.HANDLE, nickname: member.NICKNAME, role: member.ROLE },
      process.env.JWT_KEY,
      { expiresIn: '1h' }
    );
    res.json({ success: true, message: "로그인 성공!", token });
  } catch (error) {
    console.error('로그인 에러', error);
    res.status(500).json({ success: false, message: "서버 오류가 났어요." });
  }
});

module.exports = router;
