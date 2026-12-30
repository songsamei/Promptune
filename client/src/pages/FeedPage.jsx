import { useEffect, useRef, useState } from 'react';
import { Stack, Typography, CircularProgress, Box, ToggleButtonGroup, ToggleButton, Card, Skeleton } from '@mui/material';
import PostCard from '../components/PostCard';
import Composer from '../components/Composer';
import { serverUrl, authHeader } from '../utils';

const PAGE_SIZE = 5;   // 한 번에 불러올 글 수

// 처음 불러올 때 보여 주는 회색 자리 표시 (MUI Skeleton)
function PostSkeleton() {
  return (
    <Card sx={{ p: 2.5 }}>
      <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', mb: 2 }}>
        <Skeleton variant="circular" width={42} height={42} />
        <Box sx={{ flexGrow: 1 }}>
          <Skeleton width="30%" />
          <Skeleton width="45%" height={16} />
        </Box>
      </Box>
      <Skeleton width="80%" sx={{ mb: 1.5 }} />
      <Skeleton variant="rounded" height={120} />
    </Card>
  );
}

// 게시글 줄에서 플레이어가 쓰는 곡 정보만 뽑는다
function toSong(post) {
  return {
    SONG_ID: post.SONG_ID,
    TITLE: post.TITLE,
    AUDIO_URL: post.AUDIO_URL,
    COVER_URL: post.COVER_URL,
    DURATION_SEC: post.DURATION_SEC,
    NICKNAME: post.SONG_NICKNAME,
  };
}

// 홈 피드: 팔로잉/추천 탭 + 글쓰기 + 게시글 목록(무한 스크롤)
// feedVersion: 오른쪽에서 팔로우를 바꾸면 숫자가 올라가고, 그때 피드를 새로 불러온다
function FeedPage({ me, currentSong, onPlay, feedVersion }) {
  const [tab, setTab] = useState('following');
  const [posts, setPosts] = useState([]);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const pageRef = useRef(1);         // 다음에 불러올 페이지 번호
  const loadingRef = useRef(false);  // 같은 페이지를 두 번 부르지 않게 막는 표시
  const requestRef = useRef(0);      // 탭을 바꾸면 올라가는 번호 (예전 탭의 늦은 응답은 버린다)
  const bottomRef = useRef(null);    // 목록 맨 아래의 투명한 표시

  // 처음부터 다시 불러오기
  const reset = () => {
    requestRef.current += 1;
    pageRef.current = 1;
    loadingRef.current = false;
    setLoading(false);
    setPosts([]);
    setHasMore(true);
    setReloadKey(k => k + 1);
  };

  const changeTab = (e, value) => {
    if (!value || value === tab) return;
    setTab(value);
    reset();
  };

  // 팔로우가 바뀌면 다시 불러오기 (처음 화면이 열릴 때는 빼고)
  const firstRef = useRef(true);
  useEffect(() => {
    if (firstRef.current) { firstRef.current = false; return; }
    reset();
  }, [feedVersion]);

  const loadMore = () => {
    if (loadingRef.current || !hasMore) return;
    const requestId = requestRef.current;
    loadingRef.current = true;
    setLoading(true);

    fetch(`${serverUrl}/post?tab=${tab}&page=${pageRef.current}&size=${PAGE_SIZE}`, { headers: authHeader() })
      .then(res => res.json())
      .then(data => {
        if (requestId !== requestRef.current) return;   // 그사이 탭이 바뀌었으면 버림
        if (data.success) {
          setPosts(prev => [...prev, ...data.list]);
          setHasMore(data.hasMore);
          pageRef.current += 1;
        } else {
          setHasMore(false);
        }
      })
      .catch(() => setHasMore(false))
      .finally(() => {
        if (requestId !== requestRef.current) return;
        loadingRef.current = false;
        setLoading(false);
      });
  };

  // 맨 아래 표시가 화면에 보이면 다음 페이지를 불러온다 (IntersectionObserver)
  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) loadMore();
    });
    if (bottomRef.current) observer.observe(bottomRef.current);
    return () => observer.disconnect();
  }, [posts.length, hasMore, tab, reloadKey]);

  // 곡 재생: 지금 피드에 보이는 곡들을 재생 목록으로 (같은 곡은 한 번만)
  const playFromPost = (post) => {
    const songs = [];
    posts.forEach(p => {
      if (p.SONG_ID && !songs.some(s => s.SONG_ID === p.SONG_ID)) songs.push(toSong(p));
    });
    onPlay(toSong(post), songs);
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2.5 }}>
        <Typography variant="h5" fontWeight={700}>홈</Typography>
        <ToggleButtonGroup value={tab} exclusive onChange={changeTab} size="small"
          sx={{ p: 0.5, borderRadius: 999, border: 1, borderColor: 'divider', bgcolor: 'background.paper',
            '& .MuiToggleButton-root': { border: 0, borderRadius: '999px !important', px: 2.25, py: 0.75, fontWeight: 700, fontSize: 14 },
            '& .MuiToggleButton-root.Mui-selected, & .MuiToggleButton-root.Mui-selected:hover': {
              bgcolor: 'primary.main', color: 'primary.contrastText' } }}>
          <ToggleButton value="following">팔로잉</ToggleButton>
          <ToggleButton value="recommend">추천</ToggleButton>
        </ToggleButtonGroup>
      </Box>

      <Composer me={me} onPosted={() => { if (tab !== 'following') setTab('following'); reset(); }} />

      <Stack spacing={2.5}>
        {loading && posts.length === 0 && [1, 2].map(n => <PostSkeleton key={n} />)}
        {posts.map(post => (
          <PostCard key={post.POST_ID} post={post}
            isPlaying={!!post.SONG_ID && currentSong?.SONG_ID === post.SONG_ID}
            onPlay={playFromPost} />
        ))}
      </Stack>

      {!loading && !hasMore && posts.length === 0 && (
        <Card sx={{ p: 4, textAlign: 'center' }}>
          <Typography fontWeight={700} sx={{ mb: 0.5 }}>
            {tab === 'following' ? '아직 팔로잉 피드가 비어 있어요' : '아직 올라온 글이 없어요'}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {tab === 'following' ? '추천 탭이나 오른쪽 추천 창작자에서 마음에 드는 사람을 팔로우해 보세요.' : '첫 글을 남겨 보세요.'}
          </Typography>
        </Card>
      )}

      <Box ref={bottomRef} sx={{ py: 4, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 1.5, color: 'text.secondary' }}>
        {loading && posts.length > 0 && <><CircularProgress size={18} /><Typography variant="body2">피드를 더 불러오는 중</Typography></>}
        {!loading && !hasMore && posts.length > 0 && <Typography variant="body2">모든 글을 다 봤어요</Typography>}
      </Box>
    </Box>
  );
}

export default FeedPage;
