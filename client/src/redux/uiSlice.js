import { createSlice } from '@reduxjs/toolkit';

const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    sidebarOpen: true,
    theme: 'light',
    activeModal: null,
    notifications: [],
    globalLoading: false,
  },
  reducers: {
    toggleSidebar:   (s) => { s.sidebarOpen = !s.sidebarOpen; },
    setSidebarOpen:  (s, { payload }) => { s.sidebarOpen = payload; },
    openModal:       (s, { payload }) => { s.activeModal = payload; },
    closeModal:      (s) => { s.activeModal = null; },
    addNotification: (s, { payload }) => { s.notifications.unshift({ ...payload, id: Date.now() }); },
    markRead:        (s, { payload }) => { const n = s.notifications.find(n => n.id === payload); if (n) n.read = true; },
    setGlobalLoading:(s, { payload }) => { s.globalLoading = payload; },
  },
});

export const { toggleSidebar, setSidebarOpen, openModal, closeModal, addNotification, markRead, setGlobalLoading } = uiSlice.actions;
export default uiSlice.reducer;
export const selectSidebarOpen = (s) => s.ui.sidebarOpen;
export const selectActiveModal = (s) => s.ui.activeModal;
export const selectNotifications=(s) => s.ui.notifications;
