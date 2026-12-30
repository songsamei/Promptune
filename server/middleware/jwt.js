// 토큰 검사 미들웨어: 로그인한 사람만 쓸 수 있는 API에 붙여요
// 사용 예) router.get('/me', auth, async (req, res) => { ... })
// 프론트가 보낸 헤더  Authorization: Bearer 토큰  을 확인해서
// 맞으면 req.user 에 { memberId, handle, nickname, role } 을 넣어 준다.
const jwt = require('jsonwebtoken');

function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ success: false, message: "로그인이 필요해요." });
  }

  const token = header.split(" ")[1];
  try {
    req.user = jwt.verify(token, process.env.JWT_KEY);
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: "로그인이 만료됐어요. 다시 로그인해 주세요." });
  }
}

module.exports = auth;
