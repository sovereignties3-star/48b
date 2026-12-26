import React, { useState, useEffect } from 'react';
import { Card, CardContent, Typography, Grid, Box, Button, CircularProgress } from '@mui/material';

// Mock data for performance bonds
const mockPerformanceBonds = [
  { id: 'bond-001', participantId: 'user-123', issueDate: '2023-01-15', value: 100000, status: 'Active', grantType: 'Non-Taxable Sovereign Grant' },
  { id: 'bond-002', participantId: 'user-456', issueDate: '2023-03-20', value: 100000, status: 'Active', grantType: 'Non-Taxable Sovereign Grant' },
  { id: 'bond-003', participantId: 'user-789', issueDate: '2023-05-10', value: 100000, status: 'Pending Verification', grantType: 'Non-Taxable Sovereign Grant' },
];

const BondDashboard: React.FC = () => {
  const [bonds, setBonds] = useState<typeof mockPerformanceBonds>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Simulate fetching data from an API
    const fetchBonds = async () => {
      setLoading(true);
      // Replace with actual API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      setBonds(mockPerformanceBonds);
      setLoading(false);
    };

    fetchBonds();
  }, []);

  const handleViewDetails = (bondId: string) => {
    // Logic to view details of a specific bond
    console.log(`Viewing details for bond: ${bondId}`);
    alert(`Details for Bond ID: ${bondId}\nGrant Type: Non-Taxable Sovereign Grant`);
  };

  return (
    <Box sx={{ flexGrow: 1, p: 3 }}>
      <Typography variant="h4" gutterBottom component="h1" sx={{ mb: 4 }}>
        Your Performance Bonds
      </Typography>
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '300px' }}>
          <CircularProgress />
        </Box>
      ) : (
        <Grid container spacing={4}>
          {bonds.length > 0 ? (
            bonds.map((bond) => (
              <Grid item key={bond.id} xs={12} sm={6} md={4}>
                <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', boxShadow: 3 }}>
                  <CardContent sx={{ flexGrow: 1 }}>
                    <Typography variant="h6" component="div" gutterBottom>
                      Bond ID: {bond.id}
                    </Typography>
                    <Typography sx={{ fontSize: 14 }} color="text.secondary" gutterBottom>
                      Participant ID: {bond.participantId}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" gutterBottom>
                      Issued: {bond.issueDate}
                    </Typography>
                    <Typography variant="h5" component="div" sx={{ mb: 1.5 }}>
                      Value: ${bond.value.toLocaleString()}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                      Grant Type: {bond.grantType}
                    </Typography>
                    <Typography variant="body2" color={bond.status === 'Active' ? 'success.main' : bond.status === 'Pending Verification' ? 'warning.main' : 'text.secondary'} sx={{ fontWeight: 'bold' }}>
                      Status: {bond.status}
                    </Typography>
                  </CardContent>
                  <Box sx={{ mt: 'auto', p: 2, display: 'flex', justifyContent: 'flex-end' }}>
                    <Button
                      variant="contained"
                      size="small"
                      onClick={() => handleViewDetails(bond.id)}
                      sx={{
                        backgroundColor: 'primary.main',
                        '&:hover': {
                          backgroundColor: 'primary.dark',
                        },
                      }}
                    >
                      View Details
                    </Button>
                  </Box>
                </Card>
              </Grid>
            ))
          ) : (
            <Grid item xs={12}>
              <Typography variant="body1" color="text.secondary" align="center">
                No performance bonds found. Please check back later or contact support if you believe this is an error.
              </Typography>
            </Grid>
          )}
        </Grid>
      )}
    </Box>
  );
};

export default BondDashboard;