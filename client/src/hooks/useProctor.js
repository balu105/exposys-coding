import { useEffect, useRef, useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { logEvent, setFullscreen } from '../redux/proctorSlice';
import { addWarning } from '../redux/testSlice';
import toast from 'react-hot-toast';
import { io } from 'socket.io-client';

/**
 * useProctor — handles all anti-cheat event detection:
 * tab switch, fullscreen exit, copy/paste/right-click block,
 * DevTools detection, keyboard shortcut blocking.
 */
export default function useProctor({ testId, userId, enabled = true }) {
  const dispatch = useDispatch();
  const warnCount = useRef(0);
  const socketRef = useRef(null);

  const log = useCallback((type, details = {}) => {
    dispatch(logEvent({ type, details }));
    // Also post to backend (fire-and-forget)
    import('../services/api').then(({ proctorAPI }) => {
      proctorAPI.logEvent({ type, testId, userId, details }).catch(() => {});
    });
    if (socketRef.current?.connected) {
      socketRef.current.emit('proctor:event', { testId, type, details });
    }
  }, [dispatch, testId, userId]);

  useEffect(() => {
    if (!enabled || !testId || !userId) return;

    const socket = io(import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000', {
      auth: { token: localStorage.getItem('edx_token') },
    });
    socketRef.current = socket;
    socket.on('connect', () => {
      socket.emit('candidate:join', { testId });
    });
    socket.on('connect_error', (err) => {
      console.error('Proctor socket connect error:', err?.message || err);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [enabled, testId, userId]);

  useEffect(() => {
    if (!enabled) return;

    // ── Tab / Visibility ──────────────────────────────────
    const onVisibility = () => {
      if (document.hidden) {
        warnCount.current += 1;
        log('tab_switch', { count: warnCount.current });
        dispatch(addWarning());
        toast.error(`⚠️ Warning ${warnCount.current}: Tab switch detected!`, { id: 'tab-warn', duration: 4000 });
        if (warnCount.current >= 5) {
          toast.error('🚫 Test will be auto-submitted due to repeated violations!', { duration: 6000 });
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    // ── Fullscreen ────────────────────────────────────────
    const onFullscreenChange = () => {
      const isFs = !!document.fullscreenElement;
      dispatch(setFullscreen(isFs));
      if (!isFs) {
        log('fullscreen_exit');
        dispatch(addWarning());
        toast.error('⚠️ Please return to fullscreen mode!', { id: 'fs-warn', duration: 5000 });
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);

    // ── Right-Click ────────────────────────
    const blockContextMenu = (e) => {
      e.preventDefault();
      log('right_click');
      toast.error('⚠️ Right-click is disabled during the test.', { id: 'cp-warn', duration: 2500 });
    };
    document.addEventListener('contextmenu', blockContextMenu);

    // ── Keyboard shortcuts ────────────────────────────────
    const onKey = (e) => {
      const blocked = (
        e.key === 'F12' ||
        (e.ctrlKey && e.shiftKey && ['I','J','C'].includes(e.key.toUpperCase())) ||
        (e.ctrlKey && e.key === 'u') ||
        (e.ctrlKey && e.key === 's') ||
        (e.metaKey && e.shiftKey && ['I','J','C'].includes(e.key.toUpperCase()))
      );
      if (blocked) {
        e.preventDefault();
        log('devtools_open', { key: e.key });
        toast.error('⚠️ Developer tools are disabled during the test.', { id: 'dt-warn', duration: 3000 });
      }
      // Block Alt+Tab (we can catch Alt key combinations)
      if (e.altKey && e.key === 'Tab') {
        e.preventDefault();
        log('tab_switch', { method: 'alt_tab' });
      }
    };
    document.addEventListener('keydown', onKey);

    // ── DevTools size detection ───────────────────────────
    let dtOpen = false;
    const dtCheck = setInterval(() => {
      const threshold = 160;
      if (window.outerWidth - window.innerWidth > threshold || window.outerHeight - window.innerHeight > threshold) {
        if (!dtOpen) {
          dtOpen = true;
          log('devtools_open', { method: 'resize_detection' });
          toast.error('⚠️ DevTools detected! This has been logged.', { id: 'dt2', duration: 4000 });
        }
      } else dtOpen = false;
    }, 1500);

    // ── Text selection block ──────────────────────────────
    document.body.classList.add('no-select');

    // ── Do not force fullscreen on mount; this must come from a user gesture.
    /* Fullscreen should only be requested by explicit user interaction. */

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      document.removeEventListener('contextmenu', blockContextMenu);
      document.removeEventListener('keydown',     onKey);
      document.body.classList.remove('no-select');
      clearInterval(dtCheck);
    };
  }, [enabled, log, dispatch]);

  const requestFullscreen = useCallback(() => {
    document.documentElement.requestFullscreen?.().catch(() => {});
  }, []);

  return { requestFullscreen };
}
