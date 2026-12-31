// 요청 횟수 제한 미들웨어: 너무 많이 보내는 IP를 잠깐 막음
const { rateLimit } = require('express-rate-limit');

// 로그인·가입용: 15분 동안 같은 IP에서 10번까지만 받음
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15분 (밀리초로 씀)
  limit: 10,                // 그 안에 최대 10번
  standardHeaders: true,    // 남은 횟수를 응답 헤더로 알려 줌
  legacyHeaders: false,     // 옛날 방식 헤더는 안 씀
  message: { success: false, message: "시도가 너무 많아요. 15분 뒤에 다시 해 주세요." },
});

// 인증 메일용: 15분 동안 같은 IP에서 5번까지만 보냄 (남의 메일함에 폭탄 보내기 막음)
const mailLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "인증 메일을 너무 많이 요청했어요. 15분 뒤에 다시 해 주세요." },
});

// 중복 확인용
const checkLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "잠시 뒤에 다시 확인해 주세요." },
});


module.exports = { authLimiter, mailLimiter, checkLimiter };