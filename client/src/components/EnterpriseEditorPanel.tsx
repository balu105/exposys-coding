import { useMemo } from 'react';
import Editor from '@monaco-editor/react';
import { Play, Send, RefreshCcw, TerminalSquare, Maximize2 } from 'lucide-react';

interface EnterpriseEditorPanelProps {
  language: string;
  value: string;
  onChange: (value: string | undefined) => void;
  onRun: () => void;
  onRunSample: () => void;
  onSubmit: () => void;
  isRunning: boolean;
  isSubmitting: boolean;
  customInput: string;
  setCustomInput: (value: string) => void;
  sampleAvailable: boolean;
}

const languageTheme = {
  python: 'python',
  javascript: 'javascript',
  cpp: 'cpp',
  c: 'c',
  java: 'java',
};

const editorOptions = {
  fontSize: 14,
  fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
  fontLigatures: true,
  minimap: { enabled: false },
  scrollBeyondLastLine: false,
  wordWrap: 'on' as const,
  automaticLayout: true,
  tabSize: 4,
  lineNumbers: 'on' as const,
  renderLineHighlight: 'line' as const,
  cursorBlinking: 'smooth' as const,
  smoothScrolling: true,
  padding: { top: 16, bottom: 16 },
  suggest: { showKeywords: true },
  bracketPairColorization: { enabled: true },
};

export default function EnterpriseEditorPanel({
  language,
  value,
  onChange,
  onRun,
  onRunSample,
  onSubmit,
  isRunning,
  isSubmitting,
  customInput,
  setCustomInput,
  sampleAvailable,
}: EnterpriseEditorPanelProps) {
  const lang = useMemo(() => languageTheme[language] || 'python', [language]);

  return (
    <div className="flex flex-col h-full overflow-hidden bg-slate-50">
      <div className="flex items-center justify-between gap-3 p-4 border-b border-slate-200 bg-white">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold uppercase text-slate-500">Editor</span>
          <span className="text-xs text-slate-400">{language.toUpperCase()}</span>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={onRun} disabled={isRunning}
            className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60">
            <Play className="w-4 h-4" /> Run
          </button>
          <button type="button" onClick={onRunSample} disabled={isRunning || !sampleAvailable}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60">
            <Play className="w-4 h-4" /> Sample
          </button>
          <button type="button" onClick={onSubmit} disabled={isSubmitting}
            className="flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-primary-700 disabled:opacity-60">
            <Send className="w-4 h-4" /> Submit
          </button>
          <button type="button" onClick={() => document.documentElement.requestFullscreen?.()}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50">
            <Maximize2 className="w-4 h-4" /> Fullscreen
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden">
        <Editor
          height="100%"
          language={lang}
          value={value}
          onChange={onChange}
          theme="vs-dark"
          options={editorOptions}
        />
      </div>

      <div className="flex flex-col gap-2 p-4 border-t border-slate-200 bg-white">
        <label className="text-xs font-semibold text-slate-600">Custom Input</label>
        <textarea
          value={customInput}
          onChange={(event) => setCustomInput(event.target.value)}
          rows={4}
          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:border-primary-400"
          placeholder="Enter custom input for the current run"
        />
      </div>
    </div>
  );
}
