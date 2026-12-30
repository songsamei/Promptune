import { createTheme, alpha } from '@mui/material';

// Promptune 색 (Figma 디자인 가이드의 Electric Purple)
// 라이트 모드 버튼은 글자가 잘 보이게 #6A47F5, 다크 모드 버튼은 #9B85FF
export const BRAND = '#7C5CFF';
export const ACCENT = '#FF4D8D';

export function makeTheme(mode) {
  const dark = mode === 'dark';

  const primary = dark ? '#9B85FF' : '#6A47F5';
  const border = dark ? '#2E2E3A' : '#E6E4EE';
  const paper = dark ? '#18181F' : '#FFFFFF';

  return createTheme({
    palette: {
      mode,
      primary: { main: primary, contrastText: dark ? '#0F0F14' : '#FFFFFF' },
      secondary: { main: dark ? '#FF6B9E' : ACCENT, contrastText: '#FFFFFF' },
      background: { default: dark ? '#0F0F14' : '#FAFAFC', paper },
      text: dark
        ? { primary: '#F4F3F8', secondary: '#B4B2C5', disabled: '#6E6C80' }
        : { primary: '#1B1A24', secondary: '#6B6880', disabled: '#A9A7B8' },
      divider: border,
      // 직접 만든 색: sx에서 bgcolor: 'custom.surface2' 처럼 써요
      custom: dark
        ? { surface2: '#22222B', subtle: '#2A2340', link: '#9B85FF', hover: '#1E1E27' }
        : { surface2: '#F3F2F8', subtle: '#EFEBFF', link: '#6A47F5', hover: '#F7F6FB' },
    },
    shape: { borderRadius: 12 },
    typography: {
      fontFamily: "'Noto Sans KR', sans-serif",
      h5: { fontWeight: 700, letterSpacing: '-0.3px' },
      h6: { fontWeight: 700, letterSpacing: '-0.2px' },
      button: { fontWeight: 700, textTransform: 'none' },
      body1: { fontSize: 15 },
    },
    // 컴포넌트마다 기본 모양을 한 번에 정해 둔다 (화면 코드에서 sx를 덜 써도 돼요)
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: { scrollbarColor: `${border} transparent` },
        },
      },
      MuiPaper: {
        styleOverrides: { root: { backgroundImage: 'none' } },
      },
      MuiCard: {
        defaultProps: { variant: 'outlined' },
        styleOverrides: {
          root: {
            borderRadius: 18,
            borderColor: border,
            boxShadow: dark ? 'none' : '0 1px 2px rgba(27, 26, 36, 0.04), 0 4px 16px rgba(27, 26, 36, 0.04)',
            transition: 'border-color 0.2s, box-shadow 0.2s',
          },
        },
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: { borderRadius: 10 },
          sizeLarge: { height: 48, fontSize: 16 },
          outlined: { borderColor: border },
        },
      },
      MuiIconButton: {
        styleOverrides: { root: { transition: 'transform 0.15s, background-color 0.2s' } },
      },
      MuiChip: {
        styleOverrides: { root: { fontWeight: 600, borderRadius: 8 } },
      },
      MuiTooltip: {
        defaultProps: { arrow: true },
        styleOverrides: { tooltip: { fontSize: 12, fontWeight: 500 } },
      },
      MuiTextField: {
        defaultProps: { variant: 'outlined' },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: { borderRadius: 12, backgroundColor: paper },
          notchedOutline: { borderColor: border },
        },
      },
      MuiListItemButton: {
        styleOverrides: {
          root: {
            borderRadius: 12,
            '&.Mui-selected': { backgroundColor: alpha(primary, dark ? 0.16 : 0.1), color: primary },
            '&.Mui-selected:hover': { backgroundColor: alpha(primary, dark ? 0.22 : 0.14) },
            '&.Mui-selected .MuiListItemIcon-root': { color: primary },
          },
        },
      },
      MuiListSubheader: {
        styleOverrides: {
          root: { backgroundColor: 'transparent', fontSize: 12, fontWeight: 700, lineHeight: '32px', letterSpacing: '0.4px' },
        },
      },
      MuiTab: {
        styleOverrides: {
          root: { minHeight: 40, minWidth: 0, padding: '8px 16px', fontWeight: 600, fontSize: 15, zIndex: 1, borderRadius: 999 },
        },
      },
      MuiSlider: {
        styleOverrides: {
          root: { height: 4 },
          thumb: {
            width: 12, height: 12, transition: 'opacity 0.2s', opacity: 0,
            '&:hover, &.Mui-focusVisible, &.Mui-active': { boxShadow: `0 0 0 6px ${alpha(primary, 0.2)}` },
          },
          rail: { opacity: 1, backgroundColor: border },
        },
      },
      MuiSkeleton: {
        styleOverrides: { root: { backgroundColor: dark ? '#22222B' : '#ECEAF3' } },
      },
    },
  });
}
