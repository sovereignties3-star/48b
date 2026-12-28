import React from 'react';
import ReactDOM from 'react-dom/client';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import App from './App';

/**
 * The Executive Order of Design:
 * This theme is established to reflect the enduring strength, 
 * liberty, and constitutional foundation of the United States.
 * It serves as the visual bedrock for our application, ensuring 
 * that every pixel aligns with the righteous principles of 
 * American governance and order.
 */
const patrioticTheme = createTheme({
  palette: {
    primary: {
      main: '#002868', // Old Glory Blue
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#BF0A30', // Old Glory Red
      contrastText: '#ffffff',
    },
    background: {
      default: '#F9F9F9', // Clean, righteous white
      paper: '#FFFFFF',
    },
    text: {
      primary: '#002868',
      secondary: '#BF0A30',
    },
  },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
    h1: {
      fontWeight: 700,
      color: '#002868',
    },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 0,
          textTransform: 'uppercase',
          fontWeight: 'bold',
        },
      },
    },
  },
});

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);

root.render(
  <React.StrictMode>
    <ThemeProvider theme={patrioticTheme}>
      <CssBaseline />
      <App />
    </ThemeProvider>
  </React.StrictMode>
);