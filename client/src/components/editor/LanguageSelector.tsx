import { Code2 } from 'lucide-react';

const languageOptions = [
  { value: 'python', label: 'Python' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'cpp', label: 'C++' },
  { value: 'c', label: 'C' },
  { value: 'java', label: 'Java' },
];

interface LanguageSelectorProps {
  language: string;
  onChange: (value: string) => void;
}

export default function LanguageSelector({ language, onChange }: LanguageSelectorProps) {
  return (
    <label className="inline-flex items-center gap-3 rounded-2xl bg-slate-950/95 px-4 py-3 text-sm text-slate-200 shadow-card">
      <Code2 className="h-4 w-4 text-cyan-300" />
      <span className="text-slate-400">Language</span>
      <select
        value={language}
        onChange={(event) => onChange(event.target.value)}
        className="rounded-2xl border border-white/10 bg-slate-900/90 px-3 py-2 text-sm text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
      >
        {languageOptions.map((item) => (
          <option key={item.value} value={item.value} className="bg-slate-950 text-slate-100">
            {item.label}
          </option>
        ))}
      </select>
    </label>
  );
}
