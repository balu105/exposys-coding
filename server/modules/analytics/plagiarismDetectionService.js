import crypto from 'crypto';

/**
 * Enterprise-grade Plagiarism Detection Engine
 * Uses multiple strategies for comprehensive code similarity analysis
 */

/**
 * Tokenize source code (remove comments, normalize formatting)
 */
export const tokenizeCode = (code, language) => {
  let normalized = code;

  // Remove single-line comments
  normalized = normalized.replace(/\/\/.*$/gm, '');
  // Remove multi-line comments
  normalized = normalized.replace(/\/\*[\s\S]*?\*\//g, '');
  // Remove Python comments
  normalized = normalized.replace(/#.*$/gm, '');

  // Normalize whitespace
  normalized = normalized
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('//') && !line.startsWith('#'))
    .join(' ');

  // Split into tokens
  const tokens = normalized.split(/[\s\W]+/).filter(Boolean);

  return tokens;
};

/**
 * Generate n-grams from token sequence
 * Used for similarity comparison
 */
export const generateNGrams = (tokens, n = 3) => {
  const ngrams = {};

  for (let i = 0; i <= tokens.length - n; i++) {
    const gram = tokens.slice(i, i + n).join(' ');
    ngrams[gram] = (ngrams[gram] || 0) + 1;
  }

  return ngrams;
};

/**
 * Calculate Jaccard similarity between two ngram sets
 * Returns value between 0 and 1
 */
export const calculateJaccardSimilarity = (ngrams1, ngrams2) => {
  const set1 = new Set(Object.keys(ngrams1));
  const set2 = new Set(Object.keys(ngrams2));

  const intersection = new Set([...set1].filter((x) => set2.has(x)));
  const union = new Set([...set1, ...set2]);

  if (union.size === 0) return 0;
  return intersection.size / union.size;
};

/**
 * Calculate Cosine Similarity between two token vectors
 * Returns value between 0 and 1
 */
export const calculateCosineSimilarity = (tokens1, tokens2) => {
  const freq1 = {};
  const freq2 = {};

  tokens1.forEach((token) => {
    freq1[token] = (freq1[token] || 0) + 1;
  });

  tokens2.forEach((token) => {
    freq2[token] = (freq2[token] || 0) + 1;
  });

  const allTokens = new Set([...Object.keys(freq1), ...Object.keys(freq2)]);

  let dotProduct = 0;
  let magnitude1 = 0;
  let magnitude2 = 0;

  allTokens.forEach((token) => {
    const f1 = freq1[token] || 0;
    const f2 = freq2[token] || 0;

    dotProduct += f1 * f2;
    magnitude1 += f1 * f1;
    magnitude2 += f2 * f2;
  });

  if (magnitude1 === 0 || magnitude2 === 0) return 0;

  magnitude1 = Math.sqrt(magnitude1);
  magnitude2 = Math.sqrt(magnitude2);

  return dotProduct / (magnitude1 * magnitude2);
};

/**
 * Extract structural patterns from code
 * Useful for detecting logic-level similarity
 */
export const extractStructuralPatterns = (code, language) => {
  const patterns = [];

  // Extract function/method definitions
  const funcPattern = /(?:function|def|void|int|bool|string)\s+(\w+)\s*\(/gm;
  let match;
  while ((match = funcPattern.exec(code))) {
    patterns.push(`FUNC:${match[1]}`);
  }

  // Extract class definitions
  const classPattern = /(?:class|interface)\s+(\w+)/gm;
  while ((match = classPattern.exec(code))) {
    patterns.push(`CLASS:${match[1]}`);
  }

  // Extract control structures
  const controlPattern = /(?:if|for|while|switch)\s*\(/gm;
  patterns.push(`CONTROL:${(code.match(controlPattern) || []).length}`);

  // Extract loops
  const loopPattern = /(?:for|while)\s*\(/gm;
  patterns.push(`LOOP:${(code.match(loopPattern) || []).length}`);

  // Extract conditionals
  const ifPattern = /if\s*\(/gm;
  patterns.push(`IF:${(code.match(ifPattern) || []).length}`);

  // Extract variable names (sanitized)
  const varPattern = /(?:let|var|const|int|String|boolean)\s+(\w+)/gm;
  const varNames = [];
  while ((match = varPattern.exec(code))) {
    varNames.push(match[1]);
  }
  patterns.push(`VAR_COUNT:${varNames.length}`);

  return patterns;
};

/**
 * Compute Levenshtein distance between two strings
 * For edit distance-based similarity
 */
export const levenshteinDistance = (s1, s2) => {
  const m = s1.length;
  const n = s2.length;

  const dp = Array(m + 1)
    .fill(null)
    .map(() => Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (s1[i - 1] === s2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
  }

  return dp[m][n];
};

/**
 * Calculate normalized similarity (0-100)
 */
export const normalizeToPercentage = (similarity) => {
  return Math.round(Math.max(0, Math.min(100, similarity * 100)));
};

/**
 * Comprehensive plagiarism detection comparing two submissions
 */
export const detectPlagiarism = (code1, code2, language) => {
  const tokens1 = tokenizeCode(code1, language);
  const tokens2 = tokenizeCode(code2, language);

  // Calculate different similarity metrics
  const ngramsSmall = generateNGrams(tokens1, 2);
  const ngramsMedium = generateNGrams(tokens1, 3);
  const ngramsLarge = generateNGrams(tokens1, 4);

  const ngramsSmall2 = generateNGrams(tokens2, 2);
  const ngramsMedium2 = generateNGrams(tokens2, 3);
  const ngramsLarge2 = generateNGrams(tokens2, 4);

  // Jaccard similarity
  const jaccardSmall = calculateJaccardSimilarity(ngramsSmall, ngramsSmall2);
  const jaccardMedium = calculateJaccardSimilarity(ngramsMedium, ngramsMedium2);
  const jaccardLarge = calculateJaccardSimilarity(ngramsLarge, ngramsLarge2);

  const avgJaccard = (jaccardSmall + jaccardMedium + jaccardLarge) / 3;

  // Cosine similarity
  const cosineSim = calculateCosineSimilarity(tokens1, tokens2);

  // Structural similarity
  const patterns1 = extractStructuralPatterns(code1, language);
  const patterns2 = extractStructuralPatterns(code2, language);
  const structuralSim = patterns1.filter((p) => patterns2.includes(p)).length / Math.max(patterns1.length, 1);

  // Token similarity
  const matchingTokens = tokens1.filter((t) => tokens2.includes(t)).length;
  const tokenSim = matchingTokens / Math.max(tokens1.length, tokens2.length);

  // Normalize scores to 0-100
  const tokenSimilarity = normalizeToPercentage(tokenSim);
  const structuralSimilarity = normalizeToPercentage(structuralSim);
  const jaccardSimilarity = normalizeToPercentage(avgJaccard);
  const cosineSimilarity = normalizeToPercentage(cosineSim);

  // Calculate weighted overall similarity
  const overallSimilarity = Math.round(
    tokenSimilarity * 0.35 + structuralSimilarity * 0.25 + jaccardSimilarity * 0.25 + cosineSimilarity * 0.15
  );

  return {
    overallSimilarity: Math.min(100, Math.max(0, overallSimilarity)),
    tokenSimilarity,
    structuralSimilarity,
    jaccardSimilarity,
    cosineSimilarity,
    metrics: {
      tokensCount1: tokens1.length,
      tokensCount2: tokens2.length,
      matchingTokens,
      patternsCount1: patterns1.length,
      patternsCount2: patterns2.length,
      matchingPatterns: patterns1.filter((p) => patterns2.includes(p)).length,
    },
    flagged: overallSimilarity > 70, // Flag if similarity > 70%
    risk: overallSimilarity > 80 ? 'high' : overallSimilarity > 60 ? 'medium' : 'low',
  };
};

/**
 * Hash code for quick duplicate detection
 */
export const hashCode = (code) => {
  const normalized = tokenizeCode(code).join(' ');
  return crypto.createHash('sha256').update(normalized).digest('hex');
};

/**
 * Batch plagiarism detection for contest submissions
 */
export const detectPlagiarismBatch = (submissions) => {
  const results = [];

  for (let i = 0; i < submissions.length; i++) {
    for (let j = i + 1; j < submissions.length; j++) {
      const plagiarismReport = detectPlagiarism(
        submissions[i].code,
        submissions[j].code,
        submissions[i].language
      );

      if (plagiarismReport.flagged) {
        results.push({
          user1Id: submissions[i].userId,
          user2Id: submissions[j].userId,
          submission1Id: submissions[i].id,
          submission2Id: submissions[j].id,
          ...plagiarismReport,
        });
      }
    }
  }

  return results.sort((a, b) => b.overallSimilarity - a.overallSimilarity);
};

/**
 * Determine plagiarism severity
 */
export const determineSeverity = (similarity) => {
  if (similarity >= 90) return 'critical';
  if (similarity >= 80) return 'high';
  if (similarity >= 70) return 'medium';
  if (similarity >= 50) return 'low';
  return 'minimal';
};

export default {
  tokenizeCode,
  generateNGrams,
  calculateJaccardSimilarity,
  calculateCosineSimilarity,
  extractStructuralPatterns,
  levenshteinDistance,
  normalizeToPercentage,
  detectPlagiarism,
  detectPlagiarismBatch,
  determineSeverity,
  hashCode,
};
