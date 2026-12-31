import { useEffect, useState } from 'react';
import {
    Box, Button, Card, CardContent, FormControlLabel, Switch, TextField, Typography, Alert,
    Dialog, DialogTitle, DialogContent, DialogActions
} from '@mui/material';
import { serverUrl, authHeader, NICKNAME_MAX } from '../utils';

const BIO_MAX = 150;

function MyPage({ me, onSaved, onWithdrawn }) {
    const [nickname, setNickname] = useState('');
    const [bio, setBio] = useState('');
    const [emailPublic, setEmailPublic] = useState(false);
    const [emailNotify, setEmailNotify] = useState(true);
    const [result, setResult] = useState(null);

    const [openLeave, setOpenLeave] = useState(false);
    const [leaveInput, setLeaveInput] = useState('');
    const [leaveError, setLeaveError] = useState('');
    const isLocal = me && me.PROVIDER === 'LOCAL';
    console.log('내 정보', me, 'isLocal:', isLocal);

    const leave = () => {
        fetch(`${serverUrl}/member/me`, {
            method: 'DELETE',
            headers: { 'Content-type': 'application/json', ...authHeader() },
            body: JSON.stringify(isLocal ? { password: leaveInput } : { confirmText: leaveInput }),
        })
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    alert(data.message);
                    onWithdrawn();
                } else {
                    setLeaveError(data.message);
                }
            });
    };

    useEffect(() => {
        if (!me) return;
        setNickname(me.NICKNAME || '');
        setBio(me.BIO || '');
        setEmailPublic(me.EMAIL_PUBLIC === 'Y');
        setEmailNotify(me.EMAIL_NOTIFY === 'Y');
    }, [me]);

    const save = () => {
        fetch(`${serverUrl}/member/me`, {
            method: 'PUT',
            headers: { 'Content-type': 'application/json', ...authHeader() },
            body: JSON.stringify({
                nickname, bio,
                emailPublic: emailPublic ? 'Y' : 'N',
                emailNotify: emailNotify ? 'Y' : 'N',
            }),
        })
            .then(res => res.json())
            .then(data => {
                setResult({ type: data.success ? 'success' : 'error', text: data.message });
                if (data.success) onSaved();
            });
    };

    if (!me) return null;

    return (
        <Card>
            <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Typography variant="h6">프로필 수정</Typography>
                <Typography variant="body2" color="text.secondary">
                    @{me.HANDLE} · {me.EMAIL}
                </Typography>

                <TextField label="닉네임" value={nickname} onChange={e => setNickname(e.target.value)}
                    slotProps={{ htmlInput: { maxLength: NICKNAME_MAX } }}
                    helperText={`${nickname.length}/${NICKNAME_MAX}`} />

                <TextField label="소개글" value={bio} onChange={e => setBio(e.target.value)}
                    multiline minRows={3}
                    slotProps={{ htmlInput: { maxLength: BIO_MAX } }}
                    helperText={`${bio.length}/${BIO_MAX}`} />

                <FormControlLabel label="프로필에 이메일 보여 주기"
                    control={<Switch checked={emailPublic} onChange={e => setEmailPublic(e.target.checked)} />} />
                <FormControlLabel label="알림 메일 받기"
                    control={<Switch checked={emailNotify} onChange={e => setEmailNotify(e.target.checked)} />} />

                {result && <Alert severity={result.type}>{result.text}</Alert>}

                <Box>
                    <Button variant="contained" onClick={save}>저장하기</Button>
                </Box>
            </CardContent>
            <CardContent sx={{ borderTop: 1, borderColor: 'divider' }}>
                <Typography variant="subtitle1" color="error">회원탈퇴</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    탈퇴하면 프로필 정보가 지워지고 되돌릴 수 없어요.
                </Typography>
                <Button color="error" variant="outlined" onClick={() => setOpenLeave(true)}>탈퇴하기</Button>
            </CardContent>

            <Dialog open={openLeave} onClose={() => setOpenLeave(false)}>
                <DialogTitle>정말 탈퇴할까요?</DialogTitle>
                <DialogContent>
                    <Typography variant="body2" sx={{ mb: 2 }}>
                        {isLocal ? '본인 확인을 위해 비밀번호를 입력해 주세요.' : "확인을 위해 '탈퇴'라고 입력해 주세요."}
                    </Typography>
                    <TextField fullWidth autoFocus
                        type={isLocal ? 'password' : 'text'}
                        label={isLocal ? '비밀번호' : "'탈퇴' 입력"}
                        value={leaveInput}
                        onChange={e => { setLeaveInput(e.target.value); setLeaveError(''); }}
                        error={!!leaveError} helperText={leaveError} />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpenLeave(false)}>취소</Button>
                    <Button color="error" variant="contained" onClick={leave} disabled={!leaveInput}>탈퇴하기</Button>
                </DialogActions>
            </Dialog>
        </Card>
    );
}

export default MyPage;