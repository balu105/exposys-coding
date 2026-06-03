import { useMemo } from 'react';
import Editor from '@monaco-editor/react';

interface MonacoEditorProps {
  language: string;
  value: string;
  onChange: (value: string | undefined) => void;
  questionId?: string;
  fontSize?: number;
}

const languageMap: Record<string, string> = {
  python: 'python',
  javascript: 'javascript',
  cpp: 'cpp',
  c: 'c',
  java: 'java',
};

const editorOptions = (fontSize: number) => ({
  fontSize,
  fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
  fontLigatures: true,
  minimap: { enabled: true, scale: 0.75 },
  scrollBeyondLastLine: false,
  wordWrap: 'on',
  automaticLayout: true,
  tabSize: 4,
  lineNumbers: 'on',
  renderLineHighlight: 'all',
  cursorBlinking: 'smooth',
  smoothScrolling: true,
  padding: { top: 20, bottom: 20 },
  bracketPairColorization: { enabled: true },
  guides: { indentation: true },
  lineHeight: 22,
  letterSpacing: 0.5,
});

export default function MonacoEditor({ language, value, onChange, questionId, fontSize = 14 }: MonacoEditorProps) {
  const lang = useMemo(() => languageMap[language] || 'python', [language]);

  return (
    <div className="h-full w-full bg-white">
      <Editor
        key={questionId ? `${questionId}-${language}` : language}
        height="100%"
        language={lang}
        value={value}
        onChange={onChange}
        theme="vs"
        options={editorOptions(fontSize)}
        loading={<div className="flex h-full w-full items-center justify-center text-slate-400">Loading Editor...</div>}
      />
    </div>
  );
}
