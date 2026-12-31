const { rateLimit } = require('express-rate-limit');

// 로그인·가입용: 15분 동안 같은 IP에서 10번까지만 받음
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, 
  limit: 10,                
  standardHeaders: true,
  legacyHeaders: false,     
  // 막혔을 때 화면에 보낼 답 (다른 API랑 모양 맞춤)
  message: { success: false, message: "시도가 너무 많아요. 15분 뒤에 다시 해 주세요." },
});

module.exports = { authLimiter };