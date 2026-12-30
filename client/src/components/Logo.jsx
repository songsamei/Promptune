import { Box, useTheme } from '@mui/material';

// 로고 그림: 다크 모드는 흰 글자(logo-dark.png), 라이트 모드는 검은 글자(logo-light.png)
// 파일은 client/public 폴더에 있어요.
function Logo({ height = 36 }) {
  const theme = useTheme();
  const src = theme.palette.mode === 'dark' ? '/logo-dark.png' : '/logo-light.png';
  return <Box component="img" src={src} alt="Promptune" sx={{ height, width: 'auto', display: 'block' }} />;
}

export default Logo;
