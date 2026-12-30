import { Card, Box, TextField, Button, Container, Typography, Stack, Link, InputAdornment } from '@mui/material';
import Logo from '../components/Logo';
import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import { serverUrl } from '../utils';

// @아이디 규칙 (서버, DB와 같음)
const HANDLE_RULE = /^[a-z0-9_]{3,20}$/;
// 비밀번호 규칙: 영문과 숫자를 섞어 8자 이상 (서버와 같음)
const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

function JoinPage() {
  const [email, setEmail] = useState('');
  const [handle, setHandle] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [nickname, setNickname] = useState('');
  const navigate = useNavigate();

  const join = () => {
    if (!email || !handle || !password || !nickname) {
      alert("모든 칸을 입력해 주세요.");
      return;
    }
    if (!HANDLE_RULE.test(handle)) {
      alert("아이디는 영문 소문자, 숫자, _ 로 3~20자만 쓸 수 있어요.");
      return;
    }
    if (!PASSWORD_RULE.test(password)) {
      alert("비밀번호는 영문과 숫자를 섞어 8자 이상으로 해 주세요.");
      return;
    }
    if (password !== password2) {
      alert("비밀번호가 서로 달라요.");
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
          navigate("/");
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

        <TextField value={email} onChange={e => setEmail(e.target.value)} label="이메일" autoComplete="email" fullWidth />
        <TextField value={handle} onChange={e => setHandle(e.target.value.toLowerCase())} label="아이디" fullWidth
          slotProps={{ input: { startAdornment: <InputAdornment position="start">@</InputAdornment> } }}
          error={handle !== '' && !HANDLE_RULE.test(handle)}
          helperText="영문 소문자, 숫자, _ 로 3~20자" />
        <TextField value={password} onChange={e => setPassword(e.target.value)} label="비밀번호" type="password" autoComplete="new-password" fullWidth
          error={password !== '' && !PASSWORD_RULE.test(password)}
          helperText="영문과 숫자를 섞어 8자 이상" />
        <TextField value={password2} onChange={e => setPassword2(e.target.value)} label="비밀번호 확인" type="password" autoComplete="new-password" fullWidth
          error={password2 !== '' && password !== password2}
          helperText={password2 !== '' && password !== password2 ? "비밀번호가 서로 달라요" : " "} />
        <TextField value={nickname} onChange={e => setNickname(e.target.value)} label="닉네임" fullWidth />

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
