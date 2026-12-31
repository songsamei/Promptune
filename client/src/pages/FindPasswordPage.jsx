// 비밀번호 찾기 화면: 이메일로 인증번호 받기 → 번호 + 새 비밀번호 입력 → 바꾸기
import { useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import { Alert, Box, Button, Card, Container, Link, Stack, TextField, Typography } from '@mui/material';
import { serverUrl, PASSWORD_RULE } from '../utils';
import Logo from '../components/Logo';

function FindPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [leftSec, setLeftSec] = useState(0);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (leftSec <= 0) return;
    const timer = setTimeout(() => setLeftSec(s => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [leftSec]);

  // 인증번호 받기
  const sendCode = () => {
    fetch(`${serverUrl}/auth/password/send`, {
      method: 'POST',
      headers: { 'Content-type': 'application/json' },
      body: JSON.stringify({ email }),
    })
      .then(res => res.json())
      .then(data => {
        setResult({ type: data.success ? 'info' : 'error', text: data.message });
        if (data.success) {
          setSent(true);
          setLeftSec(300);
        }
      })
      .catch(() => setResult({ type: 'error', text: '서버에 연결하지 못했어요.' }));
  };

  const pwOk = PASSWORD_RULE.test(password);
  const pw2Ok = password2.length > 0 && password === password2;
  const canSubmit = sent && leftSec > 0 && code.length === 6 && pwOk && pw2Ok;

  const reset = () => {
    fetch(`${serverUrl}/auth/password/reset`, {
      method: 'POST',
      headers: { 'Content-type': 'application/json' },
      body: JSON.stringify({ email, code, newPassword: password }),
    })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          alert(data.message);
          navigate('/');
        } else {
          setResult({ type: 'error', text: data.message });
        }
      })
      .catch(() => setResult({ type: 'error', text: '서버에 연결하지 못했어요.' }));
  };

  const timeText = `${Math.floor(leftSec / 60)}:${String(leftSec % 60).padStart(2, '0')}`;

  return (
    <Container maxWidth="xs">
      <Card sx={{ p: { xs: 3, sm: 4 } }}>
        <Stack spacing={2.5}>
          <Box sx={{ textAlign: 'center' }}>
            <Box sx={{ display: 'flex', justifyContent: 'center', mb: 1.5 }}><Logo height={40} /></Box>
            <Typography variant="h6">비밀번호 찾기</Typography>
            <Typography variant="body2" color="text.secondary">
              가입한 이메일로 인증번호를 보내 드려요. 구글로 가입했다면 구글로 로그인해 주세요.
            </Typography>
          </Box>

          <Stack direction="row" spacing={1}>
            <TextField label="이메일" value={email} fullWidth autoComplete="email"
              onChange={e => { setEmail(e.target.value); setSent(false); setLeftSec(0); }}
              slotProps={{ htmlInput: { maxLength: 100 } }} />
            <Button variant="outlined" onClick={sendCode} disabled={!email} sx={{ flexShrink: 0 }}>
              {sent ? '다시 받기' : '번호 받기'}
            </Button>
          </Stack>
          
          {sent && (
            <>
              <TextField label="인증번호 6자리" value={code}
                onChange={e => setCode(e.target.value.replace(/\D/g, ''))} // 숫자만 남김
                slotProps={{ htmlInput: { maxLength: 6, inputMode: 'numeric' } }}
                helperText={leftSec > 0 ? `남은 시간 ${timeText}` : '시간이 지났어요. 다시 받아 주세요.'}
                error={leftSec <= 0} />

              <TextField label="새 비밀번호" type="password" value={password} autoComplete="new-password"
                onChange={e => setPassword(e.target.value)}
                error={password.length > 0 && !pwOk}
                helperText={password.length > 0 && !pwOk ? '영문과 숫자를 섞어 8자 이상으로 해 주세요.' : ' '} />

              <TextField label="새 비밀번호 확인" type="password" value={password2} autoComplete="new-password"
                onChange={e => setPassword2(e.target.value)}
                error={password2.length > 0 && !pw2Ok}
                helperText={password2.length > 0 && !pw2Ok ? '비밀번호가 서로 달라요.' : ' '} />
            </>
          )}

          {result && <Alert severity={result.type}>{result.text}</Alert>}

          {sent && (
            <Button variant="contained" size="large" fullWidth onClick={reset} disabled={!canSubmit}>
              비밀번호 바꾸기
            </Button>
          )}

          <Typography variant="body2" textAlign="center">
            <Link component={RouterLink} to="/">로그인으로 돌아가기</Link>
          </Typography>
        </Stack>
      </Card>
    </Container>
  );
}

export default FindPasswordPage;
