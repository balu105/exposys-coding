import { useState, useRef, useCallback, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { io } from 'socket.io-client';

import { candidateAPI, submissionAPI, checkBackendHealth } from '../../services/api';
import { selectCurrentUser } from '../../redux/authSlice';
import {
  setCurrentTest,
  setCode,
  setLanguage,
  setOutput,
  setRunning,
  setStatus,
  selectCode,
  selectLanguage,
  selectIsRunning,
  selectOutput,
  selectCurrentQuestion,
  setQuestion,
  selectAutoSaveStatus,
  resetWarnings,
  resetTest,
} from '../../redux/testSlice';

import useAutoSave from '../../hooks/useAutoSave';
import useTimer from '../../hooks/useTimer';

import MainLayout from '../../components/layout/MainLayout';
import TestHeader from '../../components/layout/TestHeader';
import LeftProblemPanel from '../../components/layout/LeftProblemPanel';
import CenterEditorPanel from '../../components/layout/CenterEditorPanel';
import McqSectionPanel from '../../components/layout/McqSectionPanel';


const STARTER_CODE = {
  python:     '# Write your solution here\ndef solution():\n    pass\n',
  javascript: '// Write your solution here\nfunction solution() {\n    \n}\n',
  cpp:        '#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    // Write your solution here\n    return 0;\n}\n',
  c:          '#include <stdio.h>\n\nint main() {\n    // Write your solution here\n    return 0;\n}\n',
  java:       'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        // Write your solution here\n    }\n}\n',
};

export default function TestEnvironment() {
  const { testId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  
  const user = useSelector(selectCurrentUser);
  const code = useSelector(selectCode);
  const language = useSelector(selectLanguage);
  const isRunning = useSelector(selectIsRunning);
  const output = useSelector(selectOutput);
  const qIndex = useSelector(selectCurrentQuestion);
  const autoSave = useSelector(selectAutoSaveStatus);

  const [tab, setTab] = useState('problem');
  const [submitting, setSubmitting] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [customInput, setCustomInput] = useState('');
  const [backendOnline, setBackendOnline] = useState(true);
  
  // MCQ States
  const [mcqAnswers, setMcqAnswers] = useState(() => {
    try {
      const saved = localStorage.getItem(`exposys_mcq_answers_${testId}`);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [mcqSelectedIdx, setMcqSelectedIdx] = useState(0);
  const [showMcqSubmitModal, setShowMcqSubmitModal] = useState(false);
  const [isSubmittingMcq, setIsSubmittingMcq] = useState(false);

  const socketRef = useRef(null);

  // Sync MCQ answers to localStorage
  useEffect(() => {
    localStorage.setItem(`exposys_mcq_answers_${testId}`, JSON.stringify(mcqAnswers));
  }, [mcqAnswers, testId]);

  const { data: testData, isLoading } = useQuery({
    queryKey: ['test', testId],
    queryFn: () => candidateAPI.getTestDetails(testId).then((r) => r.data),
  });

  // Socket Connection for Real-time Judging
  useEffect(() => {
    if (!user?.id) return;
    let mounted = true;

    const connectSocket = async () => {
      const healthy = await checkBackendHealth();
      if (!mounted) return;
      setBackendOnline(healthy);
      if (!healthy) return;

      const socket = io(import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000', {
        auth: { token: localStorage.getItem('edx_token') },
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 2000,
        timeout: 8000,
      });
      socketRef.current = socket;

      socket.on('connect', () => {
        setBackendOnline(true);
        socket.emit('user:join', { userId: user.id });
      });

      socket.on('connect_error', () => {
        setBackendOnline(false);
      });

      socket.on('execution-progress', (data) => {
        dispatch(setOutput((prev) => ({ ...prev, status: 'running', progress: data.progress })));
      });

      socket.on('execution-complete', () => {
        dispatch(setOutput((prev) => ({ ...prev, status: 'completed', progress: 100 })));
      });
    };

    connectSocket();
    return () => {
      mounted = false;
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, [user?.id, dispatch]);

  useEffect(() => {
    if (user?.id) {
      dispatch(resetTest());
    }
  }, [user?.id, testId, dispatch]);

  useEffect(() => {
    if (testData?.test) {
      dispatch(setCurrentTest({ test: testData.test, section_time_remaining: testData.section_time_remaining }));
      dispatch(resetWarnings());
    }
  }, [testData, dispatch]);

  useEffect(() => {
    dispatch(setQuestion(0));
  }, [testId, dispatch]);

  const test = testData?.test;
  const questions = testData?.questions || [];
  const question = questions[qIndex];
  const questionId = question?.id;
  const currentCode = code[questionId]?.[language] || question?.starter_code?.[language] || STARTER_CODE[language] || '';

  const handleFinalSubmit = useCallback(async () => {
    setShowSubmitModal(false);
    dispatch(setStatus('submitted'));
    setSubmitting(true);
    try {
      const { data: result } = await submissionAPI.submit({
        testId,
        isFinal: true,
        allCode: code,
        language,
      });
      toast.success('Test submitted successfully!', { duration: 4000 });
      navigate(`/test/${testId}/score`, {
        replace: true,
        state: {
          score: result?.final_score ?? result?.score ?? 0,
          passed: result?.passed ?? 0,
          total: result?.total ?? 0,
          timeTaken: result?.timeTaken ?? '--:--',
          testTitle: test?.title ?? 'Coding Assessment',
          pass_score: test?.pass_score ?? 40,
          results: result?.results ?? [],
        },
      });
    } catch {
      navigate(`/test/${testId}/score`, {
        replace: true,
        state: {
          score: 0,
          passed: 0,
          total: questions.length,
          timeTaken: '--:--',
          testTitle: test?.title ?? 'Assessment',
          pass_score: test?.pass_score ?? 40,
          results: [],
        },
      });
    } finally {
      setSubmitting(false);
    }
  }, [testId, code, language, dispatch, navigate, test, questions.length]);

  const handleMcqSubmit = useCallback(async () => {
    setIsSubmittingMcq(true);
    try {
      const formattedAnswers = Object.entries(mcqAnswers).map(([qid, selectedOption]) => ({
        questionId: qid,
        selectedOption
      }));
      await candidateAPI.submitMcq(testId, formattedAnswers);
      localStorage.removeItem(`exposys_mcq_answers_${testId}`);
      toast.success('MCQ Section submitted successfully!');
      dispatch(setQuestion(0));
      queryClient.invalidateQueries(['test', testId]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit MCQ answers');
    } finally {
      setIsSubmittingMcq(false);
      setShowMcqSubmitModal(false);
    }
  }, [testId, mcqAnswers, dispatch, queryClient]);

  const handleOptionSelect = (qid, optionIdx) => {
    setMcqAnswers(prev => ({
      ...prev,
      [qid]: optionIdx
    }));
  };

  useAutoSave({ testId, questionId, userId: user?.id });
  const { formatted: timeDisplay } = useTimer({
    onExpire: () => {
      if (testData?.current_section === 'mcq') {
        toast.error('⏰ MCQ Section time is up! Auto-submitting.');
        handleMcqSubmit();
      } else {
        toast.error('⏰ Time is up! Auto-submitting your test.');
        handleFinalSubmit();
      }
    },
  });



  const handleCodeChange = (val) => {
    dispatch(setCode({ questionId, language, code: val || '' }));
  };

  const handleLanguageChange = (lang) => {
    dispatch(setLanguage(lang));
  };

  const handleRun = async () => {
    if (!question?.sample_input) {
      toast.error('No sample input available for this question');
      return;
    }
    if (!currentCode.trim()) {
      toast.error('Please write some code first');
      return;
    }
    const healthy = await checkBackendHealth();
    setBackendOnline(healthy);
    if (!healthy) {
      toast.error('Backend is offline. Start server on port 5000.');
      return;
    }

    dispatch(setRunning(true));
    dispatch(setOutput({ status: 'queued', progress: 0 }));
    try {
      const { data } = await submissionAPI.run({
        code: currentCode,
        language,
        testId,
        questionId,
        stdin: question.sample_input,
        expected: question.sample_output,
      });
      const sampleResult = Array.isArray(data.results) ? data.results[0] : null;
      const passed = data.test_cases_passed === 1 || sampleResult?.passed === true || data.passed === 1;
      const executionTime = sampleResult?.execution_time ?? data.time ?? '0.00';
      const actual = sampleResult?.actual_output || data.actualOutput || (data.stdout || '').trim() || data.stderr || data.compile_output || '(No output)';
      const exp = data.expectedOutput || sampleResult?.expected_output || (question.sample_output || '').trim();
      const results = Array.isArray(data.results) && data.results.length > 0 ? data.results : [{
        test_case_index: 0,
        input: question.sample_input,
        expected_output: exp,
        actual_output: actual,
        passed,
        execution_time: executionTime,
        is_hidden: false,
        label: 'Sample Test Case',
      }];

      dispatch(setOutput({
        ...data,
        status: data.status,
        progress: 100,
        sampleTest: { passed, actual, expected: exp },
        results,
        test_cases_passed: data.test_cases_passed ?? (passed ? 1 : 0),
        total_test_cases: data.total_test_cases ?? results.length,
      }));
      toast.success(passed ? '✅ Sample test passed!' : '❌ Sample test failed');
    } catch (err) {
      dispatch(setOutput({ error: err.response?.data?.message || 'Execution failed', status: 'error' }));
      toast.error('Execution failed');
    } finally {
      dispatch(setRunning(false));
    }
  };

  const handleSubmitQuestion = async () => {
    if (!questionId) {
      toast.error('Please select a valid question before submitting');
      return;
    }
    if (!currentCode.trim()) {
      toast.error('Cannot submit empty code');
      return;
    }
    const healthy = await checkBackendHealth();
    setBackendOnline(healthy);
    if (!healthy) {
      toast.error('Backend is offline. Start server on port 5000.');
      return;
    }

    setSubmitting(true);
    dispatch(setOutput({ status: 'running', progress: 0 }));
    try {
      const { data } = await submissionAPI.submit({
        code: currentCode,
        language,
        testId,
        questionId,
        isFinal: false,
      });
      toast.success(`Done! ${data.test_cases_passed}/${data.total_test_cases} test cases passed.`);
      dispatch(setOutput({ ...data, status: 'completed', progress: 100 }));
      setTab('submissions');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4">
        <div className="text-center">
          <div className="mb-5 inline-flex h-14 w-14 items-center justify-center rounded-full border border-white/10 bg-slate-900 text-cyan-300 shadow-glow">
            <div className="spinner" />
          </div>
          <p className="text-slate-300 text-lg font-semibold">Loading test environment...</p>
        </div>
      </div>
    );
  }

  return (
    <MainLayout>
      {!backendOnline && (
        <div className="mx-auto mt-4 w-full max-w-[2000px] rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-700">
          Backend connection lost. Start the API server at <code>http://localhost:5000</code> to enable Run/Submit.
        </div>
      )}
      <TestHeader
        title={test?.title ?? 'Coding Assessment'}
        difficulty={question?.difficulty}
        timer={timeDisplay}
        saveStatus={autoSave}
        onSubmitTest={() => setShowSubmitModal(true)}
      />

      {testData?.current_section === 'mcq' ? (
        <McqSectionPanel
          questions={questions}
          answers={mcqAnswers}
          selectedIdx={mcqSelectedIdx}
          setSelectedIdx={setMcqSelectedIdx}
          onOptionSelect={handleOptionSelect}
          onSubmitSection={() => setShowMcqSubmitModal(true)}
          isSubmitting={isSubmittingMcq}
        />
      ) : (
        <div className="mx-auto grid w-full max-w-[2000px] gap-6 px-6 py-6 min-h-[calc(100vh-64px)] lg:grid-cols-[320px_minmax(0,1fr)] overflow-hidden">
          {/* Left Panel */}
          <div className="min-h-0 flex flex-col overflow-hidden">
            <LeftProblemPanel
              question={question}
              tab={tab}
              setTab={(value) => setTab(value)}
              questions={questions}
              qIndex={qIndex}
              onQuestionChange={(index) => dispatch(setQuestion(index))}
              output={output}
            />
          </div>

          {/* Center Panel */}
          <div className="min-h-0 flex flex-col overflow-hidden">
            <CenterEditorPanel
              code={currentCode}
              language={language}
              onCodeChange={handleCodeChange}
              onLanguageChange={handleLanguageChange}
              onRun={handleRun}
              onSubmitQuestion={handleSubmitQuestion}
              onFullscreen={() => document.documentElement.requestFullscreen?.()}
              isRunning={isRunning}
              isSubmitting={submitting}
              sampleAvailable={!!question?.sample_input}
              output={output}
              question={question}
              questionId={questionId}
              customInput={customInput}
              setCustomInput={setCustomInput}
            />
          </div>
        </div>
      )}

      <AnimatePresence>
        {showMcqSubmitModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              className="premium-card w-full max-w-xl !p-8 bg-slate-950 dark:bg-slate-950 border border-slate-800 shadow-2xl relative overflow-hidden"
            >
              <div className="text-center">
                <div className="mb-6 inline-flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/20">
                  <span className="text-xl font-bold">✓</span>
                </div>
                <h3 className="text-2xl font-extrabold text-white tracking-tight">Submit MCQ answers?</h3>
                <p className="mt-3 text-sm text-slate-450 leading-relaxed font-semibold">
                  You are about to submit your answers for Section 1 (MCQ) and proceed to Section 2 (Coding). Once submitted, you cannot modify your MCQ answers or return to this section.
                </p>
              </div>
              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setShowMcqSubmitModal(false)}
                  className="btn-secondary w-full justify-center text-white border-slate-800 hover:bg-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleMcqSubmit}
                  disabled={isSubmittingMcq}
                  className="btn-primary w-full justify-center"
                >
                  {isSubmittingMcq ? 'Submitting...' : 'Confirm Submit'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {showSubmitModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              className="premium-card w-full max-w-xl !p-8 bg-slate-950 dark:bg-slate-950 border border-slate-800 shadow-2xl relative overflow-hidden"
            >
              <div className="text-center">
                <div className="mb-6 inline-flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/20">
                  <span className="text-xl font-bold">✓</span>
                </div>
                <h3 className="text-2xl font-extrabold text-white tracking-tight">Submit final answers?</h3>
                <p className="mt-3 text-sm text-slate-455 leading-relaxed font-semibold">
                  You are about to submit your final answers for <strong className="text-white font-extrabold">{test?.title}</strong>. This action will submit all solutions and complete the assessment. This cannot be undone.
                </p>
              </div>
              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setShowSubmitModal(false)}
                  className="btn-secondary w-full justify-center text-white border-slate-800 hover:bg-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleFinalSubmit}
                  className="btn-primary w-full justify-center"
                >
                  Confirm Submit
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MainLayout>
  );
}
