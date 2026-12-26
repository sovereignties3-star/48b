import React, { useState, useEffect } from 'react';
import './App.css'; // Assuming you'll have some basic CSS
import {
  Container,
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  Grid,
  Card,
  CardContent,
  LinearProgress,
  Alert,
  Snackbar,
  Link,
  Chip,
  Avatar,
  Tooltip,
} from '@mui/material';
import {
  AccountBalanceWallet,
  Sync,
  PrivacyTip,
  MonetizationOn,
  Code,
  CheckCircleOutline,
  ErrorOutline,
  InfoOutlined,
  VerifiedUser,
  Gavel,
  Lightbulb,
  Handshake,
  TrendingUp,
  Security,
  Speed,
  AttachMoney,
  AccountBalance,
  LockOpen,
  Schedule,
  AutoAwesome,
  SettingsEthernet,
  AccountTree,
} from '@mui/icons-material';

// Mock API calls or data for demonstration
const mockApi = {
  getLiquidityPoolStatus: () => Promise.resolve({
    current: 12.5, // Trillion USD
    target: 18,
    unit: 'T',
    label: '$18T Liquidity Pool Access',
  }),
  getProsperityBondStatus: () => Promise.resolve({
    current: 5.2, // Trillion USD
    target: 7.5,
    unit: 'T',
    label: '$7.5T Prosperity Bond Utilization',
  }),
  getIntegrationPartners: () => Promise.resolve([
    { id: 1, name: 'Global Fintech Corp', status: 'Integrated', type: 'Financial Institution', avatar: 'F' },
    { id: 2, name: 'Local Business Network', status: 'Integrating', type: 'Small Business', avatar: 'L' },
    { id: 3, name: 'Bahrain Sovereign Fund', status: 'Integrated', type: 'Government Entity', avatar: 'B' },
    { id: 4, name: 'Community Credit Union', status: 'Pending', type: 'Financial Institution', avatar: 'C' },
  ]),
  getSystemHealth: () => Promise.resolve({
    status: 'Operational',
    message: 'All core services are running smoothly.',
    issues: [],
  }),
  getRecentTransactions: () => Promise.resolve([
    { id: 'tx1001', type: 'Refinance', amount: '$500,000', status: 'Completed', date: '2023-10-26 10:30 AM' },
    { id: 'tx1002', type: 'Liquidity Access', amount: '$1,200,000', status: 'Completed', date: '2023-10-26 09:45 AM' },
    { id: 'tx1003', type: 'Identity Verify', amount: 'N/A', status: 'Completed', date: '2023-10-26 08:15 AM' },
  ]),
};

