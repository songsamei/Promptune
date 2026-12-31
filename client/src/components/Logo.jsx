import { Box, useTheme } from '@mui/material';

function Logo({ height = 36 }) {
  const theme = useTheme();
  const src = theme.palette.mode === 'dark' ? '/logo-dark.png' : '/logo-light.png';
  return <Box component="img" src={src} alt="Promptune" sx={{ height, width: 'auto', display: 'block' }} />;
}

export default Logo;
