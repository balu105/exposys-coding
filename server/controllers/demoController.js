import compilerService from '../services/compilerService.js';

// ─── Demo question definitions with visible + hidden test cases ───────────────
const DEMO_QUESTIONS = {
  1: {
    title: 'Two Sum',
    visibleTests: [
      { input: '4\n2 7 11 15\n9',  expected_output: '0 1',  label: 'Example 1' },
      { input: '3\n3 2 4\n6',      expected_output: '1 2',  label: 'Example 2' },
      { input: '2\n3 3\n6',        expected_output: '0 1',  label: 'Example 3' },
    ],
    hiddenTests: [
      { input: '4\n1 2 3 4\n7',    expected_output: '2 3',  label: 'Hidden 1', is_hidden: true },
      { input: '5\n0 4 3 0 1\n0',  expected_output: '0 3',  label: 'Hidden 2', is_hidden: true },
      { input: '2\n-1 -2\n-3',     expected_output: '0 1',  label: 'Hidden 3', is_hidden: true },
      { input: '3\n100 75 25\n100',expected_output: '1 2',  label: 'Hidden 4', is_hidden: true },
    ],
    // Wrapper code that reads stdin and calls user's solution
    wrappers: {
      python: `
import sys
data = sys.stdin.read().split()
n = int(data[0])
nums = list(map(int, data[1:n+1]))
target = int(data[n+1])
result = twoSum(nums, target)
print(*result)
`,
      javascript: `
const lines = require('fs').readFileSync('/dev/stdin','utf8').trim().split('\\n');
const n = parseInt(lines[0]);
const nums = lines[1].trim().split(' ').map(Number);
const target = parseInt(lines[2]);
const result = twoSum(nums, target);
console.log(result.join(' '));
`,
      cpp: `
int main(){
  int n; cin>>n;
  vector<int> nums(n);
  for(int i=0;i<n;i++) cin>>nums[i];
  int target; cin>>target;
  auto res = twoSum(nums, target);
  cout<<res[0]<<" "<<res[1]<<endl;
  return 0;
}
`,
      java: `
public static void main(String[] args) throws Exception {
  java.util.Scanner sc = new java.util.Scanner(System.in);
  int n = sc.nextInt();
  int[] nums = new int[n];
  for(int i=0;i<n;i++) nums[i]=sc.nextInt();
  int target = sc.nextInt();
  int[] res = new Solution().twoSum(nums, target);
  System.out.println(res[0]+" "+res[1]);
}
`,
    },
  },
  2: {
    title: 'Longest Substring Without Repeating Characters',
    visibleTests: [
      { input: 'abcabcbb', expected_output: '3', label: 'Example 1' },
      { input: 'bbbbb',    expected_output: '1', label: 'Example 2' },
      { input: 'pwwkew',   expected_output: '3', label: 'Example 3' },
    ],
    hiddenTests: [
      { input: '',          expected_output: '0', label: 'Hidden 1', is_hidden: true },
      { input: 'a',         expected_output: '1', label: 'Hidden 2', is_hidden: true },
      { input: 'aab',       expected_output: '2', label: 'Hidden 3', is_hidden: true },
      { input: 'dvdf',      expected_output: '3', label: 'Hidden 4', is_hidden: true },
      { input: 'abcdefghijklmnopqrstuvwxyz', expected_output: '26', label: 'Hidden 5', is_hidden: true },
    ],
    wrappers: {
      python: `
import sys
s = sys.stdin.read().strip()
print(lengthOfLongestSubstring(s))
`,
      javascript: `
const s = require('fs').readFileSync('/dev/stdin','utf8').trim();
console.log(lengthOfLongestSubstring(s));
`,
      cpp: `
int main(){ string s; getline(cin,s); cout<<lengthOfLongestSubstring(s)<<endl; return 0; }
`,
      java: `
public static void main(String[] args) throws Exception {
  String s = new java.util.Scanner(System.in).nextLine();
  System.out.println(new Solution().lengthOfLongestSubstring(s));
}
`,
    },
  },
  3: {
    title: 'Merge K Sorted Lists',
    visibleTests: [
      { input: '3\n3 1 4 5\n3 1 3 4\n2 2 6', expected_output: '1 1 2 3 4 4 5 6', label: 'Example 1' },
      { input: '0\n',                          expected_output: '',                 label: 'Example 2' },
    ],
    hiddenTests: [
      { input: '1\n1 0',                       expected_output: '0',                label: 'Hidden 1', is_hidden: true },
      { input: '2\n2 1 2\n2 3 4',              expected_output: '1 2 3 4',         label: 'Hidden 2', is_hidden: true },
    ],
    wrappers: {
      python: `
import sys, heapq
data = sys.stdin.read().split('\\n')
k = int(data[0])
lists = []
for i in range(1, k+1):
    row = list(map(int, data[i].split()[1:]))
    lists.append(row)
# Flatten and sort as simple merge
import heapq
result = list(heapq.merge(*lists))
print(*result)
`,
      javascript: `
const lines = require('fs').readFileSync('/dev/stdin','utf8').trim().split('\\n');
const k = parseInt(lines[0]);
const all = [];
for(let i=1;i<=k;i++){
  const parts = lines[i].trim().split(' ').slice(1).map(Number);
  all.push(...parts);
}
all.sort((a,b)=>a-b);
console.log(all.join(' '));
`,
      cpp: `
int main(){
  int k; cin>>k;
  vector<int> all;
  for(int i=0;i<k;i++){
    int n; cin>>n;
    for(int j=0;j<n;j++){ int x; cin>>x; all.push_back(x); }
  }
  sort(all.begin(),all.end());
  for(int x:all) cout<<x<<" ";
  cout<<endl;
  return 0;
}
`,
      java: `
public static void main(String[] args) throws Exception {
  java.util.Scanner sc = new java.util.Scanner(System.in);
  int k = sc.nextInt();
  java.util.List<Integer> all = new java.util.ArrayList<>();
  for(int i=0;i<k;i++){
    int n=sc.nextInt();
    for(int j=0;j<n;j++) all.add(sc.nextInt());
  }
  java.util.Collections.sort(all);
  StringBuilder sb=new StringBuilder();
  for(int x:all) sb.append(x).append(" ");
  System.out.println(sb.toString().trim());
}
`,
    },
  },
};

