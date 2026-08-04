/**
 * Enterprise-grade Judge Engine
 * Handles comparison of expected vs actual outputs with multiple strategies
 */

/**
 * Normalize output for comparison
 * Handles whitespace, trailing newlines, etc.
 */
const normalizeOutput = (output) => {
  return output
    .trim() // Remove leading/trailing whitespace
    .split('\n')
    .map((line) => line.trimEnd()) // Remove trailing whitespace from each line
    .join('\n');
};

/**
 * Token-based comparison (most common)
 * Compares outputs token by token, ignoring whitespace variations
 */
export const compareTokens = (actual, expected) => {
  const actualTokens = normalizeOutput(actual).split(/\s+/).filter(Boolean);
  const expectedTokens = normalizeOutput(expected).split(/\s+/).filter(Boolean);

  if (actualTokens.length !== expectedTokens.length) {
    return { passed: false, mismatchLine: 0, details: 'Different number of tokens' };
  }

  for (let i = 0; i < actualTokens.length; i++) {
    if (actualTokens[i] !== expectedTokens[i]) {
      return {
        passed: false,
        mismatchLine: i,
        expected: expectedTokens[i],
        actual: actualTokens[i],
        details: `Token mismatch at position ${i}`,
      };
    }
  }

  return { passed: true, details: 'Token comparison passed' };
};

/**
 * Line-based comparison (exact match)
 * Compares outputs line by line
 */
export const compareLines = (actual, expected) => {
  const actualLines = normalizeOutput(actual).split('\n');
  const expectedLines = normalizeOutput(expected).split('\n');

  if (actualLines.length !== expectedLines.length) {
    return {
      passed: false,
      mismatchLine: Math.min(actualLines.length, expectedLines.length),
      details: `Different number of lines: ${actualLines.length} vs ${expectedLines.length}`,
    };
  }

  for (let i = 0; i < actualLines.length; i++) {
    if (actualLines[i].trim() !== expectedLines[i].trim()) {
      return {
        passed: false,
        mismatchLine: i,
        expected: expectedLines[i],
        actual: actualLines[i],
        details: `Line mismatch at line ${i + 1}`,
      };
    }
  }

  return { passed: true, details: 'Line comparison passed' };
};

/**
 * Floating-point comparison with precision
 * Compares numeric outputs with tolerance for floating-point errors
 */
export const compareFloatingPoint = (actual, expected, tolerance = 1e-9) => {
  const actualTokens = normalizeOutput(actual).split(/\s+/).filter(Boolean);
  const expectedTokens = normalizeOutput(expected).split(/\s+/).filter(Boolean);

  if (actualTokens.length !== expectedTokens.length) {
    return { passed: false, details: 'Different number of tokens' };
  }

  for (let i = 0; i < actualTokens.length; i++) {
    const expectedNum = parseFloat(expectedTokens[i]);
    const actualNum = parseFloat(actualTokens[i]);

    // If both are numbers, compare with tolerance
    if (!isNaN(expectedNum) && !isNaN(actualNum)) {
      const diff = Math.abs(expectedNum - actualNum);
      const relativeError = Math.abs(diff / expectedNum);

      if (relativeError > tolerance && diff > tolerance) {
        return {
          passed: false,
          details: `Floating-point mismatch at token ${i}: expected ${expectedNum}, got ${actualNum}`,
        };
      }
    } else if (expectedTokens[i] !== actualTokens[i]) {
      // If not numbers, must match exactly
      return {
        passed: false,
        details: `Token mismatch at position ${i}: expected ${expectedTokens[i]}, got ${actualTokens[i]}`,
      };
    }
  }

  return { passed: true, details: 'Floating-point comparison passed' };
};

/**
 * Multi-line floating-point comparison
 * Compares each line as floating-point numbers
 */
export const compareLineFloatingPoint = (actual, expected, tolerance = 1e-9) => {
  const actualLines = normalizeOutput(actual).split('\n');
  const expectedLines = normalizeOutput(expected).split('\n');

  if (actualLines.length !== expectedLines.length) {
    return {
      passed: false,
      details: `Different number of lines: ${actualLines.length} vs ${expectedLines.length}`,
    };
  }

  for (let i = 0; i < actualLines.length; i++) {
    const actualTokens = actualLines[i].trim().split(/\s+/).filter(Boolean);
    const expectedTokens = expectedLines[i].trim().split(/\s+/).filter(Boolean);

    if (actualTokens.length !== expectedTokens.length) {
      return {
        passed: false,
        mismatchLine: i,
        details: `Different number of tokens on line ${i + 1}`,
      };
    }

    for (let j = 0; j < actualTokens.length; j++) {
      const expectedNum = parseFloat(expectedTokens[j]);
      const actualNum = parseFloat(actualTokens[j]);

      if (!isNaN(expectedNum) && !isNaN(actualNum)) {
        const diff = Math.abs(expectedNum - actualNum);
        const relativeError = Math.abs(diff / expectedNum);

        if (relativeError > tolerance && diff > tolerance) {
          return {
            passed: false,
            mismatchLine: i,
            details: `Line ${i + 1}: expected ${expectedNum}, got ${actualNum}`,
          };
        }
      } else if (expectedTokens[j] !== actualTokens[j]) {
        return {
          passed: false,
          mismatchLine: i,
          details: `Line ${i + 1}: token mismatch`,
        };
      }
    }
  }

  return { passed: true, details: 'Floating-point line comparison passed' };
};

