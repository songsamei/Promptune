import { Card, Box, TextField, Button, Container, Typography, Stack, Link, InputAdornment } from '@mui/material';
import Logo from '../components/Logo';
import { useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import { serverUrl, handleMessage, passwordMessage, password2Message, nicknameMessage, NICKNAME_MAX } from '../utils';
import useDuplicateCheck from '../hooks/useDuplicateCheck';

// 이메일 모양 규칙 (서버와 같음)
const EMAIL_RULE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function JoinPage() {
  const [email, setEmail] = useState('');
  const [handle, setHandle] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [nickname, setNickname] = useState('');
  const navigate = useNavigate();

  // 이메일 인증 상태
  const [code, setCode] = useState('');             // 사용자가 넣는 6자리 번호
  const [codeSent, setCodeSent] = useState(false);  // 번호를 보냈는지
  const [emailToken, setEmailToken] = useState(''); // 인증 성공하면 서버가 준 토큰
  const [leftSec, setLeftSec] = useState(0);        // 번호 유효 시간 (초)
  const [emailMsg, setEmailMsg] = useState({ text: ' ', error: false }); // 이메일 칸 밑 안내

  // 1초마다 남은 시간을 줄임 (0이 되면 멈춤)
  useEffect(() => {
    if (leftSec <= 0) return;
    const timer = setTimeout(() => setLeftSec(leftSec - 1), 1000);
    return () => clearTimeout(timer);
  }, [leftSec]);

  // 칠 때마다 칸 밑 안내 문구를 새로 정함
  const handleShape = handleMessage(handle);
  const pwMsg = passwordMessage(password);
  const pw2Msg = password2Message(password, password2);
  const nickShape = nicknameMessage(nickname);
  const verified = emailToken !== ''; // 인증 끝났는지
  const handleDup = useDuplicateCheck('handle', handle, handle !== '' && !handleShape.error);
  const nickDup = useDuplicateCheck('nickname', nickname, nickname.trim() !== '' && !nickShape.error);

  // 칸 밑에 보여 줄 최종 문구 정함 (중복이면 빨간색)
  const handleMsg = handleDup === 'taken' ? { text: '이미 쓰는 아이디예요', error: true }
    : handleDup === 'checking' ? { text: '확인 중...', error: false }
    : handleDup === 'available' ? { text: '사용할 수 있는 아이디예요', error: false }
    : handleShape;
  const nickMsg = nickDup === 'taken' ? { text: '이미 쓰는 닉네임이에요', error: true }
    : nickDup === 'checking' ? { text: '확인 중...', error: false }
    : nickDup === 'available' ? { text: '사용할 수 있는 닉네임이에요', error: false }
    : nickShape;

  // 이메일을 바꾸면 인증을 처음부터 다시 하게 함
  const changeEmail = (value) => {
    setEmail(value);
    setCodeSent(false);
    setEmailToken('');
    setCode('');
    setLeftSec(0);
    setEmailMsg({ text: ' ', error: false });
  };

  // 인증번호 받기
  const sendCode = () => {
    if (!EMAIL_RULE.test(email.trim())) {
      setEmailMsg({ text: '이메일 형식을 확인해 주세요', error: true });
      return;
    }
    fetch(`${serverUrl}/auth/email/send`, {
      method: "POST",
      headers: { "Content-type": "application/json" },
      body: JSON.stringify({ email })
    })
      .then(res => res.json())
      .then(data => {
        setEmailMsg({ text: data.message, error: !data.success });
        if (data.success) {
          setCodeSent(true);
          setLeftSec(300); // 5분
        }
      })
      .catch(() => setEmailMsg({ text: '서버에 연결하지 못했어요', error: true }));
  };

  // 인증번호 확인
  const verifyCode = () => {
    fetch(`${serverUrl}/auth/email/verify`, {
      method: "POST",
      headers: { "Content-type": "application/json" },
      body: JSON.stringify({ email, code })
    })
      .then(res => res.json())
      .then(data => {
        setEmailMsg({ text: data.message, error: !data.success });
        if (data.success) {
          setEmailToken(data.emailToken); // 가입할 때 같이 보냄
          setLeftSec(0);
        }
      })
      .catch(() => setEmailMsg({ text: '서버에 연결하지 못했어요', error: true }));
  };

  const join = () => {
    if (!verified) {
      alert("이메일 인증을 먼저 해 주세요.");
      return;
    }
    if (!handle || !password || !nickname.trim()) {
      alert("모든 칸을 입력해 주세요.");
      return;
    }
    // 칸 밑이 하나라도 빨간색이면 서버로 안 보냄
    if (handleMsg.error || pwMsg.error || pw2Msg.error || nickMsg.error) {
      alert("빨간 글씨가 있는 칸을 확인해 주세요.");
      return;
    }

    fetch(`${serverUrl}/auth/join`, {
      method: "POST",
      headers: { "Content-type": "application/json" },
      body: JSON.stringify({ email, handle, password, nickname, emailToken })
    })
      .then(res => res.json())
      .then(data => {
        alert(data.message);
        if (data.success) {
          navigate("/"); // 가입되면 로그인 화면으로 보냄
        }
      })
      .catch(() => alert("서버에 연결하지 못했어요. 서버가 켜져 있는지 확인해 주세요."));
  };

  // 300초 → "5:00"
  const timeText = `${Math.floor(leftSec / 60)}:${String(leftSec % 60).padStart(2, '0')}`;

  return (
    <Container maxWidth="xs">
      <Card sx={{ p: { xs: 3, sm: 4 } }}>
        <Stack spacing={2.5}>
          <Box sx={{ textAlign: 'center' }}>
            <Box sx={{ display: 'flex', justifyContent: 'center', mb: 1.5 }}><Logo height={34} /></Box>
            <Typography variant="h5">회원가입</Typography>
            <Typography variant="body2" color="text.secondary">AI 음악 창작자들의 SNS에 오신 걸 환영해요</Typography>
          </Box>

          {/* 이메일 + 인증번호 받기 버튼 */}
          <TextField value={email} onChange={e => changeEmail(e.target.value)} label="이메일" autoComplete="email" fullWidth
            disabled={verified} // 인증 끝나면 못 바꾸게 잠금
            error={emailMsg.error}
            helperText={verified ? '인증된 이메일이에요' : emailMsg.text}
            slotProps={{
              htmlInput: { maxLength: 100 }, // DB 칸 크기만큼만 받음
              input: {
                endAdornment: !verified && (
                  <InputAdornment position="end">
                    <Button size="small" onClick={sendCode}>{codeSent ? '다시 받기' : '인증번호 받기'}</Button>
                  </InputAdornment>
                )
              }
            }} />

          {/* 번호를 보낸 뒤에만 보이는 인증번호 칸 */}
          {codeSent && !verified && (
            <TextField value={code}
              onChange={e => setCode(e.target.value.replace(/\D/g, ''))} // 숫자만 받음
              label="인증번호 6자리" fullWidth
              helperText={leftSec > 0 ? `남은 시간 ${timeText}` : '시간이 지났어요. 다시 받아 주세요'}
              error={leftSec === 0}
              slotProps={{
                htmlInput: { maxLength: 6, inputMode: 'numeric' }, // 휴대폰에서 숫자 키보드 뜸
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <Button size="small" onClick={verifyCode} disabled={code.length !== 6 || leftSec === 0}>확인</Button>
                    </InputAdornment>
                  )
                }
              }} />
          )}

          <TextField value={handle}
            onChange={e => setHandle(e.target.value.replace(/@/g, ''))} // @를 직접 쳐도 빼고 저장함
            label="아이디" fullWidth
            slotProps={{
              input: { startAdornment: <InputAdornment position="start">@</InputAdornment> }, // 맨 앞에 @ 고정함
              htmlInput: { maxLength: 20 } // 20자 넘게는 못 치게 막음
            }}
            error={handleMsg.error} helperText={handleMsg.text} />
          <TextField value={password} onChange={e => setPassword(e.target.value)} label="비밀번호" type="password" autoComplete="new-password" fullWidth
            error={pwMsg.error} helperText={pwMsg.text} />
          <TextField value={password2} onChange={e => setPassword2(e.target.value)} label="비밀번호 확인" type="password" autoComplete="new-password" fullWidth
            error={pw2Msg.error} helperText={pw2Msg.text} />
          <TextField value={nickname} onChange={e => setNickname(e.target.value)} label="닉네임" fullWidth
            slotProps={{ htmlInput: { maxLength: NICKNAME_MAX } }} // 15자 넘게는 못 치게 막음
            error={nickMsg.error} helperText={nickMsg.text} />

          <Button variant="contained" size="large" fullWidth onClick={join} disabled={!verified}>가입하기</Button>

          <Typography variant="body2" textAlign="center">
            이미 회원이신가요?{' '}
            <Link component={RouterLink} to="/">로그인</Link>
          </Typography>
        </Stack>
      </Card>
    </Container>
  );
}

export default JoinPage;
