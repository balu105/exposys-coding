import 'dotenv/config';
import compilerService from './modules/compiler/compilerService.js';

async function testCompiler() {
  console.log('--- Starting Compiler Diagnostic ---');
  
  // 1. Check Docker
  const dockerAvailable = await compilerService.checkDocker();
  console.log(`[Diagnostic] Docker Available: ${dockerAvailable}`);

  // 2. Test simple execution (Python)
  console.log('[Diagnostic] Testing Python execution...');
  try {
    const result = await compilerService.executeCode({
      code: 'print("Hello from Exposys Diagnostic!")',
      language: 'python',
      stdin: ''
    });
    if (result.stdout.trim().includes('Hello from Exposys Diagnostic')) {
      console.log('✅ Python execution successful!');
    } else {
      console.error('❌ Python execution failed output:', result.stdout);
    }
  } catch (err) {
    console.error('❌ Python execution error:', err.message);
  }

  // 3. Test Batch Testcase execution
  console.log('[Diagnostic] Testing Batch Testcase execution (Sequential Fallback)...');
  try {
    const batchResult = await compilerService.runAgainstTestCases({
      code: 'val = input()\nprint(int(val) * 2)',
      language: 'python',
      testCases: [
        { input: '5', expected: '10' },
        { input: '12', expected: '24' }
      ],
      onProgress: (p) => console.log(`  [Progress] ${p.caseIndex}/${p.total} cases processed...`)
    });
    
    console.log(`[Diagnostic] Batch Result: ${batchResult.passed}/${batchResult.total} passed`);
    batchResult.results.forEach((r, i) => {
      console.log(`  Case #${i+1}: ${r.passed ? '✅' : '❌'} | Expected: "${r.expected_output}" | Actual: "${r.actual_output}"`);
    });

    if (batchResult.passed === 2) {
      console.log('✅ Batch execution successful!');
    } else {
      console.error('❌ Batch execution failed.');
    }
  } catch (err) {
    console.error('❌ Batch execution error:', err.message);
  }

  console.log('--- Diagnostic Complete ---');
  process.exit(0);
}

testCompiler();
