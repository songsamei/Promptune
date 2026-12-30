import { AppBar, Box, Toolbar, Button, Tabs, Tab, InputBase, ButtonBase, Typography } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import FileUploadOutlinedIcon from '@mui/icons-material/FileUploadOutlined';
import { useNavigate, useLocation } from 'react-router';
import Logo from './Logo';
import { TOP_BAR_HEIGHT } from '../utils';

// 위 바 = "둘러보기" 메뉴. 내 것(내 음악, 메시지, 알림 등)은 왼쪽 메뉴에만 있어요.
const tabs = [
  { label: '피드', path: '/feed' },
  { label: '뮤직', path: '/music' },
  { label: '리믹스', path: '/remix' },
  { label: '차트', path: '/chart' },
  { label: '챌린지', path: '/challenge' },
];

function TopBar({ mode, onToggleMode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const dark = mode === 'dark';
  // 지금 주소가 탭 중 하나면 그 탭을 선택, 아니면 선택 없음(false)
  const currentTab = tabs.some(tab => tab.path === location.pathname) ? location.pathname : false;

  return (
    <AppBar position="fixed" elevation={0} color="inherit"
      sx={{ height: TOP_BAR_HEIGHT, justifyContent: 'center', borderBottom: 1, borderColor: 'divider',
        bgcolor: theme => `${theme.palette.background.default}E6`, backdropFilter: 'blur(12px)' }}>
      <Toolbar sx={{ gap: 2 }}>
        <Box onClick={() => navigate('/feed')} sx={{ cursor: 'pointer', width: { md: 222 }, flexShrink: 0 }}>
          <Logo height={34} />
        </Box>

        {/* 둘러보기 탭: 고른 탭 뒤에 보라색 알약 모양이 깔려요 */}
        <Tabs value={currentTab} onChange={(e, path) => navigate(path)}
          sx={{ display: { xs: 'none', lg: 'flex' }, minHeight: 40,
            '& .MuiTabs-indicator': { height: '100%', borderRadius: 999, bgcolor: 'custom.subtle' },
            '& .MuiTab-root': { color: 'text.secondary' },
            '& .MuiTab-root.Mui-selected': { color: 'primary.main', fontWeight: 700 } }}>
          {tabs.map(tab => <Tab key={tab.path} value={tab.path} label={tab.label} disableRipple />)}
        </Tabs>

        <Box sx={{ flexGrow: 1 }} />

        {/* 검색 (아직 모양만) */}
        <Box sx={{ display: { xs: 'none', sm: 'flex' }, alignItems: 'center', gap: 1, width: 300,
          px: 1.75, height: 42, borderRadius: 999, border: 1, borderColor: 'divider', bgcolor: 'background.paper',
          transition: 'border-color 0.2s', '&:focus-within': { borderColor: 'primary.main' } }}>
          <SearchIcon fontSize="small" sx={{ color: 'text.secondary' }} />
          <InputBase placeholder="곡, 프롬프트, 크리에이터 검색" sx={{ fontSize: 14, flexGrow: 1 }} />
        </Box>

        {/* 다크/라이트 스위치 */}
        <ButtonBase onClick={onToggleMode} aria-label="다크/라이트 모드 바꾸기"
          sx={{ display: 'flex', alignItems: 'center', gap: 1, pl: 2, pr: 0.5, height: 42, borderRadius: 999,
            border: 1, borderColor: 'divider', bgcolor: 'background.paper' }}>
          <Typography variant="body2" fontWeight={700} sx={{ minWidth: 36, whiteSpace: 'nowrap' }}>{dark ? '다크' : '라이트'}</Typography>
          <Box sx={{ width: 56, height: 32, borderRadius: 999, bgcolor: 'custom.surface2', position: 'relative' }}>
            <Box sx={{ position: 'absolute', top: 4, left: dark ? 28 : 4, width: 24, height: 24, borderRadius: '50%',
              bgcolor: 'primary.main', color: 'primary.contrastText', display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'left 0.25s ease' }}>
              {dark ? <DarkModeIcon sx={{ fontSize: 15 }} /> : <LightModeIcon sx={{ fontSize: 15 }} />}
            </Box>
          </Box>
        </ButtonBase>

        <Button variant="contained" startIcon={<FileUploadOutlinedIcon />} onClick={() => navigate('/upload')}
          sx={{ px: 2.5, height: 42, borderRadius: 999 }}>
          업로드
        </Button>
      </Toolbar>
    </AppBar>
  );
}

export default TopBar;
