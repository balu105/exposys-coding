import { configureStore } from '@reduxjs/toolkit';
import authReducer    from './authSlice';
import testReducer    from './testSlice';
import proctorReducer from './proctorSlice';
import uiReducer      from './uiSlice';

export const store = configureStore({
  reducer: {
    auth:    authReducer,
    test:    testReducer,
    proctor: proctorReducer,
    ui:      uiReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({ serializableCheck: false }),
});

export default store;
