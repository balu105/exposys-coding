import { useState, useRef } from 'react';
import Editor from '@monaco-editor/react';
import {
  Play, Send, ChevronLeft, ChevronRight, Clock, Shield,
  CheckCircle, XCircle, Terminal, BookOpen, Maximize2,
  Eye, AlertTriangle, Wifi, Code2, RotateCcw
} from 'lucide-react';
import toast from 'react-hot-toast';

// ─── Mock test data ───────────────────────────────────────────────────────────
const MOCK_TEST = {
  title: 'Full Stack Assessment — Round 1',
  duration_minutes: 90,
  proctoring_enabled: true,
  questions: [
    {
      id: 1,
      title: 'Two Sum',
      difficulty: 'easy',
      description: `Given an array of integers \`nums\` and an integer \`target\`, return indices of the two numbers such that they add up to target.

You may assume that each input would have exactly one solution, and you may not use the same element twice.

Return the answer in any order.`,
      examples: [
        { input: 'nums = [2,7,11,15], target = 9', output: '[0,1]', explanation: 'nums[0] + nums[1] = 2 + 7 = 9' },
        { input: 'nums = [3,2,4], target = 6',     output: '[1,2]', explanation: 'nums[1] + nums[2] = 2 + 4 = 6' },
      ],
      constraints: ['2 ≤ nums.length ≤ 10⁴', '-10⁹ ≤ nums[i] ≤ 10⁹', '-10⁹ ≤ target ≤ 10⁹'],
      starter: {
        python: `def twoSum(nums, target):\n    # Write your solution here\n    pass\n\n# Test\nprint(twoSum([2, 7, 11, 15], 9))`,
        javascript: `/**\n * @param {number[]} nums\n * @param {number} target\n * @return {number[]}\n */\nfunction twoSum(nums, target) {\n    // Write your solution here\n}\n\nconsole.log(twoSum([2, 7, 11, 15], 9));`,
        cpp: `#include <vector>\n#include <unordered_map>\nusing namespace std;\n\nvector<int> twoSum(vector<int>& nums, int target) {\n    // Write your solution here\n}\n\nint main() {\n    vector<int> nums = {2, 7, 11, 15};\n    auto res = twoSum(nums, 9);\n    return 0;\n}`,
        java: `import java.util.*;\n\nclass Solution {\n    public int[] twoSum(int[] nums, int target) {\n        // Write your solution here\n        return new int[]{};\n    }\n}`,
      },
    },
    {
      id: 2,
      title: 'Longest Substring Without Repeating Characters',
      difficulty: 'medium',
      description: `Given a string \`s\`, find the length of the **longest substring** without repeating characters.

A **substring** is a contiguous non-empty sequence of characters within a string.`,
      examples: [
        { input: 's = "abcabcbb"', output: '3', explanation: 'The answer is "abc", with the length of 3.' },
        { input: 's = "bbbbb"',    output: '1', explanation: 'The answer is "b", with the length of 1.' },
      ],
      constraints: ['0 ≤ s.length ≤ 5 × 10⁴', 's consists of English letters, digits, symbols and spaces.'],
      starter: {
        python: `def lengthOfLongestSubstring(s: str) -> int:\n    # Write your solution here\n    pass\n\nprint(lengthOfLongestSubstring("abcabcbb"))`,
        javascript: `function lengthOfLongestSubstring(s) {\n    // Write your solution here\n}\n\nconsole.log(lengthOfLongestSubstring("abcabcbb"));`,
        cpp: `#include <string>\nusing namespace std;\n\nint lengthOfLongestSubstring(string s) {\n    // Write your solution here\n    return 0;\n}`,
        java: `class Solution {\n    public int lengthOfLongestSubstring(String s) {\n        // Write your solution here\n        return 0;\n    }\n}`,
      },
    },
    {
      id: 3,
      title: 'Merge K Sorted Lists',
      difficulty: 'hard',
      description: `You are given an array of \`k\` linked-lists lists, each linked-list is sorted in ascending order.

Merge all the linked-lists into one sorted linked-list and return it.`,
      examples: [
        { input: 'lists = [[1,4,5],[1,3,4],[2,6]]', output: '[1,1,2,3,4,4,5,6]', explanation: 'Merging all three lists into one sorted list.' },
      ],
      constraints: ['k == lists.length', '0 ≤ k ≤ 10⁴', '0 ≤ lists[i].length ≤ 500'],
      starter: {
        python: `class ListNode:\n    def __init__(self, val=0, next=None):\n        self.val = val\n        self.next = next\n\ndef mergeKLists(lists):\n    # Write your solution here\n    pass`,
        javascript: `function mergeKLists(lists) {\n    // Write your solution here\n}\n`,
        cpp: `struct ListNode {\n    int val;\n    ListNode *next;\n};\n\nListNode* mergeKLists(vector<ListNode*>& lists) {\n    // Write your solution here\n    return nullptr;\n}`,
        java: `class Solution {\n    public ListNode mergeKLists(ListNode[] lists) {\n        // Write your solution here\n        return null;\n    }\n}`,
      },
    },
  ],
};

