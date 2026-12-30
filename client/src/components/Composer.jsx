import { useRef, useState } from 'react';
import { Card, Avatar, InputBase, Button, Box, IconButton, Snackbar, Alert, Tooltip } from '@mui/material';
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined';
import CloseIcon from '@mui/icons-material/Close';
import { serverUrl, authHeader, fileUrl, avatarColor } from '../utils';

// 글쓰기 칸: 글 + 사진 1장. 다 쓰면 onPosted()로 피드를 새로 불러온다.
function Composer({ me, onPosted }) {
  const [content, setContent] = useState('');
  const [image, setImage] = useState(null);       // 고른 사진 파일
  const [preview, setPreview] = useState(null);   // 사진 미리보기 주소
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState(null);       // 아래에 잠깐 뜨는 알림 { type, text }
  const fileRef = useRef(null);

  const pickImage = (file) => {
    setImage(file);
    setPreview(file ? URL.createObjectURL(file) : null);
  };

  const submit = () => {
    if (!content.trim() && !image) return;

    // 사진을 같이 보내려면 JSON 대신 FormData를 써요 (서버는 multer로 받음)
    const formData = new FormData();
    formData.append('content', content);
    if (image) formData.append('image', image);

    setSending(true);
    fetch(`${serverUrl}/post`, { method: 'POST', headers: authHeader(), body: formData })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setContent('');
          pickImage(null);
          setToast({ type: 'success', text: '게시했어요!' });
          onPosted();
        } else {
          setToast({ type: 'error', text: data.message });
        }
      })
      .catch(() => setToast({ type: 'error', text: '서버에 연결하지 못했어요.' }))
      .finally(() => setSending(false));
  };

  return (
    <Card sx={{ p: 2, mb: 2.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Avatar src={fileUrl(me?.PROFILE_IMG)} sx={{ bgcolor: avatarColor(me?.MEMBER_ID), fontWeight: 700 }}>
          {me?.NICKNAME?.[0]}
        </Avatar>
        <InputBase value={content} onChange={e => setContent(e.target.value)} multiline maxRows={6}
          placeholder="오늘 만든 곡이나 작업 이야기를 들려주세요"
          sx={{ flexGrow: 1, px: 2, py: 1.1, borderRadius: 3, bgcolor: 'custom.surface2', fontSize: 15,
            border: 1, borderColor: 'transparent', transition: 'border-color 0.2s', '&.Mui-focused': { borderColor: 'primary.main' } }} />

        <input ref={fileRef} type="file" accept="image/*" hidden
          onChange={e => { pickImage(e.target.files[0] || null); e.target.value = ''; }} />
        <Button variant="outlined" color="inherit" startIcon={<ImageOutlinedIcon />} onClick={() => fileRef.current.click()}
          sx={{ height: 44, px: 2, borderColor: 'divider' }}>
          사진
        </Button>
        <Button variant="contained" onClick={submit} disabled={sending || (!content.trim() && !image)} sx={{ height: 44, px: 2.75 }}>
          게시
        </Button>
      </Box>

      {/* 고른 사진 미리보기 */}
      {preview && (
        <Box sx={{ position: 'relative', mt: 1.5, ml: 7, width: 160 }}>
          <Box component="img" src={preview} alt="" sx={{ width: 160, height: 110, objectFit: 'cover', borderRadius: 2, display: 'block' }} />
          <Tooltip title="사진 빼기">
            <IconButton size="small" onClick={() => pickImage(null)} aria-label="사진 빼기"
              sx={{ position: 'absolute', top: 4, right: 4, bgcolor: 'rgba(0,0,0,0.55)', color: '#fff', '&:hover': { bgcolor: 'rgba(0,0,0,0.75)' } }}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      )}

      <Snackbar open={!!toast} autoHideDuration={2500} onClose={() => setToast(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }} sx={{ mb: 10 }}>
        {toast && <Alert severity={toast.type} variant="filled" onClose={() => setToast(null)}>{toast.text}</Alert>}
      </Snackbar>
    </Card>
  );
}

export default Composer;
