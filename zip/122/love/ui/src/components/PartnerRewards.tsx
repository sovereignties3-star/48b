import React from 'react';
import { Card, CardContent, Typography, Grid, LinearProgress, Box } from '@mui/material';
import { styled } from '@mui/system';

// Styled Components for better UI
const StyledCard = styled(Card)(({ theme }) => ({
  backgroundColor: theme.palette.background.paper,
  borderRadius: theme.spacing(2),
  boxShadow: theme.shadows[3],
  padding: theme.spacing(2),
}));

const StyledTypography = styled(Typography)(({ theme }) => ({
  color: theme.palette.text.primary,
}));

const StyledProgressBar = styled(LinearProgress)(({ theme }) => ({
  height: 10,
  borderRadius: 5,
  '& .MuiLinearProgress-bar': {
    backgroundColor: theme.palette.primary.main,
  },
}));

interface PartnerRewardsProps {
  integrationStatus: number; // Percentage of integration completed (0-100)
  liquidityAccess: number; // Percentage of liquidity pool access granted (0-100)
  earnedRewards: number; // Amount of rewards earned
  partnerName: string; // Name of the partner institution
}

const PartnerRewards: React.FC<PartnerRewardsProps> = ({
  integrationStatus,
  liquidityAccess,
  earnedRewards,
  partnerName,
}) => {
  return (
    <StyledCard>
      <CardContent>
        <StyledTypography variant="h5" component="div">
          {partnerName} - Integration Dashboard
        </StyledTypography>

        <Grid container spacing={3} mt={2}>
          <Grid item xs={12} md={6}>
            <StyledTypography variant="subtitle1">Integration Status:</StyledTypography>
            <Box display="flex" alignItems="center">
              <Box width="100%" mr={1}>
                <StyledProgressBar variant="determinate" value={integrationStatus} />
              </Box>
              <Box minWidth={35}>
                <StyledTypography variant="body2" color="text.secondary">{`${Math.round(
                  integrationStatus,
                )}%`}</StyledTypography>
              </Box>
            </Box>
          </Grid>

          <Grid item xs={12} md={6}>
            <StyledTypography variant="subtitle1">Liquidity Pool Access:</StyledTypography>
            <Box display="flex" alignItems="center">
              <Box width="100%" mr={1}>
                <StyledProgressBar variant="determinate" value={liquidityAccess} />
              </Box>
              <Box minWidth={35}>
                <StyledTypography variant="body2" color="text.secondary">{`${Math.round(
                  liquidityAccess,
                )}%`}</StyledTypography>
              </Box>
            </Box>
          </Grid>

          <Grid item xs={12}>
            <StyledTypography variant="subtitle1">Earned Rewards:</StyledTypography>
            <StyledTypography variant="h6">${earnedRewards.toFixed(2)}</StyledTypography>
          </Grid>
        </Grid>
      </CardContent>
    </StyledCard>
  );
};

export default PartnerRewards;