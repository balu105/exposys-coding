import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Terminal, CheckCircle2, XCircle, Clock, Cpu, Play, ListChecks } from 'lucide-react';

interface TestCaseResult {
  test_case_index: number;
  input: string;
  expected_output: string;
  actual_output: string;
  passed: boolean;
  execution_time?: string | number;
  is_hidden: boolean;
  label?: string;
  error_message?: string;
}

interface SampleTestResult {
  passed: boolean;
  actual: string;
  expected: string;
}

interface OutputData {
  status?: string;
  stdout?: string;
  stderr?: string;
  compile_output?: string;
  time?: string | number;
  memory?: string | number;
  test_cases_passed?: number;
  total_test_cases?: number;
  results?: TestCaseResult[];
  sampleTest?: SampleTestResult;
  error?: string;
}

interface ConsolePanelProps {
  output?: OutputData | null;
  question?: { sample_input?: string; sample_output?: string };
  isRunning: boolean;
  customInput: string;
  setCustomInput: (value: string) => void;
  onRun?: () => void;
}

export default function ConsolePanel({
  output,
  question,
  isRunning,
  customInput,
  setCustomInput,
  onRun,
}: ConsolePanelProps) {
  const [activeTab, setActiveTab] = useState<'sample' | 'testcases' | 'custom' | 'results'>('sample');
  const [selectedCaseIdx, setSelectedCaseIdx] = useState<number>(0);

  // Auto-switch to Test Results tab when output results are received
  useEffect(() => {
    if (output?.results && output.results.length > 0) {
      setActiveTab('results');
      setSelectedCaseIdx(0);
    } else if (output?.sampleTest) {
      setActiveTab('results');
      setSelectedCaseIdx(0);
    }
  }, [output]);

  const testCases = output?.results || [];

  return (
    <div className="bg-[#0b101a] text-slate-200 h-full flex flex-col font-sans select-none text-left">
      {/* Tab Navigation */}
      <div className="flex flex-col gap-3 px-5 py-2.5 border-b border-slate-800 bg-[#0d1322] sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          
          {/* Sample Cases Tab */}
          <button
            onClick={() => setActiveTab('sample')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-extrabold uppercase tracking-wider rounded-xl transition-all duration-200 outline-none ${
              activeTab === 'sample'
                ? 'text-white bg-slate-800/80 shadow-inner'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/30'
            }`}
          >
            <CheckCircle2 className={`h-4 w-4 shrink-0 ${output?.sampleTest?.passed ? 'text-emerald-500' : 'text-slate-400'}`} />
            <span>Sample Cases</span>
          </button>

          {/* Test Cases Tab */}
          <button
            onClick={() => setActiveTab('testcases')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-extrabold uppercase tracking-wider rounded-xl transition-all duration-200 outline-none ${
              activeTab === 'testcases'
                ? 'text-white bg-slate-800/80 shadow-inner'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/30'
            }`}
          >
            <ListChecks className="h-4 w-4 shrink-0 text-slate-400" />
            <span>Test Cases</span>
          </button>

          {/* Custom Input Tab */}
          <button
            onClick={() => setActiveTab('custom')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-extrabold uppercase tracking-wider rounded-xl transition-all duration-200 outline-none ${
              activeTab === 'custom'
                ? 'text-white bg-slate-800/80 shadow-inner'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/30'
            }`}
          >
            <Play className="h-3.5 w-3.5 shrink-0 text-slate-400 fill-slate-400" />
            <span>Custom Input</span>
          </button>

          {/* Test Results Tab */}
          <button
            onClick={() => setActiveTab('results')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-extrabold uppercase tracking-wider rounded-xl transition-all duration-250 outline-none relative ${
              activeTab === 'results'
                ? 'text-[#f97316] bg-orange-950/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/30'
            }`}
          >
            <Terminal className={`h-4 w-4 shrink-0 ${activeTab === 'results' ? 'text-[#f97316]' : 'text-slate-400'}`} />
            <span>Test Results</span>
            {activeTab === 'results' && (
              <motion.div
                layoutId="active-tab-line"
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#f97316]"
              />
            )}
          </button>
        </div>

        {/* Execution Metrics (Speed, Memory) */}
        {output && !isRunning && !output.error && (
          <div className="flex items-center gap-4 text-2xs font-extrabold uppercase tracking-widest text-slate-400">
            <div className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-slate-500" />
              <span>{output.time ?? '0.00'}s</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Cpu className="h-3.5 w-3.5 text-slate-500" />
              <span>{output.memory ?? '0'} KB</span>
            </div>
          </div>
        )}
      </div>

      {/* Console Tab Contents */}
      <div className="p-5 flex-1 overflow-y-auto min-h-0 custom-scrollbar text-left bg-[#080d16]">
        {isRunning ? (
          <div className="flex flex-col items-center justify-center py-12 gap-4 text-slate-455">
            <div className="relative">
              <div className="h-12 w-12 border-4 border-indigo-600/10 border-t-indigo-500 rounded-full animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center">
                <Terminal className="h-4 w-4 text-indigo-500 animate-pulse" />
              </div>
            </div>
            <div className="text-center space-y-1">
              <p className="text-sm font-extrabold text-slate-300 animate-pulse">Executing code...</p>
              <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">
                {output?.status === 'running' ? 'Running test cases...' : 'Compiling & Executing'}
              </p>
            </div>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            
            {/* 1. SAMPLE CASES */}
            {activeTab === 'sample' && (
              <motion.div
                key="sample"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                className="space-y-4"
              >
                {question ? (
                  <div className="space-y-4">
                    {/* Input */}
                    <div>
                      <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider block mb-1">Sample Input</span>
                      <pre className="p-4 bg-[#0e131f] border border-slate-800/80 rounded-xl text-[#4ade80] font-mono text-xs overflow-x-auto">
                        {question.sample_input || '(No input)'}
                      </pre>
                    </div>

                    {/* Expected Output */}
                    <div>
                      <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider block mb-1">Expected Output</span>
                      <pre className="p-4 bg-[#0e131f] border border-slate-800/80 rounded-xl text-[#4ade80] font-mono text-xs overflow-x-auto">
                        {question.sample_output || '(No expected output)'}
                      </pre>
                    </div>
                  </div>
                ) : (
                  <div className="py-12 text-center text-slate-500 border border-dashed border-slate-800 rounded-xl font-bold">
                    No sample cases available.
                  </div>
                )}
              </motion.div>
            )}

            {/* 2. TEST CASES */}
            {activeTab === 'testcases' && (
              <motion.div
                key="testcases"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                className="space-y-3"
              >
                {testCases.length > 0 ? (
                  <div className="grid gap-3">
                    {testCases.map((result, idx) => (
                      <div
                        key={idx}
                        className={`flex items-center justify-between p-4 rounded-xl border bg-[#0e1320] transition-colors ${
                          result.passed ? 'border-emerald-900/40 hover:bg-emerald-950/5' : 'border-red-950/40 hover:bg-red-950/5'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          {result.passed ? (
                            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                          ) : (
                            <XCircle className="h-5 w-5 text-red-500" />
                          )}
                          <div className="text-left">
                            <p className="text-sm font-bold text-slate-200">
                              {result.label || `Test Case ${idx + 1}`}
                            </p>
                            {result.execution_time !== undefined && (
                              <p className="text-[10px] text-slate-500 mt-0.5 font-bold">
                                Time: {result.execution_time}s
                              </p>
                            )}
                          </div>
                        </div>
                        
                        <span className={`badge ${result.passed ? 'badge-success' : 'badge-error'} text-[10px] font-bold`}>
                          {result.passed ? 'Passed' : 'Failed'}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-12 text-center text-slate-500 border border-dashed border-slate-800 rounded-xl font-bold">
                    No test cases executed yet. Run your code to test.
                  </div>
                )}
              </motion.div>
            )}

            {/* 3. CUSTOM CASE INPUT */}
            {activeTab === 'custom' && (
              <motion.div
                key="custom"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                className="flex flex-col gap-4 h-full"
              >
                <div className="rounded-xl border border-slate-800 bg-[#0e1320] p-4 text-left">
                  <p className="text-xs font-bold text-slate-455 uppercase tracking-wider">Custom Test Parameters</p>
                  <p className="mt-1 text-2xs text-slate-500">Provide input parameters below, then click "Run Code" on the action bar to execute.</p>
                </div>
                
                <textarea
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  placeholder="Enter custom standard inputs here..."
                  className="min-h-[120px] w-full resize-none rounded-xl border border-slate-800 bg-[#0e131f] px-4 py-4 text-xs text-[#4ade80] font-mono shadow-sm focus:border-slate-700 outline-none placeholder-slate-600"
                />
              </motion.div>
            )}

            {/* 4. COMPILATION & TEST RESULTS */}
            {activeTab === 'results' && (
              <motion.div
                key="results"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                className="space-y-4"
              >
                {(() => {
                  const compileError = output?.compile_output || 
                                       (output?.status === 'compile_error' ? (output.stderr || output.error || 'Compilation failed') : null) ||
                                       (testCases.length > 0 && testCases[0]?.status === 'compile_error' ? testCases[0].error_message : null);

                  const runtimeError = output?.status === 'runtime_error' ? (output.stderr || output.error || 'Runtime error occurred') : null;
                  const isTimeLimitExceeded = output?.status === 'time_limit_exceeded';
                  const isMemoryLimitExceeded = output?.status === 'memory_limit_exceeded';
                  const generalError = output?.error && !output?.status ? output.error : null;

                  if (compileError) {
                    return (
                      <div className="space-y-4 text-left">
                        <div className="p-5 bg-rose-950/15 border border-rose-900/35 rounded-2xl">
                          <div className="flex items-center gap-3 text-rose-400 mb-2">
                            <XCircle className="h-6 w-6 text-rose-500" />
                            <h3 className="text-base font-extrabold uppercase tracking-wider">Compilation Error</h3>
                          </div>
                          <p className="text-xs text-rose-300 font-semibold mb-3">
                            Your code failed to compile. Please check your syntax, formatting, and imports.
                          </p>
                          <pre className="p-4 bg-[#050811] rounded-xl text-rose-250 font-mono text-xs overflow-x-auto border border-rose-900/20 max-h-[250px] custom-scrollbar select-text">
                            {compileError}
                          </pre>
                        </div>
                      </div>
                    );
                  }

                  if (runtimeError) {
                    return (
                      <div className="space-y-4 text-left">
                        <div className="p-5 bg-red-950/15 border border-red-900/35 rounded-2xl">
                          <div className="flex items-center gap-3 text-red-400 mb-2">
                            <XCircle className="h-6 w-6 text-red-500" />
                            <h3 className="text-base font-extrabold uppercase tracking-wider">Runtime Error</h3>
                          </div>
                          <p className="text-xs text-red-300 font-semibold mb-3">
                            An error occurred while executing your program at runtime.
                          </p>
                          <pre className="p-4 bg-[#050811] rounded-xl text-rose-250 font-mono text-xs overflow-x-auto border border-red-900/20 max-h-[250px] custom-scrollbar select-text">
                            {runtimeError}
                          </pre>
                        </div>
                      </div>
                    );
                  }

                  if (isTimeLimitExceeded) {
                    return (
                      <div className="space-y-4 text-left">
                        <div className="p-5 bg-amber-955/15 border border-amber-900/35 rounded-2xl">
                          <div className="flex items-center gap-3 text-amber-400 mb-2">
                            <Clock className="h-6 w-6 text-amber-500" />
                            <h3 className="text-base font-extrabold uppercase tracking-wider">Time Limit Exceeded</h3>
                          </div>
                          <p className="text-xs text-amber-300 font-semibold mb-3">
                            Your program exceeded the allowed execution time limit.
                          </p>
                          <pre className="p-4 bg-[#050811] rounded-xl text-amber-250 font-mono text-xs overflow-x-auto border border-amber-900/20 max-h-[250px] custom-scrollbar">
                            {output?.stderr || output?.error || 'Execution timeout.'}
                          </pre>
                        </div>
                      </div>
                    );
                  }

                  if (isMemoryLimitExceeded) {
                    return (
                      <div className="space-y-4 text-left">
                        <div className="p-5 bg-amber-955/15 border border-amber-900/35 rounded-2xl">
                          <div className="flex items-center gap-3 text-amber-400 mb-2">
                            <Cpu className="h-6 w-6 text-amber-500" />
                            <h3 className="text-base font-extrabold uppercase tracking-wider">Memory Limit Exceeded</h3>
                          </div>
                          <p className="text-xs text-amber-300 font-semibold mb-3">
                            Your program exceeded the allowed memory usage limit.
                          </p>
                          <pre className="p-4 bg-[#050811] rounded-xl text-amber-250 font-mono text-xs overflow-x-auto border border-amber-900/20 max-h-[250px] custom-scrollbar">
                            {output?.stderr || output?.error || 'Execution out of memory.'}
                          </pre>
                        </div>
                      </div>
                    );
                  }

                  if (generalError) {
                    return (
                      <div className="space-y-4 text-left">
                        <div className="p-5 bg-red-955/15 border border-red-900/35 rounded-2xl">
                          <div className="flex items-center gap-3 text-red-400 mb-2">
                            <XCircle className="h-6 w-6 text-red-500" />
                            <h3 className="text-base font-extrabold uppercase tracking-wider">Execution Error</h3>
                          </div>
                          <p className="text-xs text-red-300 font-semibold mb-3">
                            The compiler/runner encountered an error:
                          </p>
                          <pre className="p-4 bg-[#050811] rounded-xl text-red-250 font-mono text-xs overflow-x-auto border border-red-900/20 max-h-[250px] custom-scrollbar select-text">
                            {generalError}
                          </pre>
                        </div>
                      </div>
                    );
                  }

                  // Normal execution results
                  if (testCases.length > 0) {
                    return (
                      <div className="space-y-4 text-left">
                        <div className="flex flex-wrap items-center gap-2 py-1">
                          {testCases.map((result, idx) => (
                            <button
                              key={idx}
                              onClick={() => setSelectedCaseIdx(idx)}
                              className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg border transition-all duration-200 outline-none ${
                                selectedCaseIdx === idx
                                  ? 'bg-blue-600 border-blue-600 text-white shadow-md'
                                  : 'bg-transparent border-slate-800 hover:bg-slate-800 text-slate-300'
                              }`}
                            >
                              <span className={selectedCaseIdx === idx ? 'text-white' : (result.passed ? 'text-emerald-450' : 'text-red-450')}>
                                {result.passed ? '✓' : '✗'}
                              </span>
                              <span>Test {idx + 1}</span>
                            </button>
                          ))}
                        </div>

                        {/* Test Case Details */}
                        {testCases[selectedCaseIdx] && (
                          <div className="space-y-4">
                            {/* Input */}
                            <div>
                              <span className="text-[10px] font-extrabold text-slate-500 uppercase block mb-1">Input</span>
                              <pre className="p-4 bg-[#0e131f] border border-slate-800/80 rounded-xl text-[#4ade80] font-mono text-xs overflow-x-auto select-text">
                                {testCases[selectedCaseIdx].is_hidden ? '****' : testCases[selectedCaseIdx].input || '(No input)'}
                              </pre>
                            </div>

                            {/* Your Output */}
                            <div>
                              <span className="text-[10px] font-extrabold text-slate-550 uppercase block mb-1">Your Output</span>
                              <pre className="p-4 bg-[#0e131f] border border-slate-800/80 rounded-xl text-[#4ade80] font-mono text-xs overflow-x-auto select-text">
                                {testCases[selectedCaseIdx].is_hidden ? '****' : testCases[selectedCaseIdx].actual_output || '(No output)'}
                              </pre>
                            </div>

                            {/* Expected Output */}
                            <div>
                              <span className="text-[10px] font-extrabold text-slate-550 uppercase block mb-1">Expected Output</span>
                              <pre className="p-4 bg-[#0e131f] border border-slate-800/80 rounded-xl text-[#4ade80] font-mono text-xs overflow-x-auto select-text">
                                {testCases[selectedCaseIdx].is_hidden ? '****' : testCases[selectedCaseIdx].expected_output || '(No expected output)'}
                              </pre>
                            </div>

                            {/* Errors Details */}
                            {testCases[selectedCaseIdx].error_message && (
                              <div className="mt-2">
                                <span className="text-[10px] font-extrabold text-rose-500 uppercase block mb-1">Error Details</span>
                                <pre className="p-4 bg-red-950/20 border border-red-900/35 rounded-xl text-rose-200 font-mono text-xs overflow-x-auto select-text">
                                  {testCases[selectedCaseIdx].error_message}
                                </pre>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  }

                  if (output?.sampleTest) {
                    return (
                      <div className="space-y-4 text-left">
                        <div className="flex flex-wrap items-center gap-2 py-1">
                          <button className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-indigo-650 border border-indigo-500 text-white shadow-md">
                            <span className={output.sampleTest.passed ? 'text-emerald-400' : 'text-red-400'}>
                              {output.sampleTest.passed ? '✓' : '✗'}
                            </span>
                            <span>Sample test case</span>
                          </button>
                        </div>

                        {/* Input */}
                        <div>
                          <span className="text-[10px] font-extrabold text-slate-500 uppercase block mb-1">Input</span>
                          <pre className="p-4 bg-[#0e131f] border border-slate-800/80 rounded-xl text-[#4ade80] font-mono text-xs overflow-x-auto select-text">
                            {question?.sample_input || '(No input)'}
                          </pre>
                        </div>

                        {/* Actual Output */}
                        <div>
                          <span className="text-[10px] font-extrabold text-slate-550 uppercase block mb-1">Your Output</span>
                          <pre className="p-4 bg-[#0e131f] border border-slate-800/80 rounded-xl text-[#4ade80] font-mono text-xs overflow-x-auto select-text">
                            {output.sampleTest.actual || '(No output)'}
                          </pre>
                        </div>

                        {/* Expected Output */}
                        <div>
                          <span className="text-[10px] font-extrabold text-slate-550 uppercase block mb-1">Expected Output</span>
                          <pre className="p-4 bg-[#0e131f] border border-slate-800/80 rounded-xl text-[#4ade80] font-mono text-xs overflow-x-auto select-text">
                            {output.sampleTest.expected || '(No expected output)'}
                          </pre>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div className="py-12 text-center text-slate-500 border border-dashed border-slate-800 rounded-xl font-bold">
                      No run history available. Compile your solution first.
                    </div>
                  );
                })()}
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
