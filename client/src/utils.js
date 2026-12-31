// 여러 화면에서 같이 쓰는 작은 함수들

export const serverUrl = import.meta.env.VITE_SERVER_URL;

// 화면 위 바와 아래 플레이어 높이 (여러 화면에서 같이 쓴다)
export const TOP_BAR_HEIGHT = 72;
export const PLAYER_HEIGHT = 84;

// "/uploads/cover/a.jpg" 같은 DB 경로를 서버 주소가 붙은 전체 주소로 바꾼다.
export function fileUrl(path) {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  return `${serverUrl}${path}`;
}

// 로그인 토큰을 헤더에 붙여서 보낼 때 쓴다.
export function authHeader() {
  return { Authorization: `Bearer ${localStorage.getItem('token')}` };
}

// 154 → "2:34"
export function formatTime(sec) {
  const s = Math.floor(sec || 0);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// 23000 → "2.3만", 9870 → "9,870"
export function formatCount(n) {
  const num = Number(n) || 0;
  if (num >= 10000) return `${(num / 10000).toFixed(1).replace('.0', '')}만`;
  return num.toLocaleString('ko-KR');
}

// 날짜 → "3분 전", "2시간 전", "어제", "3일 전"
export function timeAgo(dateString) {
  const diff = (Date.now() - new Date(dateString).getTime()) / 1000;
  if (diff < 60) return '방금 전';
  if (diff < 3600) return `${Math.floor(diff / 60)}분 전`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}시간 전`;
  if (diff < 86400 * 2) return '어제';
  if (diff < 86400 * 30) return `${Math.floor(diff / 86400)}일 전`;
  return new Date(dateString).toLocaleDateString('ko-KR');
}

// 회원 번호로 늘 같은 프로필 색을 고른다 (프로필 사진이 없을 때)
const AVATAR_COLORS = ['#7C5CFF', '#0E8F7E', '#C2570C', '#D61F69', '#2563EB', '#7E22CE'];
export function avatarColor(memberId) {
  return AVATAR_COLORS[(Number(memberId) || 0) % AVATAR_COLORS.length];
}

// 가입 규칙
export const HANDLE_RULE = /^[A-Za-z0-9_]{3,20}$/;  // 영문 대소문자, 숫자, _ 3~20자
export const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/; // 영문+숫자 8자 이상
export const NICKNAME_MAX = 15; // 닉네임 최대 길이 (DB 칸 크기와 같음)
export const HANDLE_HELP = "영문, 숫자, _ 로 3~20자"; // 안내 문구도 한 곳에서 씀

// 아이디 안내
export function handleMessage(handle) {
  if (handle === '') return { text: HANDLE_HELP, error: false };
  if (handle.length < 3) return { text: `${3 - handle.length}자 더 입력해 주세요`, error: true };
  if (!HANDLE_RULE.test(handle)) return { text: `${HANDLE_HELP}만 쓸 수 있어요`, error: true };
  return { text: '사용할 수 있는 모양이에요', error: false };
}

// 비밀번호 안내
export function passwordMessage(password) {
  if (password === '') return { text: '영문과 숫자를 섞어 8자 이상', error: false };
  if (password.length < 8) return { text: `${8 - password.length}자 더 입력해 주세요`, error: true };
  if (!PASSWORD_RULE.test(password)) return { text: '영문과 숫자를 둘 다 넣어 주세요', error: true };
  return { text: '좋아요!', error: false };
}

// 비밀번호 확인 안내
export function password2Message(password, password2) {
  if (password2 === '') return { text: ' ', error: false }; // 빈 줄을 둬서 칸이 들썩이지 않게 함
  if (password !== password2) return { text: '비밀번호가 서로 달라요', error: true };
  return { text: '비밀번호가 같아요', error: false };
}

// 닉네임 안내
export function nicknameMessage(nickname) {
  const len = nickname.trim().length;
  if (len > NICKNAME_MAX) return { text: `${NICKNAME_MAX}자까지 쓸 수 있어요 (지금 ${len}자)`, error: true };
  return { text: `${len}/${NICKNAME_MAX}자`, error: false }; // 몇 자 썼는지 보여 줌
}
