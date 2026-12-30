import { useEffect, useRef, useState } from 'react';
import { Box, IconButton, Slider, Typography, Avatar, Paper } from '@mui/material';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import PauseIcon from '@mui/icons-material/Pause';
import SkipPreviousIcon from '@mui/icons-material/SkipPrevious';
import SkipNextIcon from '@mui/icons-material/SkipNext';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import QueueMusicIcon from '@mui/icons-material/QueueMusic';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';
import VolumeOffIcon from '@mui/icons-material/VolumeOff';
import { serverUrl, fileUrl, formatTime, authHeader, PLAYER_HEIGHT } from '../utils';

// 화면 아래에 늘 붙어 있는 플레이어
// - 이전/다음: 곡을 고른 목록(피드나 차트) 안에서 움직여요
// - 30초 이상 들으면 서버에 재생 기록을 한 번 보낸다 (차트에 반영)
// - 하트: 곡 하트 (SONG_LIKE)
function PlayerBar({ song, hasPrev, hasNext, onPrev, onNext }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(Number(localStorage.getItem('volume') ?? 0.8));
  const [liked, setLiked] = useState(false);

  const listenedRef = useRef(0);     // 실제로 들은 초 (건너뛴 구간은 안 셈)
  const lastTimeRef = useRef(0);
  const sentRef = useRef(false);     // 이 곡의 재생 기록을 보냈는지

  // 곡이 바뀌면 처음부터 재생하고, 하트 상태를 가져온다
  useEffect(() => {
    if (!song) return;
    const audio = audioRef.current;
    audio.src = fileUrl(song.AUDIO_URL);
    audio.play().catch(() => setPlaying(false));
    listenedRef.current = 0;
    lastTimeRef.current = 0;
    sentRef.current = false;
    setCurrent(0);

    fetch(`${serverUrl}/song/${song.SONG_ID}/like`, { headers: authHeader() })
      .then(res => res.json())
      .then(data => { if (data.success) setLiked(data.liked); });
  }, [song]);

  // 볼륨 바꾸기 (다음에 와도 그대로 쓰게 저장)
  useEffect(() => {
    audioRef.current.volume = volume;
    localStorage.setItem('volume', volume);
  }, [volume]);

  const sendPlay = () => {
    sentRef.current = true;
    fetch(`${serverUrl}/song/${song.SONG_ID}/play`, {
      method: 'POST',
      headers: { 'Content-type': 'application/json', ...authHeader() },
      body: JSON.stringify({ listenedSec: listenedRef.current, source: 'FEED' })
    });
  };

  const onTimeUpdate = () => {
    const now = audioRef.current.currentTime;
    const diff = now - lastTimeRef.current;
    if (diff > 0 && diff < 2) listenedRef.current += diff;   // 2초보다 크게 뛰면 건너뛴 것
    lastTimeRef.current = now;
    setCurrent(now);

    if (!sentRef.current && listenedRef.current >= 30) sendPlay();
  };

  const togglePlay = () => {
    if (!song) return;
    if (playing) audioRef.current.pause();
    else audioRef.current.play();
  };

  const toggleLike = () => {
    if (!song) return;
    fetch(`${serverUrl}/song/${song.SONG_ID}/like`, { method: 'POST', headers: authHeader() })
      .then(res => res.json())
      .then(data => { if (data.success) setLiked(data.liked); });
  };

  return (
    <Paper square elevation={0} sx={{
      position: 'fixed', left: 0, right: 0, bottom: 0, height: PLAYER_HEIGHT, zIndex: 1200,
      display: 'flex', alignItems: 'center', gap: 3, px: 3, borderTop: 1, borderColor: 'divider',
      bgcolor: theme => `${theme.palette.background.default}EB`, backdropFilter: 'blur(12px)',
      '& .MuiSlider-root:hover .MuiSlider-thumb': { opacity: 1 },
    }}>
      <audio ref={audioRef}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => { if (hasNext) onNext(); }}
        onTimeUpdate={onTimeUpdate}
        onLoadedMetadata={() => setDuration(audioRef.current.duration)} />

      {/* 왼쪽: 곡 정보 + 하트 */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, width: 300, minWidth: 0 }}>
        <Avatar variant="rounded" src={fileUrl(song?.COVER_URL)} sx={{ width: 52, height: 52, borderRadius: 2, bgcolor: '#3B2C8F' }}>♪</Avatar>
        <Box sx={{ minWidth: 0, flexGrow: 1 }}>
          <Typography fontWeight={700} noWrap>{song ? song.TITLE : '재생 중인 곡이 없어요'}</Typography>
          <Typography variant="body2" color="text.secondary" noWrap>{song?.NICKNAME}</Typography>
        </Box>
        <IconButton onClick={toggleLike} disabled={!song} aria-label="곡 하트" sx={{ color: 'secondary.main' }}>
          {liked ? <FavoriteIcon /> : <FavoriteBorderIcon />}
        </IconButton>
      </Box>

      {/* 가운데: 이전 · 재생 · 다음 + 진행 바 */}
      <Box sx={{ flexGrow: 1, maxWidth: 560, mx: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <IconButton onClick={onPrev} disabled={!hasPrev} aria-label="이전 곡"><SkipPreviousIcon /></IconButton>
          <IconButton onClick={togglePlay} disabled={!song} aria-label={playing ? '일시정지' : '재생'}
            sx={{ width: 46, height: 46, bgcolor: 'text.primary', color: 'background.default',
              '&:hover': { bgcolor: 'text.primary', transform: 'scale(1.06)' } }}>
            {playing ? <PauseIcon /> : <PlayArrowIcon />}
          </IconButton>
          <IconButton onClick={onNext} disabled={!hasNext} aria-label="다음 곡"><SkipNextIcon /></IconButton>
        </Box>
        <Box sx={{ width: '100%', display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Typography variant="caption" color="text.secondary" sx={{ width: 36, textAlign: 'right' }}>{formatTime(current)}</Typography>
          <Slider size="small" value={current} max={duration || 1} disabled={!song} sx={{ py: 0.5 }}
            onChange={(e, value) => {
              audioRef.current.currentTime = value;
              lastTimeRef.current = value;
            }} />
          <Typography variant="caption" color="text.secondary" sx={{ width: 36 }}>{formatTime(duration)}</Typography>
        </Box>
      </Box>

      {/* 오른쪽: 재생 목록(아직 모양만) + 볼륨 */}
      <Box sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', gap: 1, width: 220, justifyContent: 'flex-end' }}>
        <IconButton aria-label="재생 목록"><QueueMusicIcon /></IconButton>
        <IconButton onClick={() => setVolume(volume > 0 ? 0 : 0.8)} aria-label="음소거">
          {volume > 0 ? <VolumeUpIcon /> : <VolumeOffIcon />}
        </IconButton>
        <Slider size="small" value={volume} min={0} max={1} step={0.01} onChange={(e, value) => setVolume(value)}
          aria-label="볼륨" sx={{ width: 100 }} />
      </Box>
    </Paper>
  );
}

export default PlayerBar;
