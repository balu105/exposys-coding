import { createSlice, createSelector } from '@reduxjs/toolkit';

const proctorSlice = createSlice({
  name: 'proctor',
  initialState: {
    suspicionScore:   0,
    tabSwitches:      0,
    fullscreenExits:  0,
    copyAttempts:     0,
    faceMissing:      0,
    multipleFaces:    0,
    noiseSpikes:      0,
    devtoolsOpens:    0,
    isFullscreen:     false,
    cameraActive:     false,
    micActive:        false,
    faceDetected:     true,
    faceCount:        1,
    events:           [],
    riskLevel:        'low',
  },
  reducers: {
    logEvent: (state, { payload }) => {
      state.events.push({ ...payload, timestamp: new Date().toISOString() });
      // increment counters
      switch (payload.type) {
        case 'tab_switch':      state.tabSwitches++;     state.suspicionScore = Math.min(100, state.suspicionScore + 8);  break;
        case 'fullscreen_exit': state.fullscreenExits++; state.suspicionScore = Math.min(100, state.suspicionScore + 7);  break;
        case 'face_missing':    state.faceMissing++;     state.suspicionScore = Math.min(100, state.suspicionScore + 10); break;
        case 'multiple_faces':  state.multipleFaces++;   state.suspicionScore = Math.min(100, state.suspicionScore + 15); break;
        case 'noise_spike':     state.noiseSpikes++;     state.suspicionScore = Math.min(100, state.suspicionScore + 5);  break;
        case 'devtools_open':   state.devtoolsOpens++;   state.suspicionScore = Math.min(100, state.suspicionScore + 12); break;
        default: break;
      }
      // compute risk
      const s = state.suspicionScore;
      state.riskLevel = s >= 75 ? 'critical' : s >= 50 ? 'high' : s >= 25 ? 'medium' : 'low';
    },
    setFullscreen:  (s, { payload }) => { s.isFullscreen  = payload; },
    setCameraActive:(s, { payload }) => { s.cameraActive  = payload; },
    setMicActive:   (s, { payload }) => { s.micActive     = payload; },
    setFaceState:   (s, { payload }) => { s.faceDetected  = payload.detected; s.faceCount = payload.count; },
    resetProctor:   ()               => ({
      suspicionScore: 0, tabSwitches: 0, fullscreenExits: 0, copyAttempts: 0,
      faceMissing: 0, multipleFaces: 0, noiseSpikes: 0, devtoolsOpens: 0,
      isFullscreen: false, cameraActive: false, micActive: false,
      faceDetected: true, faceCount: 1, events: [], riskLevel: 'low',
    }),
  },
});

export const { logEvent, setFullscreen, setCameraActive, setMicActive, setFaceState, resetProctor } = proctorSlice.actions;
export default proctorSlice.reducer;
export const selectSuspicionScore = (s) => s.proctor.suspicionScore;
export const selectRiskLevel      = (s) => s.proctor.riskLevel;
export const selectProctorEvents  = (s) => s.proctor.events;
export const selectFaceState      = createSelector(
  (s) => s.proctor.faceDetected,
  (s) => s.proctor.faceCount,
  (detected, count) => ({ detected, count }),
);
export const selectCameraActive   = (s) => s.proctor.cameraActive;