// Build full runnable code by appending the stdin wrapper to user code
function buildFullCode(userCode, language, questionId) {
  const q = DEMO_QUESTIONS[questionId];
  if (!q) return userCode;
  const wrapper = q.wrappers[language] || '';
  // For Java, inject main inside a class wrapper
  if (language === 'java') {
    return `import java.util.*;\nclass Main {\n${userCode}\n${wrapper}\n}`;
  }
  return userCode + '\n' + wrapper;
}

// ── POST /api/demo/run ─────────────────────────────────────────────────────────
export const demoRun = async (req, res, next) => {
  try {
    const { code, language, stdin = '', questionId } = req.body;
    if (!code || !language) {
      return res.status(400).json({ success: false, message: 'code and language are required' });
    }

    // If questionId provided, build wrapped code for stdin-based evaluation
    const fullCode = questionId ? buildFullCode(code, language, questionId) : code;

    const result = await compilerService.executeCode({
      code: fullCode,
      language,
      stdin,
      timeLimit: 5,
      memoryLimit: 256,
    });

    res.json({
      success: true,
      status:         result.status,
      status_description: result.status_description,
      stdout:         result.stdout,
      stderr:         result.stderr,
      compile_output: result.compile_output,
      time:           result.time,
      memory:         result.memory,
    });
  } catch (err) {
    if (err.message?.includes('Docker') || err.message?.includes('Unsupported EXECUTION_ENGINE')) {
      return res.status(503).json({
        success: false,
        message: err.message,
      });
    }
    next(err);
  }
};

// ── POST /api/demo/submit ─────────────────────────────────────────────────────
export const demoSubmit = async (req, res, next) => {
  try {
    const { code, language, questionId } = req.body;
    if (!code || !language || !questionId) {
      return res.status(400).json({ success: false, message: 'code, language and questionId are required' });
    }

    const q = DEMO_QUESTIONS[questionId];
    if (!q) return res.status(404).json({ success: false, message: 'Question not found' });

    const allTests = [
      ...q.visibleTests.map(t => ({ ...t, is_hidden: false })),
      ...q.hiddenTests,
    ];

    const fullCode = buildFullCode(code, language, questionId);

    const { passed, total, results } = await compilerService.runAgainstTestCases({
      code: fullCode,
      language,
      testCases: allTests,
    });

    const score = Math.round((passed / total) * 100);

    res.json({
      success: true,
      passed,
      total,
      score,
      results: results.map((r, i) => ({
        index:          i + 1,
        label:          allTests[i].label,
        is_hidden:      allTests[i].is_hidden,
        passed:         r.passed,
        actual_output:  r.is_hidden ? (r.passed ? '✓ Correct' : '✗ Wrong') : r.actual_output,
        expected_output:r.is_hidden ? (r.passed ? '✓' : '✗') : r.expected_output,
        time_ms:        r.time_ms,
        memory_kb:      r.memory_kb,
        error_message:  r.error_message,
      })),
    });
  } catch (err) {
    if (err.message?.includes('Docker') || err.message?.includes('Unsupported EXECUTION_ENGINE')) {
      return res.status(503).json({
        success: false,
        message: err.message,
      });
    }
    next(err);
  }
};
