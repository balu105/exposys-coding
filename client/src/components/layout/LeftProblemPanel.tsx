import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, ListChecks, ChevronLeft, ChevronRight, Hash, Info, Send, Bot, TerminalSquare, Sparkles } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { selectCode, selectLanguage } from '../../redux/testSlice';
import { aiAPI } from '../../services/api';

interface Question {
  id?: number | string;
  title?: string;
  description?: string;
  difficulty?: string;
  constraints?: string;
  sample_input?: string;
  sample_output?: string;
  input_format?: string;
  output_format?: string;
  notes?: string;
  starter_code?: Record<string, string>;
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
  error?: string;
  progress?: number;
  results?: any[];
  sampleTest?: any;
}

interface LeftProblemPanelProps {
  question?: Question;
  tab: 'problem' | 'output' | 'submissions' | 'hints';
  setTab: (value: 'problem' | 'output' | 'submissions' | 'hints') => void;
  questions: Question[];
  qIndex: number;
  onQuestionChange: (index: number) => void;
  output?: OutputData | null;
}

const difficultyStyle: Record<string, string> = {
  easy: 'badge badge-success text-xs font-bold px-3 py-1',
  medium: 'badge badge-warning text-xs font-bold px-3 py-1',
  hard: 'badge badge-error text-xs font-bold px-3 py-1',
};

