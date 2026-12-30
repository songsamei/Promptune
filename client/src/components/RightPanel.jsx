import { useEffect, useState } from 'react';
import { Box, Card, Typography, List, ListItemButton, Avatar, Button, Link, Stack } from '@mui/material';
import { useNavigate } from 'react-router';
import { serverUrl, authHeader, fileUrl, formatCount, avatarColor, TOP_BAR_HEIGHT } from '../utils';

// 오른쪽 패널: 이번 주 차트 TOP 5 + 추천 창작자 + 사이트 링크
function RightPanel({ onPlay, onFollowChanged }) {
  const navigate = useNavigate();
  const [chart, setChart] = useState([]);
  const [creators, setCreators] = useState([]);
  const [followed, setFollowed] = useState({});   // { 회원번호: true } 내가 방금 팔로우한 사람

  useEffect(() => {
    fetch(`${serverUrl}/song/chart`)
      .then(res => res.json())
      .then(data => { if (data.success) setChart(data.list); });

    fetch(`${serverUrl}/member/recommend`, { headers: authHeader() })
      .then(res => res.json())
      .then(data => { if (data.success) setCreators(data.list); });
  }, []);

  const toggleFollow = (memberId) => {
    fetch(`${serverUrl}/member/${memberId}/follow`, { method: 'POST', headers: authHeader() })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setFollowed(prev => ({ ...prev, [memberId]: data.following }));
          onFollowChanged();
        }
      });
  };

  return (
    <Box component="aside" sx={{
      width: 320, flexShrink: 0, display: { xs: 'none', lg: 'block' },
      position: 'sticky', top: TOP_BAR_HEIGHT, alignSelf: 'flex-start', p: 3, pl: 0,
    }}>
      {/* 이번 주 차트 (최근 7일, 30초 이상 들은 재생만) */}
      <Card sx={{ p: 2, mb: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
          <Typography variant="h6" fontWeight={700} sx={{ fontSize: 18 }}>이번 주 차트 TOP 5</Typography>
          <Link component="button" variant="body2" underline="hover" onClick={() => navigate('/chart')}
            sx={{ color: 'custom.link', fontWeight: 700 }}>
            전체 보기
          </Link>
        </Box>

        <List dense disablePadding>
          {chart.map((song, index) => (
            <ListItemButton key={song.SONG_ID} onClick={() => onPlay(song, chart)} sx={{ borderRadius: 2, px: 0.5, gap: 1.5 }}>
              <Typography fontWeight={800} sx={{ width: 16, textAlign: 'center', color: index < 3 ? 'primary.main' : 'text.secondary' }}>{index + 1}</Typography>
              <Avatar variant="rounded" src={fileUrl(song.COVER_URL)} sx={{ width: 38, height: 38, bgcolor: '#3B2C8F' }}>♪</Avatar>
              <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                <Typography variant="body2" fontWeight={700} noWrap>{song.TITLE}</Typography>
                <Typography variant="caption" color="text.secondary" noWrap component="div">{song.NICKNAME}</Typography>
              </Box>
              <Typography variant="caption" color="text.secondary">{formatCount(song.PLAY_CNT)}</Typography>
            </ListItemButton>
          ))}
          {chart.length === 0 && (
            <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>이번 주 재생 기록이 아직 없어요</Typography>
          )}
        </List>
      </Card>

      {/* 추천 창작자 */}
      <Card sx={{ p: 2 }}>
        <Typography variant="h6" fontWeight={700} sx={{ fontSize: 18, mb: 1 }}>추천 창작자</Typography>
        <Stack spacing={1.5}>
          {creators.map(creator => {
            const isFollowing = !!followed[creator.MEMBER_ID];
            return (
              <Box key={creator.MEMBER_ID} sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                <Avatar src={fileUrl(creator.PROFILE_IMG)} sx={{ width: 36, height: 36, bgcolor: avatarColor(creator.MEMBER_ID), fontWeight: 700, fontSize: 14 }}>
                  {creator.NICKNAME?.[0]}
                </Avatar>
                <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                  <Typography variant="body2" fontWeight={700} noWrap>{creator.NICKNAME}</Typography>
                  <Typography variant="caption" color="text.secondary" noWrap component="div">
                    @{creator.HANDLE}{creator.GENRES ? ` · ${creator.GENRES}` : ''}
                  </Typography>
                </Box>
                <Button size="small" variant={isFollowing ? 'outlined' : 'contained'} onClick={() => toggleFollow(creator.MEMBER_ID)}
                  sx={{ borderRadius: 999, minWidth: 68, flexShrink: 0 }}>
                  {isFollowing ? '팔로잉' : '팔로우'}
                </Button>
              </Box>
            );
          })}
          {creators.length === 0 && (
            <Typography variant="body2" color="text.secondary">추천할 창작자가 아직 없어요</Typography>
          )}
        </Stack>
      </Card>

      {/* 사이트 링크 (아직 페이지는 없음) */}
      <Box sx={{ mt: 2, px: 0.5, color: 'text.secondary' }}>
        <Stack direction="row" useFlexGap flexWrap="wrap" sx={{ columnGap: 1.5, rowGap: 0.25 }}>
          {['소개', '이용약관', '개인정보처리방침', '공지사항', '고객센터'].map(label => (
            <Typography key={label} variant="caption">{label}</Typography>
          ))}
        </Stack>
        <Typography variant="caption" component="div" sx={{ mt: 0.5 }}>© 2026 Promptune</Typography>
      </Box>
    </Box>
  );
}

export default RightPanel;
