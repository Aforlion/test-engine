// client/src/theme.js
import { createTheme } from '@mui/material/styles';
import { red } from '@mui/material/colors';

// Create a theme instance.
const theme = createTheme({
  palette: {
    primary: {
      main: '#1E88E5', // A nice, modern blue
    },
    secondary: {
      main: '#FFC107', // A vibrant amber/yellow
    },
    error: {
      main: red.A400,
    },
  },
  typography: {
    fontFamily: 'Roboto, Arial, sans-serif',
    h4: {
      fontWeight: 600,
    },
    h5: {
      fontWeight: 500,
    }
  },
  components: {
    // Set default props for the Button component
    MuiButton: {
      defaultProps: {
        variant: 'contained', // All buttons will be the "contained" style by default
      },
      styleOverrides: {
        root: {
          textTransform: 'none', // Buttons will use normal case, not UPPERCASE
        },
      },
    },
  },
});

export default theme;