const FeatureCard: React.FC<{ icon: React.ReactNode; title: string; description: string; status?: string; progress?: number }> = ({ icon, title, description, status, progress }) => (
  <Card elevation={3} sx={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
    <CardContent>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
        {icon}
        <Typography variant="h6" component="div" sx={{ ml: 1 }}>
          {title}
        </Typography>
      </Box>
      <Typography variant="body2" color="text.secondary">
        {description}
      </Typography>
      {status && (
        <Box sx={{ mt: 2 }}>
          <Chip
            label={status}
            color={status === 'Operational' || status === 'Integrated' ? 'success' : status === 'Integrating' ? 'info' : 'warning'}
            icon={status === 'Operational' || status === 'Integrated' ? <CheckCircleOutline /> : status === 'Integrating' ? <InfoOutlined /> : <ErrorOutline />}
            size="small"
          />
        </Box>
      )}
      {progress !== undefined && (
        <Box sx={{ mt: 2 }}>
          <Typography variant="caption" color="text.secondary">{`${Math.round((progress / (progress > 0 ? 1 : 1)) * 100)}% Progress`}</Typography>
          <LinearProgress variant="determinate" value={progress} sx={{ height: 8, borderRadius: 5 }} />
        </Box>
      )}
    </CardContent>
  </Card>
);

const App: React.FC = () => {
  const [liquidityPool, setLiquidityPool] = useState<{ current: number; target: number; unit: string; label: string } | null>(null);
  const [prosperityBond, setProsperityBond] = useState<{ current: number; target: number; unit: string; label: string } | null>(null);
  const [partners, setPartners] = useState<any[]>([]);
  const [systemHealth, setSystemHealth] = useState<{ status: string; message: string; issues: string[] } | null>(null);
  const [recentTransactions, setRecentTransactions] = useState<any[]>([]);
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [snackbarSeverity, setSnackbarSeverity] = useState<'success' | 'error' | 'info' | 'warning'>('info');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [lp, pb, p, sh, rt] = await Promise.all([
          mockApi.getLiquidityPoolStatus(),
          mockApi.getProsperityBondStatus(),
          mockApi.getIntegrationPartners(),
          mockApi.getSystemHealth(),
          mockApi.getRecentTransactions(),
        ]);
        setLiquidityPool(lp);
        setProsperityBond(pb);
        setPartners(p);
        setSystemHealth(sh);
        setRecentTransactions(rt);
      } catch (error) {
        console.error("Failed to fetch dashboard data:", error);
        setSnackbarMessage("Failed to load dashboard data.");
        setSnackbarSeverity('error');
        setSnackbarOpen(true);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const handleSnackbarClose = (event?: React.SyntheticEvent | Event, reason?: string) => {
    if (reason === 'clickaway') {
      return;
    }
    setSnackbarOpen(false);
  };

  const getProgressValue = (current: number, target: number) => (current / target) * 100;

  return (
    <Box sx={{ flexGrow: 1, backgroundColor: '#f4f6f8', minHeight: '100vh' }}>
      <AppBar position="static" color="primary" elevation={0}>
        <Toolbar>
          <AutoAwesome sx={{ mr: 1 }} />
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            Open Prosperity Initiative
          </Typography>
          <Button color="inherit" startIcon={<Lightbulb />}>Learn More</Button>
          <Button color="inherit" startIcon={<Handshake />}>Partner</Button>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 'bold', color: '#333' }}>
          A New Era of Economic Harmony
        </Typography>
        <Typography variant="body1" color="text.secondary" paragraph>
          Welcome to the Open Prosperity dashboard. This platform showcases the AI-driven mechanisms designed to foster a more equitable, efficient, and secure global economy, moving from mandates to collaborative innovation.
        </Typography>

        <Grid container spacing={3} sx={{ mt: 4 }}>
          {/* Key Metrics */}
          <Grid item xs={12} md={6}>
            <Card elevation={2} sx={{ height: '100%' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <TrendingUp color="primary" sx={{ mr: 1 }} />
                  <Typography variant="h6" component="div">
                    Key Economic Indicators
                  </Typography>
                </Box>
                {liquidityPool && (
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body1" sx={{ fontWeight: 'medium' }}>
                      {liquidityPool.label}
                    </Typography>
                    <LinearProgress
                      variant="determinate"
                      value={getProgressValue(liquidityPool.current, liquidityPool.target)}
                      sx={{ height: 10, borderRadius: 5, mt: 1 }}
                    />
                    <Typography variant="caption" color="text.secondary">
                      {`Current: $${liquidityPool.current}${liquidityPool.unit} / Target: $${liquidityPool.target}${liquidityPool.unit}`}
                    </Typography>
                  </Box>
                )}
                {prosperityBond && (
                  <Box>
                    <Typography variant="body1" sx={{ fontWeight: 'medium' }}>
                      {prosperityBond.label}
                    </Typography>
                    <LinearProgress
                      variant="determinate"
                      value={getProgressValue(prosperityBond.current, prosperityBond.target)}
                      sx={{ height: 10, borderRadius: 5, mt: 1 }}
                    />
                    <Typography variant="caption" color="text.secondary">
                      {`Current: $${prosperityBond.current}${prosperityBond.unit} / Target: $${prosperityBond.target}${prosperityBond.unit}`}
                    </Typography>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>

          {/* System Health */}
          <Grid item xs={12} md={6}>
            <Card elevation={2} sx={{ height: '100%' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <Security color="primary" sx={{ mr: 1 }} />
                  <Typography variant="h6" component="div">
                    System Health & Status
                  </Typography>
                </Box>
                {systemHealth ? (
                  <Alert
                    severity={systemHealth.status === 'Operational' ? 'success' : 'error'}
                    icon={systemHealth.status === 'Operational' ? <CheckCircleOutline fontSize="inherit" /> : <ErrorOutline fontSize="inherit" />}
                  >
                    <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                      {systemHealth.status}: {systemHealth.message}
                    </Typography>
                    {systemHealth.issues.length > 0 && (
                      <Typography variant="caption" display="block" sx={{ mt: 0.5 }}>
                        Issues: {systemHealth.issues.join(', ')}
                      </Typography>
                    )}
                  </Alert>
                ) : (
                  <LinearProgress />
                )}
                <Box sx={{ mt: 2 }}>
                  <Typography variant="body2" color="text.secondary">
                    Real-time monitoring of core AI services and network stability.
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Core AI Transformations */}
          <Grid item xs={12}>
            <Typography variant="h5" component="h2" gutterBottom sx={{ mt: 4, mb: 2, fontWeight: 'bold', color: '#333' }}>
              Core AI Transformations
            </Typography>
          </Grid>

          <Grid item xs={12} sm={6} md={4}>
            <FeatureCard
              icon={<SettingsEthernet color="primary" />}
              title="Open Standards & SDK"
              description="Shifting from mandates to a Plug-and-Play SDK, offering instant access to liquidity and faster transactions for integrated apps."
              status="Operational"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <FeatureCard
              icon={<MonetizationOn color="primary" />}
              title="Automated Debt Refinancing"
              description="Utilizing the Prosperity Bond to buy debt and drop interest rates to 0%, achieving net-zero burden without bank collapse."
              status="Operational"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <FeatureCard
              icon={<PrivacyTip color="primary" />}
              title="Privacy-First Identity (ZKP)"
              description="Implementing Zero-Knowledge Proofs for identity verification, ensuring privacy without storing or seeing biometric data."
              status="Operational"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <FeatureCard
              icon={<Schedule color="primary" />}
              title="Rolling Sync & Beta"
              description="Transitioning from hard syncs to a rolling beta, starting with willing partners to ensure stability before scaling."
              status="Operational"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <FeatureCard
              icon={<Code color="primary" />}
              title="Autonomous Smart Contracts"
              description="Replacing human administrators with code-driven smart contracts for 'Technical Truth,' removing political and bureaucratic hurdles."
              status="Operational"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <FeatureCard
              icon={<AccountTree color="primary" />}
              title="Unified Utility Framework"
              description="Transforming the system from a 'weapon' of mandates into a highly desirable utility, attracting participation through value."
              status="Operational"
            />
          </Grid>

          {/* Integration Partners */}
          <Grid item xs={12}>
            <Typography variant="h5" component="h2" gutterBottom sx={{ mt: 4, mb: 2, fontWeight: 'bold', color: '#333' }}>
              Integration Partners
            </Typography>
            <Card elevation={2}>
              <CardContent>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
                  {partners.length > 0 ? (
                    partners.map((partner) => (
                      <Tooltip key={partner.id} title={`${partner.name} (${partner.type}) - Status: ${partner.status}`}>
                        <Chip
                          avatar={<Avatar>{partner.avatar}</Avatar>}
                          label={partner.name}
                          color={partner.status === 'Integrated' ? 'success' : partner.status === 'Integrating' ? 'info' : 'warning'}
                          variant="outlined"
                          sx={{ m: 0.5 }}
                        />
                      </Tooltip>
                    ))
                  ) : (
                    <Typography variant="body2" color="text.secondary">
                      No partners currently listed.
                    </Typography>
                  )}
                </Box>
                <Typography variant="caption" display="block" sx={{ mt: 2, color: 'text.secondary' }}>
                  Join our growing network to access unparalleled economic opportunities. <Link href="#" underline="hover">Learn how to integrate</Link>.
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          {/* Recent Activity */}
          <Grid item xs={12}>
            <Typography variant="h5" component="h2" gutterBottom sx={{ mt: 4, mb: 2, fontWeight: 'bold', color: '#333' }}>
              Recent Activity
            </Typography>
            <Card elevation={2}>
              <CardContent>
                {recentTransactions.length > 0 ? (
                  <Grid container spacing={2}>
                    {recentTransactions.map((tx) => (
                      <Grid item xs={12} sm={6} md={4} key={tx.id}>
                        <Card variant="outlined" sx={{ height: '100%' }}>
                          <CardContent>
                            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                              {tx.type === 'Refinance' && <AccountBalance sx={{ mr: 1, color: 'info.main' }} />}
                              {tx.type === 'Liquidity Access' && <AttachMoney sx={{ mr: 1, color: 'success.main' }} />}
                              {tx.type === 'Identity Verify' && <VerifiedUser sx={{ mr: 1, color: 'primary.main' }} />}
                              <Typography variant="subtitle1" sx={{ fontWeight: 'medium' }}>
                                {tx.type}
                              </Typography>
                            </Box>
                            <Typography variant="body2" color="text.secondary">
                              ID: {tx.id}
                            </Typography>
                            {tx.amount && (
                              <Typography variant="body2" color="text.secondary">
                                Amount: {tx.amount}
                              </Typography>
                            )}
                            <Typography variant="body2" color="text.secondary">
                              Status: <Chip label={tx.status} size="small" color={tx.status === 'Completed' ? 'success' : 'warning'} />
                            </Typography>
                            <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                              {tx.date}
                            </Typography>
                          </CardContent>
                        </Card>
                      </Grid>
                    ))}
                  </Grid>
                ) : (
                  <Typography variant="body2" color="text.secondary">
                    No recent activity to display.
                  </Typography>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Container>

      <Snackbar open={snackbarOpen} autoHideDuration={6000} onClose={handleSnackbarClose}>
        <Alert onClose={handleSnackbarClose} severity={snackbarSeverity} sx={{ width: '100%' }}>
          {snackbarMessage}
        </Alert>
      </Snackbar>

      <Box component="footer" sx={{ py: 3, mt: 5, backgroundColor: '#e0e0e0', textAlign: 'center' }}>
        <Container maxWidth="lg">
          <Typography variant="body2" color="text.secondary">
            © {new Date().getFullYear()} Open Prosperity Initiative. All rights reserved.
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
            Powered by AI for a better future.
          </Typography>
        </Container>
      </Box>
    </Box>
  );
};

export default App;