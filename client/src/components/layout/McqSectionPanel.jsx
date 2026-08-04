import React from 'react';
import { ChevronLeft, ChevronRight, CheckCircle2, ShieldAlert, ListChecks, Hash, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function McqSectionPanel({
  questions = [],
  answers = {},
  selectedIdx = 0,
  setSelectedIdx,
  onOptionSelect,
  onSubmitSection,
  isSubmitting = false
}) {
  const currentQuestion = questions[selectedIdx];
  const totalQuestions = questions.length;
  const answeredCount = Object.keys(answers).length;

  if (!currentQuestion) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px] text-slate-400">
        <p className="text-lg">No MCQ questions available in this section.</p>
        <button 
          onClick={onSubmitSection}
          className="mt-4 px-6 py-2.5 btn-primary"
        >
          Proceed to Coding Section
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto grid w-full max-w-[2000px] gap-6 px-6 py-6 h-[calc(100vh-64px)] lg:grid-cols-[320px_minmax(0,1fr)] overflow-hidden select-none">
      
      {/* ── LEFT SIDEBAR: QUESTION LIST & PROGRESS ── */}
      <div className="min-h-0 flex flex-col gap-4 overflow-hidden">
        
        {/* 1. SECTION IDENTIFIER / NAVIGATOR HEADER CARD */}
        <motion.div 
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="premium-card flex items-center justify-between gap-4 !p-4 border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b101a]"
        >
          <div className="flex items-center gap-3">
            <div className="icon-circle h-9 w-9 shrink-0">
              <ListChecks className="h-5 w-5" />
            </div>
            <div className="text-left">
              <p className="text-[9px] font-extrabold uppercase tracking-widest text-slate-400 dark:text-slate-500">Assessment</p>
              <p className="text-sm font-extrabold text-slate-900 dark:text-white">MCQ Section</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setSelectedIdx(idx => Math.max(0, idx - 1))}
              disabled={selectedIdx === 0}
              className="p-2 rounded-xl border-2 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="h-4 w-4 text-slate-600 dark:text-slate-400" />
            </button>
            <button
              onClick={() => setSelectedIdx(idx => Math.min(totalQuestions - 1, idx + 1))}
              disabled={selectedIdx === totalQuestions - 1}
              className="p-2 rounded-xl border-2 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronRight className="h-4 w-4 text-slate-600 dark:text-slate-400" />
            </button>
          </div>
        </motion.div>

        {/* 2. MAIN NAVIGATOR CARD */}
        <motion.div 
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="premium-card flex flex-col flex-1 overflow-hidden !p-0 border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b101a] min-h-[400px]"
        >
          {/* Mock Tab Header */}
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 px-4 pt-1">
            <button className="flex items-center gap-2 px-4 py-3.5 text-xs font-extrabold uppercase tracking-wider transition-all duration-200 border-b-2 border-indigo-600 text-indigo-650 dark:text-white outline-none">
              <Hash className="h-4 w-4" />
              <span>Questions</span>
            </button>
          </div>

          {/* Sidebar Body */}
          <div className="flex-1 flex flex-col justify-between p-5 overflow-y-auto min-h-0">
            {/* Grid of Numbers */}
            <div className="mb-6">
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-3 text-left">Navigate Questions</p>
              <div className="grid grid-cols-5 gap-2">
                {questions.map((q, idx) => {
                  const isAnswered = answers[q.id] !== undefined;
                  const isActive = idx === selectedIdx;

                  return (
                    <button
                      key={q.id}
                      onClick={() => setSelectedIdx(idx)}
                      className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs transition duration-150 ${
                        isActive 
                          ? 'bg-indigo-600 text-white ring-2 ring-indigo-400 shadow-sm' 
                          : isAnswered 
                            ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-850 hover:bg-emerald-100 dark:hover:bg-emerald-950/50' 
                            : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bottom Progress & Proctored Notice */}
            <div className="border-t border-slate-200 dark:border-slate-800/60 pt-4 mt-auto">
              <div className="flex justify-between items-center text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 text-left">
                <span>Progress</span>
                <span>{answeredCount} of {totalQuestions} answered</span>
              </div>
              
              <div className="progress-bar mb-4">
                <div 
                  className="progress-fill"
                  style={{ width: `${(answeredCount / totalQuestions) * 100}%` }}
                />
              </div>

              <div className="flex items-start gap-2 p-3 rounded-xl border border-amber-200 dark:border-amber-900/30 bg-amber-50/50 dark:bg-amber-950/20 text-[11px] text-amber-700 dark:text-amber-400 font-semibold leading-relaxed text-left">
                <ShieldAlert className="w-4.5 h-4.5 text-amber-500 shrink-0 mt-0.5" />
                <span>Once submitted, you cannot return to the MCQ section.</span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* ── RIGHT PANEL: MAIN QUESTION DISPLAY & OPTIONS (MIMICKING EDITOR WORKSPACE) ── */}
      <div className="min-h-0 flex flex-col overflow-hidden">
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="premium-card flex flex-col flex-1 min-h-0 overflow-hidden !p-0 border border-slate-200 dark:border-slate-800 bg-[#0d1322] relative"
        >
          {/* Dark Header Toolbar (matches EditorToolbar styling) */}
          <div className="flex items-center justify-between px-5 py-3 bg-[#0d1322] border-b border-slate-800 sticky top-0 z-30 select-none text-slate-300 shrink-0">
            <div className="flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-indigo-400" />
              <span className="text-sm font-semibold tracking-wide">Question {selectedIdx + 1} of {totalQuestions}</span>
            </div>
            
            <div className="flex items-center gap-2 text-[11px] font-bold">
              <span className="px-2.5 py-1 bg-slate-900 rounded-lg border border-slate-800 text-slate-400">
                Score: {currentQuestion.marks || 10} Points
              </span>
            </div>
          </div>

          {/* Question / Options Area (scrollable body with editor bg contrast) */}
          <div className="flex-1 overflow-y-auto p-8 bg-white dark:bg-[#0b101a] text-left">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentQuestion.id}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.15 }}
                className="space-y-6"
              >
                {/* Title & Description */}
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white mb-4 leading-snug">
                    {currentQuestion.title}
                  </h2>
                  {currentQuestion.description && (
                    <div className="text-slate-650 dark:text-slate-300 text-sm leading-relaxed whitespace-pre-wrap font-medium bg-slate-50/50 dark:bg-slate-900/35 border border-slate-200 dark:border-slate-850 p-5 rounded-xl">
                      {currentQuestion.description}
                    </div>
                  )}
                </div>

                {/* Option Choice Rows */}
                <div className="space-y-3">
                  <p className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2">Select Answer</p>
                  
                  {currentQuestion.options.map((opt, oIdx) => {
                    const isSelected = answers[currentQuestion.id] === oIdx;

                    return (
                      <button
                        key={oIdx}
                        onClick={() => onOptionSelect(currentQuestion.id, oIdx)}
                        className={`w-full text-left p-4 rounded-xl border flex items-center justify-between transition-all duration-200 ${
                          isSelected
                            ? 'bg-indigo-50/60 dark:bg-indigo-950/20 border-indigo-650 text-indigo-700 dark:text-indigo-400 shadow-sm font-semibold'
                            : 'bg-slate-50/40 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800/80 text-slate-700 dark:text-slate-350 hover:bg-slate-100/50 dark:hover:bg-slate-900 hover:border-slate-350 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <div className={`w-7 h-7 rounded-xl flex items-center justify-center border font-bold text-xs transition duration-150 ${
                            isSelected 
                              ? 'border-indigo-600 bg-indigo-600 text-white shadow-md shadow-indigo-500/25' 
                              : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-500 dark:text-slate-400'
                          }`}>
                            {String.fromCharCode(65 + oIdx)}
                          </div>
                          <span className="text-sm font-semibold leading-relaxed">{opt}</span>
                        </div>
                        {isSelected && <CheckCircle2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Action Footer controls (matches console footer styling) */}
          <div className="flex items-center justify-between px-6 py-4 bg-[#0d1322] border-t border-slate-800 shrink-0">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSelectedIdx(idx => Math.max(0, idx - 1))}
                disabled={selectedIdx === 0}
                className="flex items-center justify-center gap-1.5 px-4 py-2 border border-slate-800 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold text-slate-300 rounded-lg transition"
              >
                <ChevronLeft className="w-4 h-4" /> Previous
              </button>
              <button
                onClick={() => setSelectedIdx(idx => Math.min(totalQuestions - 1, idx + 1))}
                disabled={selectedIdx === totalQuestions - 1}
                className="flex items-center justify-center gap-1.5 px-4 py-2 border border-slate-800 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold text-slate-300 rounded-lg transition"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              onClick={onSubmitSection}
              disabled={isSubmitting}
              className="px-6 py-2 bg-indigo-650 hover:bg-indigo-700 disabled:opacity-50 text-xs font-bold text-white rounded-lg transition-all duration-200 shadow-md shadow-indigo-900/10 active:scale-95"
            >
              {isSubmitting ? 'Submitting...' : 'Submit MCQ Section & Proceed'}
            </button>
          </div>
        </motion.div>
      </div>

    </div>
  );
}
