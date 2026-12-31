import { Card, Box, TextField, Button, Container, Typography, Stack, Link, InputAdornment } from '@mui/material';
import Logo from '../components/Logo';
import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import { serverUrl, handleMessage, passwordMessage, password2Message, nicknameMessage, NICKNAME_MAX } from '../utils';

function JoinPage() {
  const [email, setEmail] = useState('');
  const [handle, setHandle] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [nickname, setNickname] = useState('');
  const navigate = useNavigate();

  // 칠 때마다 칸 밑 안내 문구를 새로 정함
  const handleMsg = handleMessage(handle);
  const pwMsg = passwordMessage(password);
  const pw2Msg = password2Message(password, password2);
  const nickMsg = nicknameMessage(nickname);

  const join = () => {
    if (!email || !handle || !password || !nickname.trim()) {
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
      body: JSON.stringify({ email, handle, password, nickname })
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

  return (
    <Container maxWidth="xs">
      <Card sx={{ p: { xs: 3, sm: 4 } }}>
        <Stack spacing={2.5}>
          <Box sx={{ textAlign: 'center' }}>
            <Box sx={{ display: 'flex', justifyContent: 'center', mb: 1.5 }}><Logo height={34} /></Box>
            <Typography variant="h5">회원가입</Typography>
            <Typography variant="body2" color="text.secondary">AI 음악 창작자들의 SNS에 오신 걸 환영해요</Typography>
          </Box>

          <TextField value={email} slotProps={{ htmlInput: { maxLength: 100 } }} onChange={e => setEmail(e.target.value)} label="이메일" autoComplete="email" fullWidth />
          <TextField value={handle}
            onChange={e => setHandle(e.target.value.replace(/@/g, ''))} // @를 직접 쳐도 빼고 저장함
            label="아이디" fullWidth
            slotProps={{ input: { startAdornment: <InputAdornment position="start">@</InputAdornment> } }} // 맨 앞에 @ 고정함
            error={handleMsg.error} helperText={handleMsg.text} />
          <TextField value={password} onChange={e => setPassword(e.target.value)} label="비밀번호" type="password" autoComplete="new-password" fullWidth
            error={pwMsg.error} helperText={pwMsg.text} />
          <TextField value={password2} onChange={e => setPassword2(e.target.value)} label="비밀번호 확인" type="password" autoComplete="new-password" fullWidth
            error={pw2Msg.error} helperText={pw2Msg.text} />
          <TextField value={nickname} slotProps={{input: { startAdornment: <InputAdornment position="start">@</InputAdornment> }, htmlInput: { maxLength: NICKNAME_MAX } }} onChange={e => setNickname(e.target.value)} label="닉네임" fullWidth
            error={nickMsg.error} helperText={nickMsg.text} />

          <Button variant="contained" size="large" fullWidth onClick={join}>가입하기</Button>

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