export default function LeftProblemPanel({
  question,
  tab,
  setTab,
  questions,
  qIndex,
  onQuestionChange,
  output,
}: LeftProblemPanelProps) {
  const activeQuestion = question || {};
  const difficulty = activeQuestion.difficulty?.toLowerCase?.() || 'medium';

  // Redux state to get code for AI Context
  const codeStore = useSelector(selectCode);
  const languageStore = useSelector(selectLanguage);
  
  // AI assistant chat state
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; content: string }[]>([]);
  const [inputMsg, setInputMsg] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Initialize chatbot messages when question changes
  useEffect(() => {
    setMessages([
      {
        role: 'assistant',
        content: `Hi there! I am your AI Proctor & Code Assistant. 🤖\n\nHow can I help you with "${activeQuestion.title || 'this challenge'}" today? You can type a question, ask for hints, or detect bugs using the quick helpers below!`,
      },
    ]);
  }, [activeQuestion.id]);

  // Scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isAiLoading]);

  const handleSendMessage = async (customPrompt?: string) => {
    const promptText = customPrompt || inputMsg;
    if (!promptText.trim()) return;

    const newUserMsg = { role: 'user' as const, content: promptText };
    setMessages((prev) => [...prev, newUserMsg]);
    setInputMsg('');
    setIsAiLoading(true);

    // Get current code written by candidate
    const currentCode = activeQuestion.id
      ? codeStore[activeQuestion.id]?.[languageStore] || activeQuestion.starter_code?.[languageStore] || ''
      : '';

    try {
      let aiResponse = '';
      const promptLower = promptText.toLowerCase();

      if (promptLower.includes('hint') || promptLower.includes('clue')) {
        const { data } = await aiAPI.hint({
          code: currentCode,
          language: languageStore,
          problemStatement: activeQuestion.description,
        });
        aiResponse = data.hint || data.message || 'I cannot generate a hint right now.';
      } else if (promptLower.includes('bug') || promptLower.includes('error') || promptLower.includes('fail')) {
        const { data } = await aiAPI.detect({
          code: currentCode,
          language: languageStore,
          context: activeQuestion.description,
        });
        aiResponse = data.bugs || data.message || 'I could not find any potential bugs.';
      } else if (promptLower.includes('explain') || promptLower.includes('how does')) {
        const { data } = await aiAPI.explain({
          code: currentCode,
          language: languageStore,
          problemStatement: activeQuestion.description,
        });
        aiResponse = data.explanation || data.message || 'I cannot generate an explanation at this moment.';
      } else {
        // General query
        const { data } = await aiAPI.analyze({
          code: currentCode,
          language: languageStore,
          context: `User query: ${promptText}\nProblem Statement: ${activeQuestion.description}`,
        });
        aiResponse = data.analysis || data.message || 'I could not analyze that request.';
      }

      setMessages((prev) => [...prev, { role: 'assistant', content: aiResponse }]);
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || 'AI Assistant is temporarily unavailable. Please verify your GEMINI_API_KEY config.';
      setMessages((prev) => [...prev, { role: 'assistant', content: errorMsg }]);
    } finally {
      setIsAiLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 h-full text-slate-300 select-none">
      
      {/* ── QUESTION NAVIGATOR CARD ── */}
      <motion.div 
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="premium-card flex items-center justify-between gap-4 !p-4 border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b101a]"
      >
        <div className="flex items-center gap-3">
          <div className="icon-circle h-9 w-9 shrink-0">
            <Hash className="h-5 w-5" />
          </div>
          <div className="text-left">
            <p className="text-[9px] font-extrabold uppercase tracking-widest text-slate-400 dark:text-slate-500">Problem</p>
            <p className="text-sm font-extrabold text-slate-900 dark:text-white">Q{qIndex + 1} of {questions.length}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => onQuestionChange(qIndex - 1)}
            disabled={qIndex === 0}
            className="p-2 rounded-xl border-2 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="h-4 w-4 text-slate-600 dark:text-slate-400" />
          </button>
          
          <div className="flex gap-1 mx-1.5">
            {questions.map((_, i) => (
              <div 
                key={i} 
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === qIndex ? 'w-4 bg-indigo-650' : 'w-1.5 bg-slate-200 dark:bg-slate-800'
                }`}
              />
            ))}
          </div>

          <button
            onClick={() => onQuestionChange(qIndex + 1)}
            disabled={qIndex >= questions.length - 1}
            className="p-2 rounded-xl border-2 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ChevronRight className="h-4 w-4 text-slate-600 dark:text-slate-400" />
          </button>
        </div>
      </motion.div>

      {/* ── MAIN CONTENT CARD ── */}
      <motion.div 
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="premium-card flex flex-col flex-1 overflow-hidden !p-0 border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b101a] min-h-[500px]"
      >
        {/* Modern Tabs Bar */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 px-4 pt-1">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setTab('problem')}
              className={`flex items-center gap-2 px-4 py-3.5 text-xs font-extrabold uppercase tracking-wider transition-all duration-200 border-b-2 outline-none ${
                tab === 'problem' 
                  ? 'border-indigo-600 text-indigo-650 dark:text-white' 
                  : 'border-transparent text-slate-455 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              <BookOpen className="h-4 w-4" />
              <span>Description</span>
            </button>
            
            <button
              onClick={() => setTab('submissions')}
              className={`flex items-center gap-2 px-4 py-3.5 text-xs font-extrabold uppercase tracking-wider transition-all duration-200 border-b-2 outline-none ${
                tab === 'submissions' 
                  ? 'border-indigo-600 text-indigo-650 dark:text-white' 
                  : 'border-transparent text-slate-455 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              <ListChecks className="h-4 w-4" />
              <span>Submissions</span>
            </button>
          </div>

          {/* AI Chat Tab */}
          <button
            onClick={() => setTab('hints')}
            className={`flex items-center justify-center p-2 rounded-xl transition-all duration-250 ${
              tab === 'hints' 
                ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400' 
                : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
            }`}
            title="AI Code Assistant"
          >
            <Bot className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content Container */}
        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar min-h-0 text-left">
          <AnimatePresence mode="wait">
            
            {/* 1. PROBLEM DESCRIPTION */}
            {tab === 'problem' ? (
              <motion.div
                key="desc"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className="space-y-6"
              >
                {/* Title & Difficulty Bar */}
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                      {activeQuestion.title || 'Coding Challenge'}
                    </h2>
                    <span className={difficultyStyle[difficulty] || difficultyStyle.medium}>
                      {activeQuestion.difficulty || 'Medium'}
                    </span>
                  </div>
                  <div className="text-sm leading-7 text-slate-650 dark:text-slate-300 whitespace-pre-wrap font-medium">
                    {activeQuestion.description || 'No description provided.'}
                  </div>
                </div>

                {/* Formats Details (8pt grid padding) */}
                {(activeQuestion.input_format || activeQuestion.output_format) && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {activeQuestion.input_format && (
                      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30">
                        <p className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2">Input Format</p>
                        <p className="text-xs text-slate-600 dark:text-slate-350 leading-relaxed font-semibold">{activeQuestion.input_format}</p>
                      </div>
                    )}
                    {activeQuestion.output_format && (
                      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30">
                        <p className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2">Output Format</p>
                        <p className="text-xs text-slate-600 dark:text-slate-350 leading-relaxed font-semibold">{activeQuestion.output_format}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Example Test Cases */}
                {(activeQuestion.sample_input || activeQuestion.sample_output) && (
                  <div className="space-y-4 pt-2">
                    <h3 className="text-xs font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                      <Sparkles className="h-4 w-4 text-indigo-500" /> Example Case
                    </h3>
                    
                    <div className="space-y-3">
                      {activeQuestion.sample_input && (
                        <div className="space-y-1.5">
                          <span className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Sample Input</span>
                          <pre className="p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-indigo-650 dark:text-indigo-400 font-mono text-xs overflow-x-auto">
                            {activeQuestion.sample_input}
                          </pre>
                        </div>
                      )}
                      
                      {activeQuestion.sample_output && (
                        <div className="space-y-1.5">
                          <span className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Sample Output</span>
                          <pre className="p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-emerald-650 dark:text-emerald-400 font-mono text-xs overflow-x-auto">
                            {activeQuestion.sample_output}
                          </pre>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Constraints Card */}
                {activeQuestion.constraints && (
                  <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-900/30 bg-amber-50/50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400">
                    <p className="text-[10px] font-extrabold uppercase tracking-widest mb-2 flex items-center gap-1.5">
                      <Info className="h-3.5 w-3.5 text-amber-500" />
                      Constraints
                    </p>
                    <p className="text-xs leading-relaxed font-semibold whitespace-pre-wrap">{activeQuestion.constraints}</p>
                  </div>
                )}
              </motion.div>
            ) : tab === 'submissions' ? (
              
              /* 2. SUBMISSIONS LIST */
              <motion.div
                key="subs"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-4"
              >
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 p-4">
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-350 uppercase tracking-wider">Submission Results</p>
                  <p className="mt-1 text-2xs text-slate-455">Compilation results and statistics against sample cases.</p>
                </div>
                
                {output?.results?.length ? (
                  <div className="space-y-3">
                    {output.results.map((item, idx) => (
                      <div
                        key={idx}
                        className={`rounded-xl border p-4 bg-slate-50/30 dark:bg-slate-900/30 ${
                          item.passed 
                            ? 'border-emerald-250 dark:border-emerald-900/30 shadow-sm shadow-emerald-50' 
                            : 'border-rose-250 dark:border-rose-900/30 shadow-sm shadow-rose-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3 mb-3">
                          <div>
                            <p className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">Test Case {idx + 1}</p>
                            <p className={`mt-0.5 text-sm font-extrabold ${item.passed ? 'text-emerald-600' : 'text-rose-600'}`}>
                              {item.passed ? 'Passed' : 'Failed'}
                            </p>
                          </div>
                          
                          <span className={`badge ${item.passed ? 'badge-success' : 'badge-error'} text-2xs font-extrabold`}>
                            {item.passed ? 'Passed' : 'Failed'}
                          </span>
                        </div>
                        
                        <div className="text-2xs text-slate-550 dark:text-slate-400 space-y-1.5 font-mono bg-white dark:bg-slate-950 p-3 rounded-xl border border-slate-100 dark:border-slate-850">
                          <p><span className="text-slate-400">Input:</span> {item.input || 'N/A'}</p>
                          <p><span className="text-slate-400">Expected:</span> {item.expected_output || 'N/A'}</p>
                          <p>
                            <span className="text-slate-400">Actual Output:</span>{' '}
                            <span className={item.passed ? 'text-emerald-600 font-bold' : 'text-rose-600 font-bold'}>
                              {item.actual_output || '(No output)'}
                            </span>
                          </p>
                          {item.error_message && (
                            <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                              <span className="text-slate-400 block mb-1">Error Details:</span>
                              <pre className="text-rose-500 font-bold whitespace-pre-wrap">
                                {item.error_message}
                              </pre>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-800 bg-transparent p-8 text-center text-slate-400 dark:text-slate-500 font-semibold text-sm">
                    No run history available. Compile your solution first.
                  </div>
                )}
              </motion.div>
            ) : (
              
              /* 3. AI CHAT ASSISTANT PANEL */
              <motion.div
                key="ai-assistant"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex flex-col h-full min-h-[420px] max-h-[70vh]"
              >
                {/* Chat Bubble Feed */}
                <div className="flex-1 overflow-y-auto space-y-4 p-1 custom-scrollbar min-h-0 pr-2">
                  {messages.map((msg, index) => (
                    <div
                      key={index}
                      className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      {msg.role === 'assistant' && (
                        <div className="h-8 w-8 rounded-xl bg-orange-50 dark:bg-orange-950/20 border border-orange-200/50 dark:border-orange-900/30 flex items-center justify-center text-[#f97316] shrink-0 shadow-sm">
                          <Bot className="h-4 w-4" />
                        </div>
                      )}
                      
                      <div
                        className={`rounded-2xl px-4 py-3 text-sm max-w-[85%] whitespace-pre-wrap leading-relaxed shadow-sm ${
                          msg.role === 'user'
                            ? 'bg-indigo-600 text-white rounded-tr-none'
                            : 'bg-slate-50 dark:bg-[#0e1320] text-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-tl-none font-medium'
                        }`}
                      >
                        {msg.content}
                      </div>
                    </div>
                  ))}
                  
                  {isAiLoading && (
                    <div className="flex gap-3 justify-start">
                      <div className="h-8 w-8 rounded-xl bg-orange-50 dark:bg-orange-950/20 border border-orange-200/50 dark:border-orange-900/30 flex items-center justify-center text-[#f97316] shrink-0 animate-pulse">
                        <Bot className="h-4 w-4" />
                      </div>
                      
                      <div className="bg-slate-50 dark:bg-[#0e1320] border border-slate-200 dark:border-slate-800 rounded-2xl rounded-tl-none px-4 py-3 text-xs animate-pulse flex items-center gap-1">
                        <div className="h-1.5 w-1.5 bg-[#f97316] rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                        <div className="h-1.5 w-1.5 bg-[#f97316] rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                        <div className="h-1.5 w-1.5 bg-[#f97316] rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>

                {/* Helper Quick buttons (Pill outlines) */}
                <div className="mt-4 flex flex-wrap gap-2 py-3.5 border-t border-slate-200 dark:border-slate-850">
                  <button
                    onClick={() => handleSendMessage('Give me a hint for this solution')}
                    disabled={isAiLoading}
                    className="btn-secondary !px-3 !py-1.5 !rounded-lg text-xs font-semibold"
                  >
                    💡 Hint
                  </button>
                  <button
                    onClick={() => handleSendMessage('Check my current code for bugs or errors')}
                    disabled={isAiLoading}
                    className="btn-secondary !px-3 !py-1.5 !rounded-lg text-xs font-semibold"
                  >
                    🐛 Bug Check
                  </button>
                  <button
                    onClick={() => handleSendMessage('Explain how my solution code works')}
                    disabled={isAiLoading}
                    className="btn-secondary !px-3 !py-1.5 !rounded-lg text-xs font-semibold"
                  >
                    📝 Explain Code
                  </button>
                </div>

                {/* Chat message form */}
                <div className="mt-2 flex items-center gap-2 border-t border-slate-200 dark:border-slate-800/80 pt-3">
                  <input
                    type="text"
                    value={inputMsg}
                    onChange={(e) => setInputMsg(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder="Ask assistant..."
                    disabled={isAiLoading}
                    className="input-field !py-2.5 flex-1 bg-white dark:bg-[#0e131f] border-slate-200 dark:border-slate-800 focus:border-indigo-500"
                  />
                  <button
                    onClick={() => handleSendMessage()}
                    disabled={isAiLoading || !inputMsg.trim()}
                    className="btn-primary !p-3 shrink-0"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
