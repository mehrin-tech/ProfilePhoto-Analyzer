import { configureStore } from '@reduxjs/toolkit';
import analysisReducer from './features/analysis/analysisSlice.js';

export const store = configureStore({
  reducer: {
    analysis: analysisReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['analysis/setSelectedFile'],
        ignoredActionPaths: ['meta.arg'],
        ignoredPaths: ['analysis.selectedFile'],
      },
    }),
});
