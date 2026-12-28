import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export type UserRole = 'PRESIDENT' | 'OMB' | 'OLC' | 'AG' | null;

interface AuthState {
  isAuthenticated: boolean;
  role: UserRole;
  username: string | null;
  lastValidated: number | null;
}

const initialState: AuthState = {
  isAuthenticated: false,
  role: null,
  username: null,
  lastValidated: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    login: (state, action: PayloadAction<{ role: UserRole; username: string }>) => {
      state.isAuthenticated = true;
      state.role = action.payload.role;
      state.username = action.payload.username;
      state.lastValidated = Date.now();
    },
    logout: (state) => {
      state.isAuthenticated = false;
      state.role = null;
      state.username = null;
      state.lastValidated = null;
    },
    updateValidationTimestamp: (state) => {
      state.lastValidated = Date.now();
    },
  },
});

export const { login, logout, updateValidationTimestamp } = authSlice.actions;
export default authSlice.reducer;