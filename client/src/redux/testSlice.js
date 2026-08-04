import { createSlice } from '@reduxjs/toolkit';

const testSlice = createSlice({
  name: 'test',
  initialState: {
    currentTest:     null,
    currentQuestion: 0,
    code:            {},
    language:        'python',
    timeRemaining:   0,
    isRunning:       false,
    output:          null,
    status:          'idle', // idle | running | submitted
    autoSaveStatus:  'saved',
    warnings:        0,
  },
  reducers: {
    setCurrentTest:     (s, { payload }) => { 
      s.currentTest = payload.test || payload; 
      s.timeRemaining = payload.section_time_remaining !== undefined 
        ? payload.section_time_remaining 
        : ((payload.test || payload)?.duration_minutes * 60 || 0);
    },
    setQuestion:        (s, { payload }) => { s.currentQuestion = payload; },
    setCode:            (s, { payload }) => { 
      if (!s.code[payload.questionId]) s.code[payload.questionId] = {};
      s.code[payload.questionId][payload.language] = payload.code; 
    },
    setLanguage:        (s, { payload }) => { s.language = payload; },
    tickTimer:          (s)              => { if (s.timeRemaining > 0) s.timeRemaining -= 1; },
    setOutput:          (s, { payload }) => { s.output = payload; },
    setRunning:         (s, { payload }) => { s.isRunning = payload; },
    setStatus:          (s, { payload }) => { s.status = payload; },
    setAutoSaveStatus:  (s, { payload }) => { s.autoSaveStatus = payload; },
    addWarning:         (s)              => { s.warnings += 1; },
    resetWarnings:      (s)              => { s.warnings = 0; },
    resetTest:          ()               => ({ currentTest: null, currentQuestion: 0, code: {}, language: 'python', timeRemaining: 0, isRunning: false, output: null, status: 'idle', autoSaveStatus: 'saved', warnings: 0 }),
  },
});

export const {
  setCurrentTest, setQuestion, setCode, setLanguage,
  tickTimer, setOutput, setRunning, setStatus,
  setAutoSaveStatus, addWarning, resetWarnings, resetTest,
} = testSlice.actions;

export default testSlice.reducer;
export const selectCurrentTest     = (s) => s.test.currentTest;
export const selectTimeRemaining   = (s) => s.test.timeRemaining;
export const selectCode            = (s) => s.test.code;
export const selectLanguage        = (s) => s.test.language;
export const selectOutput          = (s) => s.test.output;
export const selectIsRunning       = (s) => s.test.isRunning;
export const selectWarnings        = (s) => s.test.warnings;
export const selectCurrentQuestion = (s) => s.test.currentQuestion;
export const selectAutoSaveStatus  = (s) => s.test.autoSaveStatus;