/**
 * Case-insensitive comparison
 * Useful for problems where output case doesn't matter
 */
export const compareCaseInsensitive = (actual, expected) => {
  const actualNorm = normalizeOutput(actual).toLowerCase();
  const expectedNorm = normalizeOutput(expected).toLowerCase();

  if (actualNorm === expectedNorm) {
    return { passed: true, details: 'Case-insensitive comparison passed' };
  }

  return {
    passed: false,
    details: 'Case-insensitive comparison failed',
    expected: expectedNorm,
    actual: actualNorm,
  };
};

/**
 * Similarity scoring (partial credit)
 * Returns a score 0-100 representing output similarity
 */
export const calculateSimilarityScore = (actual, expected) => {
  const actualTokens = normalizeOutput(actual).split(/\s+/).filter(Boolean);
  const expectedTokens = normalizeOutput(expected).split(/\s+/).filter(Boolean);

  if (actualTokens.length === 0 && expectedTokens.length === 0) return 100;
  if (expectedTokens.length === 0) return 0;

  let matches = 0;
  const maxLength = Math.max(actualTokens.length, expectedTokens.length);

  for (let i = 0; i < maxLength; i++) {
    if (i < actualTokens.length && i < expectedTokens.length && actualTokens[i] === expectedTokens[i]) {
      matches++;
    }
  }

  return Math.round((matches / maxLength) * 100);
};

/**
 * Main comparison function
 * Selects best comparison strategy based on problem type
 */
export const compareOutputs = (
  actual,
  expected,
  options = {
    strategy: 'tokens', // tokens, lines, float, float-lines, case-insensitive
    tolerance: 1e-9,
    partialCredit: false,
  }
) => {
  if (!actual || !expected) {
    return {
      passed: false,
      details: 'Empty output',
    };
  }

  let comparisonResult;

  switch (options.strategy) {
    case 'lines':
      comparisonResult = compareLines(actual, expected);
      break;

    case 'float':
      comparisonResult = compareFloatingPoint(actual, expected, options.tolerance);
      break;

    case 'float-lines':
      comparisonResult = compareLineFloatingPoint(actual, expected, options.tolerance);
      break;

    case 'case-insensitive':
      comparisonResult = compareCaseInsensitive(actual, expected);
      break;

    case 'tokens':
    default:
      comparisonResult = compareTokens(actual, expected);
  }

  // Add partial credit score if needed
  if (!comparisonResult.passed && options.partialCredit) {
    comparisonResult.similarityScore = calculateSimilarityScore(actual, expected);
  }

  return comparisonResult;
};

/**
 * Calculate final verdict for a submission
 */
export const calculateVerdict = (testResults) => {
  if (!testResults || testResults.length === 0) {
    return { verdict: 'pending', description: 'No test results' };
  }

  const passed = testResults.filter((r) => r.passed).length;
  const total = testResults.length;
  const hasError = testResults.some((r) => r.error_message);
  const hasTimeout = testResults.some((r) => r.status === 'time_limit_exceeded');
  const hasCompileError = testResults.some((r) => r.status === 'compile_error');
  const hasRuntimeError = testResults.some((r) => r.status === 'runtime_error');

  if (hasCompileError) {
    return { verdict: 'compile_error', description: 'Compilation Error' };
  }

  if (hasTimeout) {
    return { verdict: 'time_limit', description: 'Time Limit Exceeded' };
  }

  if (hasRuntimeError) {
    return { verdict: 'runtime_error', description: 'Runtime Error' };
  }

  if (hasError) {
    return { verdict: 'error', description: 'Execution Error' };
  }

  if (passed === total) {
    return { verdict: 'accepted', description: 'Accepted', testsPassed: passed, totalTests: total };
  }

  if (passed > 0) {
    return {
      verdict: 'partial',
      description: `Passed ${passed}/${total} test cases`,
      testsPassed: passed,
      totalTests: total,
    };
  }

  return {
    verdict: 'wrong_answer',
    description: `Failed ${total} test cases`,
    testsPassed: passed,
    totalTests: total,
  };
};

export default {
  compareTokens,
  compareLines,
  compareFloatingPoint,
  compareLineFloatingPoint,
  compareCaseInsensitive,
  calculateSimilarityScore,
  compareOutputs,
  calculateVerdict,
  normalizeOutput,
};
