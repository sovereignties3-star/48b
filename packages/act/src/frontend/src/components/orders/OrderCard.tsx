import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, Badge, Typography, Box, Divider } from '@mui/material';
import { Gavel, AccountBalance, Info } from '@mui/icons-material';

interface OrderProps {
  id: string;
  title: string;
  summary: string;
  authoritySource: 'Article II' | 'Congressional Delegation' | 'Mixed';
  status: 'Active' | 'Revoked' | 'Modified';
  dateIssued: string;
}

const OrderCard: React.FC<OrderProps> = ({ id, title, summary, authoritySource, status, dateIssued }) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Active': return 'success';
      case 'Revoked': return 'error';
      case 'Modified': return 'warning';
      default: return 'default';
    }
  };

  return (
    <Card sx={{ maxWidth: 450, m: 2, boxShadow: 3, borderRadius: 2 }}>
      <CardHeader
        title={
          <Typography variant="h6" component="div" sx={{ fontWeight: 'bold', color: '#1a237e' }}>
            {title}
          </Typography>
        }
        subheader={`ID: ${id} | Issued: ${dateIssued}`}
        action={
          <Badge color={getStatusColor(status)} badgeContent={status} />
        }
      />
      <Divider />
      <CardContent>
        <Box sx={{ mb: 2 }}>
          <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic', mb: 1 }}>
            Executive Summary:
          </Typography>
          <Typography variant="body1" sx={{ textAlign: 'justify' }}>
            {summary}
          </Typography>
        </Box>
        
        <Box sx={{ display: 'flex', alignItems: 'center', mt: 2, gap: 1 }}>
          <AccountBalance fontSize="small" color="primary" />
          <Typography variant="caption" sx={{ fontWeight: 600 }}>
            Authority Source: {authoritySource}
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', mt: 1, gap: 1 }}>
          <Gavel fontSize="small" color="action" />
          <Typography variant="caption" color="text.secondary">
            Constitutional & Statutory Compliance Verified
          </Typography>
        </Box>
      </CardContent>
    </Card>
  );
};

export default OrderCard;