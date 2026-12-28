import React, { useMemo } from 'react';
import { DataGrid, GridColDef, GridToolbar } from '@mui/x-data-grid';
import { Box, Typography, Paper, Chip } from '@mui/material';

interface ExecutiveOrder {
  id: string;
  number: string;
  title: string;
  dateSigned: string;
  status: 'Active' | 'Revoked' | 'Modified';
  authority: string;
}

const mockData: ExecutiveOrder[] = [
  {
    id: '1',
    number: 'EO-1001',
    title: 'Preservation of Constitutional Integrity',
    dateSigned: '2023-10-15',
    status: 'Active',
    authority: 'Article II, U.S. Constitution',
  },
  {
    id: '2',
    number: 'EO-1002',
    title: 'National Infrastructure Righteousness Initiative',
    dateSigned: '2024-01-10',
    status: 'Active',
    authority: 'Congressional Delegation',
  },
];

const columns: GridColDef[] = [
  { field: 'number', headerName: 'Order Number', width: 150 },
  { field: 'title', headerName: 'Title', flex: 1 },
  { field: 'dateSigned', headerName: 'Date Signed', width: 150 },
  {
    field: 'status',
    headerName: 'Status',
    width: 130,
    renderCell: (params) => (
      <Chip
        label={params.value}
        color={params.value === 'Active' ? 'success' : 'default'}
        size="small"
      />
    ),
  },
  { field: 'authority', headerName: 'Source of Authority', flex: 1 },
];

export const OrderList: React.FC = () => {
  const rows = useMemo(() => mockData, []);

  return (
    <Box sx={{ height: 600, width: '100%', p: 3 }}>
      <Typography variant="h4" gutterBottom sx={{ fontWeight: 'bold', color: 'primary.main' }}>
        Executive Directives Registry
      </Typography>
      <Typography variant="body1" gutterBottom sx={{ mb: 3 }}>
        A comprehensive, righteous record of presidential directives issued in accordance with the supreme authority of the United States Constitution.
      </Typography>
      <Paper sx={{ height: '100%', width: '100%' }}>
        <DataGrid
          rows={rows}
          columns={columns}
          pageSizeOptions={[10, 25, 50]}
          initialState={{
            pagination: { paginationModel: { pageSize: 10 } },
          }}
          slots={{ toolbar: GridToolbar }}
          disableRowSelectionOnClick
        />
      </Paper>
    </Box>
  );
};