const LANGUAGES = ['python', 'javascript', 'cpp', 'java'];
const LANG_MONACO = { python: 'python', javascript: 'javascript', cpp: 'cpp', java: 'java' };

const MOCK_RESULTS = {
  passed: [
    { id: 1, input: 'nums=[2,7,11,15], target=9', expected: '[0,1]', got: '[0,1]', time: '12ms', ok: true },
    { id: 2, input: 'nums=[3,2,4], target=6',     expected: '[1,2]', got: '[1,2]', time: '8ms',  ok: true },
    { id: 3, input: 'nums=[3,3], target=6',         expected: '[0,1]', got: '[0,1]', time: '9ms',  ok: true },
  ],
  failed: [
    { id: 4, input: 'nums=[1,2,3], target=7', expected: '[...]', got: 'null', time: '6ms', ok: false },
  ],
};

export default function DemoIDE() {
  const [qIdx,      setQIdx     ] = useState(0);
  const [language,  setLanguage ] = useState('python');
  const [code,      setCode     ] = useState({});
  const [tab,       setTab      ] = useState('problem');   // problem | output | results
  const [running,   setRunning  ] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [output,    setOutput   ] = useState(null);
  const [timeLeft,              ] = useState('01:24:37');
  const [suspicion,             ] = useState(3);
  const [fontSize,  setFontSize ] = useState(14);
  const editorRef = useRef(null);

  const question = MOCK_TEST.questions[qIdx];
  const currentCode = code[`${qIdx}-${language}`] ?? question.starter[language];

  const handleCodeChange = (val) => setCode(c => ({ ...c, [`${qIdx}-${language}`]: val || '' }));

  const handleRun = () => {
    if (!currentCode.trim()) { toast.error('Write some code first!'); return; }
    setRunning(true);
    setTab('output');
    setTimeout(() => {
      setOutput({
        stdout: '[0, 1]\n',
        runtime: '32ms',
        memory: '14.3 MB',
        status: 'Accepted',
      });
      setRunning(false);
      toast.success('✅ Code executed successfully!');
    }, 1800);
  };

  const handleSubmit = () => {
    if (!currentCode.trim()) { toast.error('Write some code first!'); return; }
    setRunning(true);
    setTab('results');
    setTimeout(() => {
      setSubmitted(true);
      setRunning(false);
      setOutput(MOCK_RESULTS);
      toast.success('🎉 3/4 test cases passed!');
    }, 2200);
  };

  const handleReset = () => {
    setCode(c => ({ ...c, [`${qIdx}-${language}`]: question.starter[language] }));
    toast('Code reset to starter template', { icon: '🔄' });
  };

  const diffColor = { easy: 'badge-easy', medium: 'badge-medium', hard: 'badge-hard' };

  return (
    <div className="h-screen flex flex-col bg-slate-950 text-white overflow-hidden">

      {/* ── Top bar ─────────────────────────────────────────────── */}
      <header className="h-12 bg-slate-900 border-b border-slate-700 flex items-center justify-between px-4 shrink-0 z-50">
        {/* Left — brand + test name */}
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center">
            <Shield className="w-4 h-4 text-white" />
          </div>
          <span className="text-xs font-bold text-white hidden sm:block">Exposys SecureCode</span>
          <span className="text-slate-500 text-xs hidden sm:block">•</span>
          <span className="text-xs text-slate-300 truncate max-w-48">{MOCK_TEST.title}</span>
        </div>

        {/* Center — question nav pills */}
        <div className="flex gap-1.5">
          {MOCK_TEST.questions.map((q, i) => (
            <button key={i} onClick={() => setQIdx(i)}
              className={`w-7 h-7 rounded-lg text-xs font-bold transition-all ${
                i === qIdx
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >{i + 1}</button>
          ))}
        </div>

        {/* Right — timer, proctor badge, submit */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 px-3 py-1 bg-slate-800 rounded-lg border border-slate-600">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            <span className="font-mono text-sm font-bold text-amber-300">{timeLeft}</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-800 rounded-lg border border-emerald-700">
            <Wifi className="w-3 h-3 text-emerald-400 animate-pulse" />
            <Eye className="w-3 h-3 text-emerald-400" />
            <span className="text-[10px] font-bold text-emerald-400">PROCTORED</span>
          </div>
          {suspicion > 0 && (
            <div className="flex items-center gap-1 px-2.5 py-1 bg-amber-950 rounded-lg border border-amber-700">
              <AlertTriangle className="w-3 h-3 text-amber-400" />
              <span className="text-[10px] font-bold text-amber-400">{suspicion} warn</span>
            </div>
          )}
          <button onClick={handleSubmit} disabled={running}
            className="flex items-center gap-1.5 px-4 py-1.5 bg-blue-600 hover:bg-blue-500 rounded-lg text-xs font-bold text-white transition-colors disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            Submit
          </button>
        </div>
      </header>

      {/* ── Main split ──────────────────────────────────────────── */}
      <div className="flex-1 flex overflow-hidden">

        {/* LEFT — Problem panel */}
        <div className="w-[42%] min-w-80 flex flex-col bg-slate-900 border-r border-slate-700 overflow-hidden">

          {/* Panel tabs */}
          <div className="flex border-b border-slate-700 shrink-0">
            {[
              { id: 'problem', label: 'Problem',  icon: BookOpen  },
              { id: 'output',  label: 'Output',   icon: Terminal  },
              { id: 'results', label: 'Test Cases',icon: CheckCircle },
            ].map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => setTab(id)}
                className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold transition-colors border-b-2 ${
                  tab === id
                    ? 'border-blue-500 text-blue-400'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />{label}
              </button>
            ))}
          </div>

          {/* Panel content */}
          <div className="flex-1 overflow-y-auto p-5 text-sm">

            {tab === 'problem' && (
              <div className="space-y-5">
                {/* Title + diff */}
                <div className="flex items-center gap-3">
                  <h2 className="text-base font-bold text-white">{question.title}</h2>
                  <span className={diffColor[question.difficulty]}>{question.difficulty}</span>
                </div>

                {/* Description */}
                <p className="text-slate-300 leading-relaxed whitespace-pre-line">{question.description}</p>

                {/* Examples */}
                <div className="space-y-3">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Examples</p>
                  {question.examples.map((ex, i) => (
                    <div key={i} className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-2">
                      <div>
                        <span className="text-[10px] font-bold text-slate-500 uppercase">Input</span>
                        <pre className="text-xs font-mono text-emerald-300 mt-1">{ex.input}</pre>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-slate-500 uppercase">Output</span>
                        <pre className="text-xs font-mono text-blue-300 mt-1">{ex.output}</pre>
                      </div>
                      {ex.explanation && (
                        <p className="text-[11px] text-slate-400"><span className="font-bold">Explanation:</span> {ex.explanation}</p>
                      )}
                    </div>
                  ))}
                </div>

                {/* Constraints */}
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Constraints</p>
                  <ul className="space-y-1">
                    {question.constraints.map((c, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs text-slate-300">
                        <span className="text-blue-500 mt-0.5">•</span>{c}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {tab === 'output' && (
              <div className="space-y-4">
                {running ? (
                  <div className="flex flex-col items-center justify-center py-12 gap-3">
                    <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                    <p className="text-slate-400 text-sm">Running your code…</p>
                  </div>
                ) : output && !Array.isArray(output) && output.stdout ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <span className={`text-xs font-bold px-3 py-1 rounded-full ${output.status === 'Accepted' ? 'bg-emerald-900 text-emerald-300' : 'bg-red-900 text-red-300'}`}>
                        {output.status}
                      </span>
                      <span className="text-xs text-slate-400">Runtime: <b className="text-white">{output.runtime}</b></span>
                      <span className="text-xs text-slate-400">Memory: <b className="text-white">{output.memory}</b></span>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-500 uppercase mb-2">Stdout</p>
                      <pre className="bg-slate-800 rounded-xl p-4 text-xs font-mono text-emerald-300 border border-slate-700">{output.stdout}</pre>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 gap-2 text-slate-500">
                    <Terminal className="w-10 h-10" />
                    <p className="text-sm">Run your code to see output</p>
                  </div>
                )}
              </div>
            )}

            {tab === 'results' && (
              <div className="space-y-4">
                {running ? (
                  <div className="flex flex-col items-center justify-center py-12 gap-3">
                    <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                    <p className="text-slate-400 text-sm">Evaluating test cases…</p>
                  </div>
                ) : submitted && output && typeof output === 'object' && output.passed ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 p-4 bg-emerald-950 rounded-xl border border-emerald-700">
                      <CheckCircle className="w-5 h-5 text-emerald-400" />
                      <div>
                        <p className="font-bold text-emerald-300">{output.passed.length}/{output.passed.length + output.failed.length} Test Cases Passed</p>
                        <p className="text-xs text-emerald-600">
                          {Math.round(output.passed.length / (output.passed.length + output.failed.length) * 100)}% score
                        </p>
                      </div>
                    </div>
                    {[...output.passed, ...output.failed].map(tc => (
                      <div key={tc.id} className={`p-4 rounded-xl border text-xs space-y-2 ${tc.ok ? 'bg-emerald-950/40 border-emerald-800' : 'bg-red-950/40 border-red-800'}`}>
                        <div className="flex items-center gap-2">
                          {tc.ok
                            ? <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                            : <XCircle    className="w-3.5 h-3.5 text-red-400"     />}
                          <span className={`font-bold ${tc.ok ? 'text-emerald-300' : 'text-red-300'}`}>
                            Test Case {tc.id} — {tc.ok ? 'Passed' : 'Failed'} ({tc.time})
                          </span>
                        </div>
                        <div className="font-mono space-y-1 pl-5 text-slate-400">
                          <p>Input: <span className="text-slate-200">{tc.input}</span></p>
                          <p>Expected: <span className="text-emerald-300">{tc.expected}</span></p>
                          <p>Got: <span className={tc.ok ? 'text-emerald-300' : 'text-red-300'}>{tc.got}</span></p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 gap-2 text-slate-500">
                    <CheckCircle className="w-10 h-10" />
                    <p className="text-sm">Submit to see test case results</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Question navigator footer */}
          <div className="shrink-0 border-t border-slate-700 px-4 py-2.5 flex items-center justify-between">
            <button onClick={() => setQIdx(i => Math.max(0, i - 1))} disabled={qIdx === 0}
              className="flex items-center gap-1 text-xs text-slate-400 hover:text-white disabled:opacity-30 transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Previous
            </button>
            <span className="text-xs text-slate-500">{qIdx + 1} / {MOCK_TEST.questions.length}</span>
            <button onClick={() => setQIdx(i => Math.min(MOCK_TEST.questions.length - 1, i + 1))} disabled={qIdx === MOCK_TEST.questions.length - 1}
              className="flex items-center gap-1 text-xs text-slate-400 hover:text-white disabled:opacity-30 transition-colors"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* RIGHT — Editor panel */}
        <div className="flex-1 flex flex-col overflow-hidden">

          {/* Editor toolbar */}
          <div className="h-10 bg-slate-900 border-b border-slate-700 flex items-center justify-between px-4 shrink-0 gap-3">
            <div className="flex items-center gap-2">
              <Code2 className="w-4 h-4 text-slate-400" />
              {/* Language selector */}
              <select value={language} onChange={e => setLanguage(e.target.value)}
                className="bg-slate-800 border border-slate-600 text-slate-200 text-xs rounded-lg px-2.5 py-1 focus:outline-none focus:border-blue-500"
              >
                {LANGUAGES.map(l => (
                  <option key={l} value={l}>{l.charAt(0).toUpperCase() + l.slice(1)}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              {/* Font size */}
              <div className="flex items-center gap-1 bg-slate-800 border border-slate-600 rounded-lg px-2 py-1">
                <button onClick={() => setFontSize(s => Math.max(10, s - 1))} className="text-slate-400 hover:text-white text-xs w-4">−</button>
                <span className="text-xs text-slate-300 w-6 text-center">{fontSize}</span>
                <button onClick={() => setFontSize(s => Math.min(24, s + 1))} className="text-slate-400 hover:text-white text-xs w-4">+</button>
              </div>
              {/* Reset */}
              <button onClick={handleReset} className="flex items-center gap-1 px-2.5 py-1 text-xs text-slate-400 hover:text-white bg-slate-800 border border-slate-600 rounded-lg transition-colors">
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
              <button className="flex items-center gap-1 px-2.5 py-1 text-xs text-slate-400 hover:text-white bg-slate-800 border border-slate-600 rounded-lg transition-colors">
                <Maximize2 className="w-3 h-3" /> Full
              </button>
            </div>
          </div>

          {/* Monaco Editor */}
          <div className="flex-1 overflow-hidden">
            <Editor
              key={`${qIdx}-${language}`}
              height="100%"
              language={LANG_MONACO[language]}
              value={currentCode}
              onChange={handleCodeChange}
              onMount={e => { editorRef.current = e; }}
              theme="vs-dark"
              options={{
                fontSize,
                fontFamily: '"Fira Code", "JetBrains Mono", Menlo, monospace',
                fontLigatures: true,
                minimap: { enabled: true, scale: 1 },
                lineNumbers: 'on',
                renderLineHighlight: 'all',
                scrollBeyondLastLine: false,
                tabSize: 4,
                automaticLayout: true,
                padding: { top: 16, bottom: 16 },
                bracketPairColorization: { enabled: true },
                cursorBlinking: 'smooth',
                smoothScrolling: true,
                contextmenu: false,         // disabled for proctoring
              }}
            />
          </div>

          {/* Bottom action bar */}
          <div className="h-12 bg-slate-900 border-t border-slate-700 flex items-center justify-between px-4 shrink-0">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="font-mono">{LANG_MONACO[language]}</span>
              <span>•</span>
              <span>UTF-8</span>
              <span>•</span>
              <span>Ln {1}, Col {1}</span>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={handleRun} disabled={running}
                className="flex items-center gap-1.5 px-5 py-2 bg-slate-700 hover:bg-slate-600 border border-slate-600 rounded-lg text-xs font-bold text-white transition-colors disabled:opacity-40"
              >
                {running
                  ? <><span className="w-3.5 h-3.5 border border-white border-t-transparent rounded-full animate-spin" /> Running…</>
                  : <><Play className="w-3.5 h-3.5 text-emerald-400" /> Run Code</>
                }
              </button>
              <button onClick={handleSubmit} disabled={running}
                className="flex items-center gap-1.5 px-5 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-xs font-bold text-white transition-colors disabled:opacity-40"
              >
                <Send className="w-3.5 h-3.5" /> Submit Solution
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
