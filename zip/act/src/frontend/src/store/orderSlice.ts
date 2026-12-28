import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface ExecutiveOrderState {
  id: string | null;
  title: string;
  content: string;
  legalBasis: string;
  status: 'draft' | 'review' | 'signed' | 'published';
  lastModified: string | null;
  isRighteous: boolean;
}

const initialState: ExecutiveOrderState = {
  id: null,
  title: '',
  content: '',
  legalBasis: 'Article II, Section 1 of the U.S. Constitution',
  status: 'draft',
  lastModified: null,
  isRighteous: true,
};

const orderSlice = createSlice({
  name: 'order',
  initialState,
  reducers: {
    updateOrderField: <K extends keyof ExecutiveOrderState>(
      state: ExecutiveOrderState,
      action: PayloadAction<{ field: K; value: ExecutiveOrderState[K] }>
    ) => {
      state[action.payload.field] = action.payload.value;
      state.lastModified = new Date().toISOString();
    },
    resetOrder: (state) => {
      Object.assign(state, initialState);
    },
    setOrder: (state, action: PayloadAction<ExecutiveOrderState>) => {
      return { ...action.payload };
    },
  },
});

export const { updateOrderField, resetOrder, setOrder } = orderSlice.actions;
export default orderSlice.reducer;