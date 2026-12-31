import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router';
import { Box, CssBaseline, ThemeProvider } from '@mui/material';
import { makeTheme } from './theme';
import { serverUrl, authHeader, TOP_BAR_HEIGHT, PLAYER_HEIGHT } from './utils';
import LoginPage from './pages/LoginPage';
import JoinPage from './pages/JoinPage';
import FeedPage from './pages/FeedPage';
import ComingSoonPage from './pages/ComingSoonPage';
import TopBar from './components/TopBar';
import SideMenu from './components/SideMenu';
import RightPanel from './components/RightPanel';
import PlayerBar from './components/PlayerBar';
import SocialJoinPage from './pages/SocialJoinPage';
import MyPage from './pages/MyPage';
import FindPasswordPage from './pages/FindPasswordPage';

function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const isAuthPage = ['/', '/join', '/social-join'].includes(location.pathname) || location.pathname === '/find-password';
  const token = localStorage.getItem('token');

  // 다크/라이트 모드: 고른 값을 localStorage에 저장해서 새로고침해도 유지
  const [mode, setMode] = useState(localStorage.getItem('themeMode') || 'dark');
  const toggleMode = () => {
    const next = mode === 'dark' ? 'light' : 'dark';
    setMode(next);
    localStorage.setItem('themeMode', next);
  };

  // 내 정보 (위 바, 왼쪽 메뉴, 글쓰기 칸에서 같이 씀)
  const [me, setMe] = useState(null);

  // 플레이어: 재생 목록(queue)과 그중 몇 번째를 재생하는지(index)
  const [queue, setQueue] = useState([]);
  const [index, setIndex] = useState(0);
  const currentSong = queue[index] || null;

  // 오른쪽에서 팔로우를 바꾸면 올라가는 숫자 → 피드가 새로 불러온다
  const [feedVersion, setFeedVersion] = useState(0);

  // 곡을 누르면: 그 곡이 들어 있는 목록 전체를 재생 목록으로 (이전·다음 버튼용)
  const playSong = (song, list) => {
    const songs = list && list.length > 0 ? list : [song];
    const found = songs.findIndex(s => s.SONG_ID === song.SONG_ID);
    setQueue(songs);
    setIndex(found >= 0 ? found : 0);
  };

  const logout = () => {
    localStorage.removeItem('token');
    setMe(null);
    navigate('/');
  };

  const loadMe = () => {
    fetch(`${serverUrl}/member/me`, {
      headers: authHeader()
    })
      .then(res => res.json())
      .then(data => {
        if (data.success) setMe(data.info);
      });
  };

  useEffect(() => {
    if (isAuthPage || !token) return;
    fetch(`${serverUrl}/member/me`, { headers: authHeader() })
      .then(res => {
        if (res.status === 401) {   // 토큰이 없거나 1시간이 지나 만료됨
          logout();
          return null;
        }
        return res.json();
      })
      .then(data => {
        if (data && data.success) setMe(data.info);
      });
  }, [isAuthPage, token]);

  // 로그인 화면·회원가입 화면
  if (isAuthPage) {
    return (
      <ThemeProvider theme={makeTheme(mode)}>
        <CssBaseline />
        <Box sx={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', p: 2 }}>
          <Routes>
            <Route path="/" element={<LoginPage />} />
            <Route path="/join" element={<JoinPage />} />
            <Route path="/social-join" element={<SocialJoinPage />} />
            <Route path="/find-password" element={<FindPasswordPage />} />
          </Routes>
        </Box>
      </ThemeProvider>
    );
  }

  // 로그인하지 않았으면 로그인 화면으로
  if (!token) {
    return <Navigate to="/" replace />;
  }

  // 로그인 후 화면: 위 바 + 왼쪽 메뉴 + 가운데 + 오른쪽 패널 + 아래 플레이어
  return (
    <ThemeProvider theme={makeTheme(mode)}>
      <CssBaseline />
      <TopBar mode={mode} onToggleMode={toggleMode} />

      <Box sx={{ display: 'flex', pt: `${TOP_BAR_HEIGHT}px`, pb: `${PLAYER_HEIGHT}px` }}>
        <SideMenu me={me} onLogout={logout} />

        <Box component="main" sx={{ flexGrow: 1, minWidth: 0, display: 'flex', justifyContent: 'center', p: { xs: 2, sm: 3 } }}>
          <Box sx={{ width: '100%', maxWidth: 680 }}>
            <Routes>
              <Route path="/feed" element={<FeedPage me={me} currentSong={currentSong} onPlay={playSong} feedVersion={feedVersion} />} />
              {/* 아직 만들지 않은 화면 */}
              <Route path="/music" element={<ComingSoonPage title="뮤직" />} />
              <Route path="/remix" element={<ComingSoonPage title="리믹스" />} />
              <Route path="/chart" element={<ComingSoonPage title="차트" />} />
              <Route path="/challenge" element={<ComingSoonPage title="챌린지" />} />
              <Route path="/my/songs" element={<ComingSoonPage title="내 음악" />} />
              <Route path="/my/likes" element={<ComingSoonPage title="좋아요한 곡" />} />
              <Route path="/my/playlists" element={<ComingSoonPage title="내 플레이리스트" />} />
              <Route path="/messages" element={<ComingSoonPage title="메시지" />} />
              <Route path="/notifications" element={<ComingSoonPage title="알림" />} />
              <Route path="/upload" element={<ComingSoonPage title="곡 업로드" />} />
              <Route path="/mypage" element={<MyPage me={me} onSaved={loadMe} onWithdrawn={logout} />} />
              <Route path="*" element={<Navigate to="/feed" replace />} />

            </Routes>
          </Box>
        </Box>

        <RightPanel onPlay={playSong} onFollowChanged={() => setFeedVersion(v => v + 1)} />
      </Box>

      <PlayerBar song={currentSong}
        hasPrev={index > 0} hasNext={index < queue.length - 1}
        onPrev={() => setIndex(i => Math.max(i - 1, 0))}
        onNext={() => setIndex(i => Math.min(i + 1, queue.length - 1))} />
    </ThemeProvider>
  );
}

export default App;
