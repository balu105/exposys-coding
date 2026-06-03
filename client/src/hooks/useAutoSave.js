import { useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { setAutoSaveStatus, setCode, selectCode, selectLanguage } from '../redux/testSlice';
import { checkBackendHealth, submissionAPI } from '../services/api';

let autoSavePauseUntil = 0;

/**
 * useAutoSave — saves code to localStorage + backend every 5s
 */
export default function useAutoSave({ testId, questionId, userId, interval = 5000 }) {
  const dispatch = useDispatch();
  const code     = useSelector(selectCode);
  const language = useSelector(selectLanguage);

  const keyPrefix = userId ? `edx_code_${userId}` : 'edx_code';

  const save = useCallback(async () => {
    const currentCode = code[questionId]?.[language];
    if (!currentCode || !testId || !questionId || !language) return;
    if (Date.now() < autoSavePauseUntil) return;

    // Save to localStorage immediately
    const key = `${keyPrefix}_${testId}_${questionId}_${language}`;
    localStorage.setItem(key, JSON.stringify({ code: currentCode, ts: Date.now() }));

    dispatch(setAutoSaveStatus('saving'));
    try {
      const healthy = await checkBackendHealth();
      if (!healthy) {
        autoSavePauseUntil = Date.now() + 30000;
        dispatch(setAutoSaveStatus('error'));
        return;
      }
      await submissionAPI.run({
        testId, questionId, code: currentCode, language,
        autoSave: true,
      });
      dispatch(setAutoSaveStatus('saved'));
    } catch {
      autoSavePauseUntil = Date.now() + 30000;
      dispatch(setAutoSaveStatus('error'));
    }
  }, [code, language, testId, questionId, dispatch]);

  // Restore saved code on mount
  useEffect(() => {
    if (!testId || !questionId || !language) return;
    const key = `${keyPrefix}_${testId}_${questionId}_${language}`;
    const saved = localStorage.getItem(key);
    if (saved) {
      try {
        const { code: savedCode } = JSON.parse(saved);
        dispatch(setCode({ questionId, language, code: savedCode }));
      } catch { /* malformed localStorage data — skip restore */ }
    }
  }, [testId, questionId, language, keyPrefix, dispatch]);

  useEffect(() => {
    const timer = setInterval(save, interval);
    return () => clearInterval(timer);
  }, [save, interval]);

  return { save };
}
