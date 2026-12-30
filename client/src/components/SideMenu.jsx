import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router';
import { Box, List, ListSubheader, ListItemButton, ListItemIcon, ListItemText, Avatar, Typography, IconButton,
  Menu as PopMenu, MenuItem, ListItemIcon as MenuIcon, Chip, Divider } from '@mui/material';
import LibraryMusicOutlinedIcon from '@mui/icons-material/LibraryMusicOutlined';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import QueueMusicIcon from '@mui/icons-material/QueueMusic';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import LogoutIcon from '@mui/icons-material/Logout';
import { fileUrl, avatarColor, TOP_BAR_HEIGHT, PLAYER_HEIGHT } from '../utils';

// 왼쪽 메뉴 = "내 것" 메뉴. 둘러보기(피드, 뮤직, 차트 등)는 위 바에만 있어요.
// 아직 만들지 않은 화면은 "곧 만들 화면" 안내로 이어져요.
const sections = [
  {
    title: '내 라이브러리',
    items: [
      { label: '내 음악', icon: <LibraryMusicOutlinedIcon />, path: '/my/songs', count: 'SONG_CNT' },
      { label: '좋아요한 곡', icon: <FavoriteBorderIcon />, path: '/my/likes' },
      { label: '내 플레이리스트', icon: <QueueMusicIcon />, path: '/my/playlists' },
    ],
  },
  {
    title: '소통',
    items: [
      { label: '메시지', icon: <ChatBubbleOutlineIcon />, path: '/messages', badge: 'UNREAD_MSG_CNT' },
      { label: '알림', icon: <NotificationsNoneIcon />, path: '/notifications', dot: 'UNREAD_NOTI_CNT' },
    ],
  },
];

function SideMenu({ me, onLogout }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [menuAnchor, setMenuAnchor] = useState(null);   // ⋯ 메뉴가 열린 위치

  return (
    <Box component="nav" sx={{
      width: 248, flexShrink: 0, display: { xs: 'none', md: 'flex' }, flexDirection: 'column',
      position: 'sticky', top: TOP_BAR_HEIGHT, height: `calc(100vh - ${TOP_BAR_HEIGHT + PLAYER_HEIGHT}px)`,
      borderRight: 1, borderColor: 'divider', px: 1.5, py: 2,
    }}>
      <Box sx={{ flexGrow: 1, overflowY: 'auto' }}>
        {sections.map((section, i) => (
          <List key={section.title} dense
            subheader={<ListSubheader sx={{ color: 'text.secondary' }}>{section.title}</ListSubheader>}
            sx={{ mb: i === 0 ? 1 : 0 }}>
            {section.items.map(item => (
              <ListItemButton key={item.path} selected={location.pathname === item.path}
                onClick={() => navigate(item.path)} sx={{ mb: 0.5, py: 1 }}>
                <ListItemIcon sx={{ minWidth: 38 }}>{item.icon}</ListItemIcon>
                <ListItemText primary={item.label} slotProps={{ primary: { fontWeight: 600, fontSize: 15 } }} />

                {/* 오른쪽 숫자: 내 곡 수 / 안 읽은 메시지 수 / 안 읽은 알림 점 */}
                {item.count && me?.[item.count] > 0 && (
                  <Typography variant="caption" color="text.secondary">{me[item.count]}</Typography>
                )}
                {item.badge && me?.[item.badge] > 0 && (
                  <Chip label={me[item.badge]} size="small" color="primary" sx={{ height: 22, minWidth: 22, '& .MuiChip-label': { px: 0.75 } }} />
                )}
                {item.dot && me?.[item.dot] > 0 && (
                  <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'secondary.main', mr: 0.5 }} />
                )}
              </ListItemButton>
            ))}
          </List>
        ))}
      </Box>

      {/* 왼쪽 아래에 고정된 내 프로필 */}
      <Divider sx={{ mb: 1.5 }} />
      <Box onClick={e => setMenuAnchor(e.currentTarget)}
        sx={{ display: 'flex', alignItems: 'center', gap: 1.25, p: 1, borderRadius: 3, cursor: 'pointer',
          '&:hover': { bgcolor: 'custom.hover' } }}>
        <Avatar src={fileUrl(me?.PROFILE_IMG)} sx={{ bgcolor: avatarColor(me?.MEMBER_ID), fontWeight: 700 }}>
          {me?.NICKNAME?.[0]}
        </Avatar>
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography fontWeight={700} noWrap>{me?.NICKNAME}</Typography>
          <Typography variant="caption" color="text.secondary" noWrap component="div">
            {me ? `@${me.HANDLE}` : ''}
          </Typography>
        </Box>
        <IconButton size="small" aria-label="프로필 메뉴"><MoreHorizIcon fontSize="small" /></IconButton>
      </Box>
      <PopMenu anchorEl={menuAnchor} open={!!menuAnchor} onClose={() => setMenuAnchor(null)}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }} transformOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        slotProps={{ paper: { sx: { width: 220, mt: -1, borderRadius: 3 } } }}>
        <MenuItem onClick={() => { setMenuAnchor(null); navigate('/mypage'); }}>
          <MenuIcon><PersonOutlineIcon fontSize="small" /></MenuIcon>내 프로필
        </MenuItem>
        <MenuItem onClick={() => { setMenuAnchor(null); onLogout(); }}>
          <MenuIcon><LogoutIcon fontSize="small" /></MenuIcon>로그아웃
        </MenuItem>
      </PopMenu>
    </Box>
  );
}

export default SideMenu;
