import { Card, TextField, Button, Container, Typography, Stack, Link, Box, Divider } from '@mui/material';
import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import { serverUrl } from '../utils';
import Logo from '../components/Logo';
import { GoogleLogin } from '@react-oauth/google'; // 구글이 만들어 둔 로그인 버튼
import useDuplicateCheck from '../hooks/useDuplicateCheck';

function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const login = () => {
    fetch(`${serverUrl}/auth/login`, {
      method: "POST",
      headers: { "Content-type": "application/json" },
      body: JSON.stringify({ email, password })
    })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          localStorage.setItem("token", data.token);
          navigate("/feed");
        } else {
          alert(data.message);
        }
      })
      .catch(() => alert("서버에 연결하지 못했어요. 서버가 켜져 있는지 확인해 주세요."));
  };

  const googleLogin = (credentialResponse) => {
    fetch(`${serverUrl}/auth/google`, {
      method: "POST",
      headers: { "Content-type": "application/json" },
      body: JSON.stringify({ credential: credentialResponse.credential })
    })
      .then(res => res.json())
      .then(data => {
        if (!data.success) {
          alert(data.message)
        } else if (data.needSignup) {
          navigate("/social-join", {
            state: {
              provider: "google",
              signupToken: data.signupToken, suggestName: data.suggestName
            }
          })
        } else {
          localStorage.setItem("token", data.token);
          navigate("/feed");
        }
      })
      .catch(() => {
        alert("서버에 연결하지 못했어요.");
      })
  };

  return (
    <Container maxWidth="xs">
      <Card sx={{ p: { xs: 3, sm: 4 } }}>
        <Stack spacing={2.5}>
          <Box sx={{ textAlign: 'center' }}>
            <Box sx={{ display: 'flex', justifyContent: 'center', mb: 1.5 }}><Logo height={40} /></Box>
            <Typography variant="body2" color="text.secondary">AI 음악 창작자들의 SNS</Typography>
          </Box>

          <TextField value={email} onChange={e => setEmail(e.target.value)} label="이메일" autoComplete="email" fullWidth />
          <TextField value={password} onChange={e => setPassword(e.target.value)} label="비밀번호" type="password"
            autoComplete="current-password" fullWidth
            onKeyDown={e => { if (e.key === 'Enter') login(); }} />

          <Button variant="contained" size="large" fullWidth onClick={login}>로그인</Button>
          <Divider>또는</Divider>
          <Box sx={{ display: 'flex', justifyContent: 'center' }}>
            <GoogleLogin
              onSuccess={googleLogin}
              onError={() => alert("구글 로그인에 실패했어요.")}
              text="continue_with"
              locale="ko"
            />
          </Box>
          
          <Typography variant="body2" textAlign="center">
            <Link component={RouterLink} to="/find-password">비밀번호를 잊으셨나요?</Link>
          </Typography>

          <Typography variant="body2" textAlign="center">
            아직 회원이 아니신가요?{' '}
            <Link component={RouterLink} to="/join">회원가입</Link>
          </Typography>
        </Stack>
      </Card>
    </Container>
  );
}

export default LoginPage;
