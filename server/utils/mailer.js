// 메일 보내는 도구: 인증번호, 알림 메일 등에서 같이 씀
const nodemailer = require('nodemailer');

let transporter; // 메일 보내는 연결 (한 번 만들고 계속 씀)

async function getTransporter() {
  if (transporter) return transporter;

  if (process.env.MAIL_USER && process.env.MAIL_PASS) {
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS },
    });
  } else {
    const test = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      auth: { user: test.user, pass: test.pass },
    });
    console.log('개발용 가짜 메일함을 쓰는 중임');
  }
  return transporter;
}

async function sendMail(to, subject, text) {
  const t = await getTransporter();
  const info = await t.sendMail({
    from: `"Promptune" <${process.env.MAIL_USER || 'no-reply@promptune.dev'}>`,
    to,
    subject,
    text,
  });
  const preview = nodemailer.getTestMessageUrl(info);
  if (preview) console.log('메일 미리보기:', preview);
}

module.exports = { sendMail };