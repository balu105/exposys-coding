import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { tickTimer, selectTimeRemaining } from '../redux/testSlice';

/**
 * useTimer — counts down remaining seconds and fires onExpire callback
 */
export default function useTimer({ onExpire, paused = false }) {
  const dispatch       = useDispatch();
  const timeRemaining  = useSelector(selectTimeRemaining);
  const previousTime   = useRef(timeRemaining);

  useEffect(() => {
    if (paused || timeRemaining <= 0) return;
    const id = setInterval(() => {
      dispatch(tickTimer());
    }, 1000);
    return () => clearInterval(id);
  }, [paused, timeRemaining, dispatch]);

  useEffect(() => {
    if (previousTime.current > 0 && timeRemaining === 0 && onExpire) {
      onExpire();
    }
    previousTime.current = timeRemaining;
  }, [timeRemaining, onExpire]);

  const formatted = () => {
    const h = Math.floor(timeRemaining / 3600);
    const m = Math.floor((timeRemaining % 3600) / 60);
    const s = timeRemaining % 60;
    if (h > 0) return `${h}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
    return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
  };

  const isWarning  = timeRemaining <= 300 && timeRemaining > 60;  // last 5 min
  const isCritical = timeRemaining <= 60;                          // last 60 sec

  return { timeRemaining, formatted: formatted(), isWarning, isCritical };
}
