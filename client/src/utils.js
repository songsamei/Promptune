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

// 가입 규칙 (서버 auth.js, DB CHECK와 같게 맞춤)
export const HANDLE_RULE = /^[A-Za-z0-9_]{3,20}$/;  // 영문 대소문자, 숫자, _ 3~20자
export const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/; // 영문+숫자 8자 이상
export const HANDLE_HELP = "영문, 숫자, _ 로 3~20자"; // 안내 문구도 한 곳에서 씀