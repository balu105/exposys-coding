import { motion } from 'framer-motion';
import { useState } from 'react';
import { Play, Check } from 'lucide-react';
import EditorToolbar from '../editor/EditorToolbar';
import MonacoEditor from '../editor/MonacoEditor';
import ConsolePanel from '../editor/ConsolePanel';

interface Question {
  sample_input?: string;
  sample_output?: string;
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
  results?: Array<Record<string, any>>;
  error?: string;
}

interface CenterEditorPanelProps {
  code: string;
  language: string;
  onCodeChange: (value: string | undefined) => void;
  onLanguageChange: (value: string) => void;
  onRun: () => void;
  onSubmitQuestion: () => void;
  onFullscreen: () => void;
  isRunning: boolean;
  isSubmitting: boolean;
  sampleAvailable: boolean;
  output?: OutputData | null;
  question?: Question;
  questionId?: string;
  customInput: string;
  setCustomInput: (value: string) => void;
}

const STARTER_CODE: Record<string, string> = {
  python:     '# Write your solution here\ndef solution():\n    pass\n',
  javascript: '// Write your solution here\nfunction solution() {\n    \n}\n',
  cpp:        '#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    // Write your solution here\n    return 0;\n}\n',
  c:          '#include <stdio.h>\n\nint main() {\n    // Write your solution here\n    return 0;\n}\n',
  java:       'import java.util.*;\n\npublic class Solution {\n    public static void main(String[] args) {\n        // Write your solution here\n    }\n}\n',
};

export default function CenterEditorPanel({
  code,
  language,
  onCodeChange,
  onLanguageChange,
  onRun,
  onSubmitQuestion,
  onFullscreen,
  isRunning,
  isSubmitting,
  sampleAvailable,
  output,
  question,
  questionId,
  customInput,
  setCustomInput,
}: CenterEditorPanelProps) {
  const [fontSize] = useState(14);

  const handleReset = () => {
    if (window.confirm('Are you sure you want to reset your code to the starter template? This will overwrite your current code.')) {
      const starter = question?.starter_code?.[language] || STARTER_CODE[language] || '';
      onCodeChange(starter);
    }
  };

  return (
    <div className="flex flex-col min-h-0 flex-1 h-full">
      
      {/* Editor Panel Wrapper Card */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="premium-card flex flex-col flex-1 min-h-0 overflow-hidden !p-0 border-slate-200 dark:border-slate-800 bg-[#1e1e1e] relative"
      >
        <EditorToolbar
          language={language}
          onLanguageChange={onLanguageChange}
          onFullscreen={onFullscreen}
          onReset={handleReset}
        />

        {/* Editor Container */}
        <div className="flex-1 min-h-0 min-w-0 bg-[#1e1e1e] relative">
          <MonacoEditor 
            language={language} 
            value={code} 
            onChange={onCodeChange} 
            questionId={questionId}
            fontSize={fontSize}
          />
        </div>

        {/* Action controls below Editor */}
        <div className="flex items-center justify-end gap-3 px-6 py-3 bg-[#0d1322] border-t border-slate-800 shrink-0">
          
          {/* Run Code */}
          <button
            onClick={onRun}
            disabled={isRunning}
            className="inline-flex items-center justify-center gap-2 px-6 py-2 rounded-lg font-bold text-white bg-emerald-500 hover:bg-emerald-600 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 text-xs shadow-sm"
          >
            {isRunning ? (
              <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : null}
            <span>Run</span>
          </button>

          {/* Submit Question */}
          <button
            onClick={onSubmitQuestion}
            disabled={isSubmitting}
            className="inline-flex items-center justify-center gap-2 px-6 py-2 rounded-lg font-bold text-white bg-orange-500 hover:bg-orange-600 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 text-xs shadow-sm"
          >
            {isSubmitting ? (
              <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : null}
            <span>Submit</span>
          </button>
        </div>
      </motion.div>

      {/* Structured Compilation Console Section */}
      <div className="mt-4 shrink-0 h-[35%] min-h-[150px] max-h-[50vh] resize-y overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#0b101a] shadow-lg flex flex-col">
        <ConsolePanel 
          output={output} 
          question={question} 
          isRunning={isRunning}
          customInput={customInput}
          setCustomInput={setCustomInput}
          onRun={onRun}
        />
      </div>
    </div>
  );
}
