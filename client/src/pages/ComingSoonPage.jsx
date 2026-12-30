import { Card, Typography, Box } from '@mui/material';
import ConstructionOutlinedIcon from '@mui/icons-material/ConstructionOutlined';

// 아직 만들지 않은 화면에 잠깐 보여 주는 안내
function ComingSoonPage({ title }) {
  return (
    <Box>
      <Typography variant="h5" sx={{ mb: 2.5 }}>{title}</Typography>
      <Card sx={{ p: 6, textAlign: 'center' }}>
        <Box sx={{ width: 64, height: 64, mx: 'auto', mb: 2, borderRadius: '50%', bgcolor: 'custom.subtle', color: 'primary.main',
          display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <ConstructionOutlinedIcon fontSize="large" />
        </Box>
        <Typography fontWeight={700} sx={{ mb: 0.5 }}>곧 만들 화면이에요</Typography>
        <Typography variant="body2" color="text.secondary">{title} 화면은 다음 단계에서 만들어요.</Typography>
      </Card>
    </Box>
  );
}

export default ComingSoonPage;
