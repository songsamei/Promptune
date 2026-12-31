import { Card, TextField, Button, Container, Typography, Stack, InputAdornment } from '@mui/material';
import { useState } from 'react';
import { useLocation, useNavigate, Navigate } from 'react-router';
import { serverUrl, handleMessage, nicknameMessage, NICKNAME_MAX } from '../utils';

function SocialJoinPage() {
  const location = useLocation();
  const navigate = useNavigate();
  // 로그인 페이지가 넘겨준 값 받음 (provider: 'google' 또는 나중에 'kakao')
  const { provider, signupToken, suggestName } = location.state || {};

  const [handle, setHandle] = useState('');
  const [nickname, setNickname] = useState(suggestName || ''); // 구글 이름을 기본값으로 넣어 둠

  // 칠 때마다 칸 밑 안내 문구를 새로 정함 (가입 화면과 같은 함수 씀)
  const handleMsg = handleMessage(handle);
  const nickMsg = nicknameMessage(nickname);

  // 주소를 직접 쳐서 들어오면 토큰이 없으니 로그인으로 돌려보냄
  if (!signupToken) return <Navigate to="/" replace />;

  const join = () => {
    if (!handle || !nickname.trim()) {
      alert("모든 칸을 입력해 주세요.");
      return;
    }
    if (handleMsg.error || nickMsg.error) {
      alert("빨간 글씨가 있는 칸을 확인해 주세요.");
      return;
    }

    fetch(`${serverUrl}/auth/${provider}/join`, { // google이면 /auth/google/join 으로 감
      method: "POST",
      headers: { "Content-type": "application/json" },
      body: JSON.stringify({ signupToken, handle, nickname })
    })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          localStorage.setItem("token", data.token); // 가입하면서 바로 로그인시킴
          navigate("/feed");
        } else {
          alert(data.message);
        }
      })
      .catch(() => alert("서버에 연결하지 못했어요. 서버가 켜져 있는지 확인해 주세요."));
  };

  return (
    <Container maxWidth="xs">
      <Card sx={{ p: { xs: 3, sm: 4 } }}>
        <Stack spacing={2.5}>
          <Typography variant="h6" textAlign="center">거의 다 왔어요!</Typography>
          <Typography variant="body2" color="text.secondary" textAlign="center">
            Promptune에서 쓸 아이디와 닉네임을 정해 주세요
          </Typography>

          <TextField value={handle}
            onChange={e => setHandle(e.target.value.replace(/@/g, ''))} // @를 직접 쳐도 빼고 저장함
            label="아이디" fullWidth
            slotProps={{ input: { startAdornment: <InputAdornment position="start">@</InputAdornment> } }} // 맨 앞에 @ 고정함
            error={handleMsg.error} helperText={handleMsg.text} />
          <TextField value={nickname} slotProps={{input: { startAdornment: <InputAdornment position="start">@</InputAdornment> }, htmlInput: { maxLength: NICKNAME_MAX } }} onChange={e => setNickname(e.target.value)} label="닉네임" fullWidth
            error={nickMsg.error} helperText={nickMsg.text} />

          <Button variant="contained" size="large" fullWidth onClick={join}>시작하기</Button>
        </Stack>
      </Card>
    </Container>
  );
}

export default SocialJoinPage;
