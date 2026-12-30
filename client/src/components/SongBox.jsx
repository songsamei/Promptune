import { Box, Typography, Chip, IconButton, Stack, Link } from '@mui/material';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import BarChartIcon from '@mui/icons-material/BarChart';
import RepeatIcon from '@mui/icons-material/Repeat';
import MusicNoteIcon from '@mui/icons-material/MusicNote';
import CallSplitIcon from '@mui/icons-material/CallSplit';
import { fileUrl, formatTime, formatCount } from '../utils';

// 게시글 안에 들어가는 곡 카드 (커버, 제목, 장르·AI 도구, 길이·재생 수, 프롬프트 또는 원곡, 재생 버튼)
// isPlaying: 지금 플레이어에 올라간 곡이면 테두리로 표시
function SongBox({ post, isPlaying, onPlay }) {
  const isRemix = !!post.PARENT_SONG_ID;
  // 커버가 없을 때 보여 줄 아이콘
  const FallbackIcon = isRemix ? RepeatIcon : post.POST_TYPE === 'NEW_SONG' ? BarChartIcon : MusicNoteIcon;

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 1.75, borderRadius: 3, bgcolor: 'custom.surface2',
      boxShadow: theme => isPlaying ? `inset 0 0 0 2px ${theme.palette.primary.main}` : 'none',
      transition: 'box-shadow 0.2s', '&:hover .play-button': { transform: 'scale(1.08)' } }}>
      {/* 커버 */}
      <Box sx={{ width: 92, height: 92, flexShrink: 0, borderRadius: 2, overflow: 'hidden', position: 'relative',
        bgcolor: isRemix ? '#14544A' : '#3B2C8F', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
        <FallbackIcon sx={{ fontSize: 44 }} />
        {post.COVER_URL && (
          <img src={fileUrl(post.COVER_URL)} alt="" width={92} height={92}
            style={{ position: 'absolute', inset: 0, objectFit: 'cover' }}
            onError={e => { e.currentTarget.style.display = 'none'; }} />
        )}
      </Box>

      {/* 곡 정보 */}
      <Box sx={{ minWidth: 0, flexGrow: 1 }}>
        <Typography variant="h6" fontWeight={700} noWrap sx={{ fontSize: 19 }}>{post.TITLE}</Typography>

        <Stack direction="row" spacing={0.75} alignItems="center" useFlexGap flexWrap="wrap" sx={{ my: 0.5 }}>
          {post.GENRE_NAME && (
            <Chip size="small" label={post.GENRE_NAME} sx={{ bgcolor: 'custom.subtle', color: 'primary.main', fontWeight: 700 }} />
          )}
          {post.AI_TOOL_NAME && (
            <Chip size="small" variant="outlined" label={post.AI_TOOL_NAME} />
          )}
          <Typography variant="body2" color="text.secondary">
            {formatTime(post.DURATION_SEC)} · 재생 {formatCount(post.PLAY_CNT)}
          </Typography>
        </Stack>

        {isRemix ? (
          <Stack direction="row" spacing={0.5} alignItems="center" sx={{ color: 'text.secondary' }}>
            <CallSplitIcon sx={{ fontSize: 16 }} />
            <Typography variant="body2" noWrap>
              원곡{' '}
              <Link component="span" underline="always" sx={{ color: 'custom.link', cursor: 'pointer' }}>
                {post.PARENT_TITLE} · {post.PARENT_NICKNAME}
              </Link>
            </Typography>
          </Stack>
        ) : post.PROMPT && (
          <Typography variant="body2" color="text.secondary" noWrap>프롬프트 {post.PROMPT}</Typography>
        )}
      </Box>

      {/* 재생 버튼 */}
      <IconButton className="play-button" onClick={onPlay} aria-label={`${post.TITLE} 재생`}
        sx={{ width: 50, height: 50, flexShrink: 0, bgcolor: 'primary.main', color: 'primary.contrastText',
          boxShadow: theme => `0 4px 14px ${theme.palette.primary.main}55`, '&:hover': { bgcolor: 'primary.main' } }}>
        <PlayArrowIcon />
      </IconButton>
    </Box>
  );
}

export default SongBox;
