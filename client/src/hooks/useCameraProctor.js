import { useEffect, useRef, useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { logEvent, setFaceState, setCameraActive, setMicActive } from '../redux/proctorSlice';
import toast from 'react-hot-toast';

/**
 * useCameraProctor — starts camera, runs TensorFlow face detection,
 * and monitors audio noise spikes via Web Audio API.
 * Declarations ordered so nothing is used before it's defined.
 */
export default function useCameraProctor({ videoRef, enabled = true }) {
  const dispatch      = useDispatch();
  const modelRef      = useRef(null);
  const streamRef     = useRef(null);
  const audioCtxRef   = useRef(null);
  const animRef       = useRef(null);
  const noiseTimerRef = useRef(null);

  const log = useCallback((type, details = {}) => {
    dispatch(logEvent({ type, details }));
  }, [dispatch]);

  // ── Audio noise monitor ─────────────────────────────────────
  const startAudioMonitor = useCallback((stream) => {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    audioCtxRef.current = ctx;
    const source   = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    let spikeCount = 0;

    const check = () => {
      analyser.getByteFrequencyData(data);
      const avg = data.reduce((s, v) => s + v, 0) / data.length;
      if (avg > 60) {
        spikeCount++;
        if (spikeCount > 8) {
          spikeCount = 0;
          log('noise_spike', { avgLevel: Math.round(avg) });
        }
      } else if (spikeCount > 0) spikeCount--;
    };
    noiseTimerRef.current = setInterval(check, 500);
  }, [log]);

  // ── Face detection loop (TF.js) ─────────────────────────────
  const startFaceDetection = useCallback(async () => {
    try {
      let tfModule;
      let tf;
      try {
        tfModule = await import('@tensorflow/tfjs');
      } catch (importError) {
        tfModule = await import('@tensorflow/tfjs/dist/tf.min.js');
      }
      tf = tfModule.default || tfModule;
      if (typeof tf.ready === 'function') {
        await tf.ready();
      }
      const faceDetection = await import('@tensorflow-models/face-detection');
      const model = await faceDetection.createDetector(
        faceDetection.SupportedModels.MediaPipeFaceDetector,
        { runtime: 'tfjs', maxFaces: 5 }
      );
      modelRef.current = model;

      let noFaceFrames    = 0;
      let multiFaceFrames = 0;

      const detect = async () => {
        if (!videoRef.current || videoRef.current.readyState < 2) {
          animRef.current = requestAnimationFrame(detect);
          return;
        }
        try {
          const faces = await model.estimateFaces(videoRef.current);
          const count = faces.length;
          dispatch(setFaceState({ detected: count > 0, count }));

          if (count === 0) {
            noFaceFrames++;
            if (noFaceFrames === 10) {
              log('face_missing');
              toast.error('⚠️ No face detected! Please keep your face visible.', { id: 'face-warn', duration: 3000 });
            }
          } else noFaceFrames = 0;

          if (count >= 2) {
            multiFaceFrames++;
            if (multiFaceFrames === 5) {
              multiFaceFrames = 0;
              log('multiple_faces', { count });
              toast.error('🚨 Multiple faces detected! This is a serious violation.', { id: 'mface', duration: 4000 });
            }
          } else multiFaceFrames = 0;

        } catch { /* estimation errors are non-fatal, continue loop */ }
        animRef.current = requestAnimationFrame(detect);
      };
      detect();
    } catch (err) {
      console.warn('Face detection unavailable:', err);
    }
  }, [videoRef, dispatch, log]);

  // ── Start camera — declared AFTER startAudioMonitor & startFaceDetection ──
  const startCamera = useCallback(async () => {
    if (!enabled) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240, facingMode: 'user' },
        audio: true,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      dispatch(setCameraActive(true));
      dispatch(setMicActive(true));
      startAudioMonitor(stream);
      startFaceDetection();
    } catch (err) {
      console.warn('Camera/mic access denied:', err);
      dispatch(setCameraActive(false));
      toast.error('Camera access required for proctored test. Please allow camera permissions.');
    }
  }, [enabled, videoRef, dispatch, startAudioMonitor, startFaceDetection]);

  useEffect(() => {
    startCamera();
    return () => {
      cancelAnimationFrame(animRef.current);
      clearInterval(noiseTimerRef.current);
      if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
      if (audioCtxRef.current) audioCtxRef.current.close();
      dispatch(setCameraActive(false));
      dispatch(setMicActive(false));
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { startCamera };
}
