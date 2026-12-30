import { useState } from 'react';
import { Card, CardHeader, CardContent, CardActions, Box, Typography, IconButton, Avatar, Stack, Divider, Button, Tooltip } from '@mui/material';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import RepeatIcon from '@mui/icons-material/Repeat';
import SendOutlinedIcon from '@mui/icons-material/SendOutlined';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import QueueMusicIcon from '@mui/icons-material/QueueMusic';
import SongBox from './SongBox';
import { serverUrl, authHeader, fileUrl, timeAgo, avatarColor, formatCount } from '../utils';

// 글 종류별로 이름 옆에 붙는 말
const ACTION_TEXT = {
  NEW_SONG: '새 곡을 올렸어요',
  REMIX: '리믹스를 올렸어요',
  PLAYLIST: '플레이리스트를 공유했어요',
  REPOST: '리포스트했어요',
  QUOTE: '글을 인용했어요',
};

// 본문에서 #태그는 빼고 보여 준다 (태그는 아래에 따로 보여 줌)
function removeTags(text) {
  return (text || '').replace(/#[^\s#]+/g, '').replace(/\s+$/g, '').trim();
}

function PostCard({ post, isPlaying, onPlay }) {
  const [liked, setLiked] = useState(post.LIKED === 'Y');
  const [likeCnt, setLikeCnt] = useState(post.LIKE_CNT);

  const toggleLike = () => {
    fetch(`${serverUrl}/post/${post.POST_ID}/like`, { method: 'POST', headers: authHeader() })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setLiked(data.liked);
          setLikeCnt(data.likeCnt);
        }
      });
  };

  // 리포스트는 원래 글의 내용을 보여 준다
  const isRepost = post.POST_TYPE === 'REPOST';
  const text = removeTags(isRepost ? post.QUOTE_CONTENT : post.CONTENT);
  const tags = post.TAGS ? post.TAGS.split(' ') : [];

  return (
    <Card sx={{ '&:hover': { borderColor: 'custom.subtle' } }}>
      {/* 글쓴이 */}
      <CardHeader sx={{ pb: 0 }}
        avatar={
          <Avatar src={fileUrl(post.PROFILE_IMG)} sx={{ width: 42, height: 42, bgcolor: avatarColor(post.MEMBER_ID), fontWeight: 700, fontSize: 15 }}>
            {post.NICKNAME?.[0]}
          </Avatar>
        }
        title={post.NICKNAME}
        subheader={`@${post.HANDLE} · ${timeAgo(post.CREATED_AT)}${ACTION_TEXT[post.POST_TYPE] ? ` · ${ACTION_TEXT[post.POST_TYPE]}` : ''}`}
        action={<IconButton aria-label="더 보기"><MoreHorizIcon /></IconButton>}
        slotProps={{ title: { fontWeight: 700, fontSize: 15 }, subheader: { fontSize: 13, noWrap: true } }}
      />

      <CardContent sx={{ pt: 1.5, pb: 1 }}>
        {/* 인용·리포스트한 원래 글쓴이 */}
        {post.QUOTE_NICKNAME && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 1, color: 'text.secondary' }}>
            <RepeatIcon sx={{ fontSize: 16 }} />
            <Typography variant="body2" noWrap>
              {isRepost ? `${post.QUOTE_NICKNAME}님의 글` : `${post.QUOTE_NICKNAME}님의 글 인용 · "${removeTags(post.QUOTE_CONTENT)}"`}
            </Typography>
          </Box>
        )}

        {/* 본문 */}
        {text && <Typography sx={{ mb: 1.75, whiteSpace: 'pre-wrap', lineHeight: 1.75 }}>{text}</Typography>}

        {/* 곡 / 사진 / 플레이리스트 */}
        {post.SONG_ID && <SongBox post={post} isPlaying={isPlaying} onPlay={() => onPlay(post)} />}

        {post.IMAGE_URL && (
          <Box component="img" src={fileUrl(post.IMAGE_URL)} alt=""
            sx={{ width: '100%', maxHeight: 440, objectFit: 'cover', borderRadius: 3, display: 'block', bgcolor: 'custom.subtle' }} />
        )}

        {post.PLAYLIST_ID && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 1.75, borderRadius: 3, bgcolor: 'custom.surface2' }}>
            <Box sx={{ width: 64, height: 64, flexShrink: 0, borderRadius: 2, bgcolor: 'custom.subtle', color: 'primary.main',
              display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <QueueMusicIcon sx={{ fontSize: 34 }} />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography fontWeight={700} noWrap>{post.PLAYLIST_TITLE}</Typography>
              <Typography variant="body2" color="text.secondary" noWrap>
                플레이리스트 · 곡 {post.PLAYLIST_SONG_CNT}개{post.PLAYLIST_DESC ? ` · ${post.PLAYLIST_DESC}` : ''}
              </Typography>
            </Box>
          </Box>
        )}

        {/* 해시태그 */}
        {tags.length > 0 && (
          <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mt: 1.75 }}>
            {tags.map(tag => (
              <Typography key={tag} variant="body2" fontWeight={700} sx={{ color: 'custom.link', cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}>
                #{tag}
              </Typography>
            ))}
          </Stack>
        )}
      </CardContent>

      <Divider sx={{ mx: 2 }} />

      {/* 하트, 댓글 수, 리믹스 수, DM 공유 */}
      <CardActions sx={{ px: 1.5, py: 1 }}>
        <Button size="small" onClick={toggleLike} startIcon={liked ? <FavoriteIcon /> : <FavoriteBorderIcon />}
          sx={{ color: liked ? 'secondary.main' : 'text.secondary', fontWeight: 600,
            '& .MuiButton-startIcon': { transition: 'transform 0.2s' }, '&:active .MuiButton-startIcon': { transform: 'scale(1.3)' } }}>
          {formatCount(likeCnt)}
        </Button>
        <Tooltip title="댓글은 곧 열려요">
          <Button size="small" startIcon={<ChatBubbleOutlineIcon />} sx={{ color: 'text.secondary', fontWeight: 600 }}>
            {formatCount(post.COMMENT_CNT)}
          </Button>
        </Tooltip>
        {post.SONG_ID && (
          <Button size="small" startIcon={<RepeatIcon />} sx={{ color: 'text.secondary', fontWeight: 600 }}>
            리믹스 {post.REMIX_CNT}
          </Button>
        )}
        <Box sx={{ flexGrow: 1 }} />
        <Button size="small" startIcon={<SendOutlinedIcon />} sx={{ color: 'text.secondary', fontWeight: 600 }}>
          DM 공유
        </Button>
      </CardActions>
    </Card>
  );
}

export default PostCard;
