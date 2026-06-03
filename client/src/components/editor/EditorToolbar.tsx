import { Maximize2, RotateCcw, Sun, Moon, Terminal } from 'lucide-react';
import { useState } from 'react';

const languageOptions = [
  { value: 'python', label: 'Python' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'cpp', label: 'C++' },
  { value: 'c', label: 'C' },
  { value: 'java', label: 'Java' },
];

interface EditorToolbarProps {
  language: string;
  onLanguageChange: (value: string) => void;
  onFullscreen: () => void;
  onReset: () => void;
}

export default function EditorToolbar({
  language,
  onLanguageChange,
  onFullscreen,
  onReset,
}: EditorToolbarProps) {
  const [isDark, setIsDark] = useState(true);

  const toggleTheme = () => {
    setIsDark(!isDark);
    document.documentElement.classList.toggle('dark');
  };

  const activeLangLabel = languageOptions.find((l) => l.value === language)?.label || 'Python';

  return (
    <div className="flex items-center justify-between px-5 py-3 bg-[#0d1322] border-b border-slate-800 sticky top-0 z-30 select-none">
      {/* Left side: Code Label */}
      <div className="flex items-center gap-2">
        <Terminal className="h-4 w-4 text-slate-400" />
        <span className="text-sm font-semibold text-slate-350 tracking-wide">Code</span>
      </div>

      {/* Right side: Editor Options */}
      <div className="flex items-center gap-4">
        {/* Language Dropdown Selector */}
        <div className="relative group">
          <select
            value={language}
            onChange={(e) => onLanguageChange(e.target.value)}
            className="appearance-none bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-semibold py-1.5 pl-3 pr-8 rounded-lg border border-slate-800 outline-none cursor-pointer transition-colors"
          >
            {languageOptions.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2 text-slate-400">
            <svg className="fill-current h-3 w-3" viewBox="0 0 20 20">
              <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
            </svg>
          </div>
        </div>

        {/* Light/Dark Toggle */}
        <button
          onClick={toggleTheme}
          className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          title="Toggle Theme"
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        {/* Fullscreen Toggle */}
        <button
          onClick={onFullscreen}
          className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          title="Fullscreen Editor"
        >
          <Maximize2 className="h-4 w-4" />
        </button>

        {/* Reset Code Toggle */}
        <button
          onClick={onReset}
          className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          title="Reset Code"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
