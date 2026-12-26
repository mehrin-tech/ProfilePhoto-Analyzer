import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { validateImageFiles } from '../../../utils/fileValidation.js';
import {
  getAnalysisErrorMessage,
  postProfilePhotoAnalysis,
} from '../../../services/analyzerApi.js';

const initialState = {
  status: 'idle',
  selectedFile: null,
  previewUrl: null,
  analysisResult: null,
  result: null,
  error: null,
};

function markAnalysisStarted(state) {
  state.status = 'analyzing';
  state.result = null;
  state.error = null;
}

export const analyzeProfilePhoto = createAsyncThunk(
  'analysis/analyzeProfilePhoto',
  async (file, { rejectWithValue }) => {
    const validation = validateImageFiles(file ? [file] : []);
    if (!validation.valid) {
      return rejectWithValue(validation.error);
    }

    try {
      return await postProfilePhotoAnalysis(validation.file);
    } catch (error) {
      return rejectWithValue(getAnalysisErrorMessage(error));
    }
  },
  {
    condition: (_file, { getState }) => getState().analysis.status !== 'analyzing',
  },
);

const analysisSlice = createSlice({
  name: 'analysis',
  initialState,
  reducers: {
    setSelectedFile(state, action) {
      state.selectedFile = action.payload;
    },
    setPreviewUrl(state, action) {
      state.previewUrl = action.payload;
    },
    analysisStarted(state) {
      markAnalysisStarted(state);
    },
    analysisSucceeded(state, action) {
      state.status = 'succeeded';
      state.result = action.payload;
      state.error = null;
    },
    analysisFailed(state, action) {
      state.status = 'failed';
      state.error = action.payload;
    },
    resetAnalysis() {
      return initialState;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(analyzeProfilePhoto.pending, markAnalysisStarted)
      .addCase(analyzeProfilePhoto.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.result = action.payload;
        state.error = null;
      })
      .addCase(analyzeProfilePhoto.rejected, (state, action) => {
        state.status = 'failed';
        state.error =
          typeof action.payload === 'string'
            ? action.payload
            : 'We could not analyze this photo. Please try again.';
      });
  },
});

export const {
  setSelectedFile,
  setPreviewUrl,
  analysisStarted,
  analysisSucceeded,
  analysisFailed,
  resetAnalysis,
} = analysisSlice.actions;

export default analysisSlice.reducer;
