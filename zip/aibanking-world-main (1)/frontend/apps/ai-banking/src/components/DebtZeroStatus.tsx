import React, { useState, useEffect } from 'react';
import { Box, Typography, LinearProgress, Alert } from '@mui/material';

const DebtZeroStatus: React.FC = () => {
  const [status, setStatus] = useState<'idle' | 'processing' | 'completed' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState('');

  useEffect(() => {
    // Simulate fetching status and progress
    const fetchStatus = async () => {
      setStatus('processing');
      setMessage('Processing debt neutralization...');
      setProgress(10);

      // Simulate API call or data fetching
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Simulate different outcomes
      const outcome = Math.random();
      if (outcome < 0.8) {
        setProgress(100);
        setStatus('completed');
        setMessage('Debt neutralization protocol successfully completed.');
      } else if (outcome < 0.9) {
        setProgress(80);
        setStatus('error');
        setMessage('An error occurred during debt neutralization. Please try again later or contact support.');
      } else {
        setProgress(50);
        setStatus('processing');
        setMessage('Debt neutralization in progress. Further updates will follow.');
      }
    };

    fetchStatus();
  }, []);

  return (
    <Box sx={{ width: '100%', mt: 3 }}>
      <Typography variant="h6" gutterBottom>
        Debt-to-Zero Protocol Status
      </Typography>
      {status === 'processing' && (
        <>
          <LinearProgress variant="determinate" value={progress} sx={{ mb: 1 }} />
          <Typography variant="body2" color="text.secondary">
            {message} ({progress}%)
          </Typography>
        </>
      )}
      {status === 'completed' && (
        <Alert severity="success" sx={{ mb: 1 }}>
          {message}
        </Alert>
      )}
      {status === 'error' && (
        <Alert severity="error" sx={{ mb: 1 }}>
          {message}
        </Alert>
      )}
      {status === 'idle' && (
        <Typography variant="body2" color="text.secondary">
          Awaiting status update...
        </Typography>
      )}
    </Box>
  );
};

export default DebtZeroStatus;