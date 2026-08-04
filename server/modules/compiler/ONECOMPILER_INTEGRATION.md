/**
 * ============================================================
 * ONECOMPILER API INTEGRATION GUIDE
 * ============================================================
 * 
 * Exposys SecureCode Platform now uses OneCompiler API for
 * all code compilation and execution. This replaces the
 * previous Judge0/Piston-based local/Docker execution.
 * 
 * ============================================================
 * ARCHITECTURE
 * ============================================================
 * 
 * Frontend (React + Monaco Editor)
 *   ↓
 *   ├─ Sends code, language, input to backend
 *   └─ Never handles API keys or direct API calls
 *   
 * Backend (Node.js/Express)
 *   ├─ Validates request
 *   ├─ Stores API key securely in .env
 *   ├─ Makes authenticated request to OneCompiler API
 *   └─ Returns execution result to frontend
 *   
 * OneCompiler API
 *   ├─ Compiles code
 *   ├─ Executes code
 *   └─ Returns output/errors
 * 
 * ============================================================
 * FILE STRUCTURE
 * ============================================================
 * 
 * server/
 * ├── compiler/
 * │   ├── languages.js          # Language mapping
 * │   ├── onecompiler.js        # Main OneCompiler service
 * │   ├── judge0.js             # Export wrapper (for compatibility)
 * │   └── pistonService.js      # (Deprecated, for reference only)
 * │
 * ├── config/
 * │   └── compiler.js           # OneCompiler configuration
 * │
 * ├── controllers/
 * │   ├── submissionController.js  # Uses executeCode & runAgainstTestCases
 * │   ├── demoController.js        # Uses executeCode for demo
 * │   └── compilerController.js    # Status/health endpoints
 * │
 * └── routes/
 *     └── compiler.js           # /api/compiler/health
 * 
 * ============================================================
 * SUPPORTED LANGUAGES
 * ============================================================
 * 
 * Frontend → OneCompiler Mapping:
 * 
 * - python       → python3
 * - javascript   → javascript
 * - java         → java
 * - cpp          → cpp
 * - c            → c
 * 
 * ============================================================
 * API ENDPOINTS
 * ============================================================
 * 
 * POST /api/submissions/run
 *   - Run code with stdin (no save)
 *   - Body: { code, language, stdin, testId, questionId }
 * 
 * POST /api/submissions/submit
 *   - Submit code against test cases
 *   - Body: { code, language, testId, questionId, isFinal, allCode }
 * 
 * GET /api/compiler/health
 *   - Check compiler status
 *   - Returns: provider, supportedLanguages, health status
 * 
 * POST /api/demo/run
 *   - Run demo code
 *   - Body: { code, language, stdin, questionId }
 * 
 * POST /api/demo/submit
 *   - Submit demo code against visible test cases
 *   - Body: { code, language, questionId }
 * 
 * ============================================================
 * BACKEND EXECUTION FLOW
 * ============================================================
 * 
 * 1. Candidate sends code request to backend API
 * 
 * 2. Backend validates:
 *    - Code not empty and < 64KB
 *    - Language is supported
 *    - API key configured
 * 
 * 3. Backend calls OneCompiler API (server-to-server):
 *    POST https://api.onecompiler.com/api/v1/code/compile-and-run
 *    Headers:
 *      - Content-Type: application/json
 *      - Authorization: Bearer ${ONECOMPILER_API_KEY}
 *    Body:
 *      {
 *        language: "python3",
 *        code: "print('Hello')",
 *        input: "",
 *        compilationTimeLimit: 10,
 *        executionTimeLimit: 10,
 *        memoryLimit: 256
 *      }
 * 
 * 4. OneCompiler processes and returns:
 *    {
 *      output: "Hello\\n",
 *      executionTime: 45,
 *      memoryUsed: 12,
 *      compilationError: null,
 *      runtimeError: null
 *    }
 * 
 * 5. Backend normalizes response into standard format:
 *    {
 *      status: "accepted",
 *      stdout: "Hello",
 *      stderr: "",
 *      time: "0.045",
 *      memory: "12"
 *    }
 * 
 * 6. Backend returns result to frontend
 * 
 * 7. Frontend displays in Output Console
 * 
 * ============================================================
 * EXECUTION RESULT STATUSES
 * ============================================================
 * 
 * accepted              - Code compiled and executed successfully
 * compilation_error     - Syntax/compilation error
 * runtime_error         - Runtime exception (division by zero, etc)
 * time_limit_exceeded   - Execution took too long
 * wrong_answer          - Output doesn't match expected (for tests)
 * error                 - Unexpected error
 * 
 * ============================================================
 * TEST CASE EXECUTION
 * ============================================================
 * 
 * When submitting code:
 * 
 * 1. Backend receives hidden test cases from database
 * 2. For each test case:
 *    a. Execute code with test case input
 *    b. Compare actual output to expected output
 *    c. Record pass/fail, time, memory, errors
 * 3. Calculate score based on passed/total
 * 4. Save submission record
 * 5. Return results (excluding hidden test case details)
 * 
 * ============================================================
 * CONFIGURATION
 * ============================================================
 * 
 * Environment Variables (.env):
 * 
 * # REQUIRED
 * ONECOMPILER_API_KEY=oc_xxxxx_xxxxx_xxxxx
 * 
 * # Database (existing)
 * DB_HOST=127.0.0.1
 * DB_NAME=exposys_securecode
 * DB_USER=root
 * DB_PASSWORD=xxxxx
 * 
 * # Security (existing)
 * JWT_SECRET=xxxxx
 * COOKIE_SECRET=xxxxx
 * 
 * # CORS (existing - frontend can be 5173 or 5174)
 * CLIENT_URL=http://localhost:5174
 * 
 * ============================================================
 * SECURITY FEATURES
 * ============================================================
 * 
 * ✓ API Key stored only in backend .env file
 * ✓ API Key NEVER exposed to frontend
 * ✓ Secure server-to-server HTTPS communication
 * ✓ Request validation on backend
 * ✓ Rate limiting (handled by OneCompiler)
 * ✓ Input size validation (64KB max code)
 * ✓ Timeout handling (30s API timeout, 10s execution)
 * ✓ Error handling (no sensitive info leaked)
 * 
 * ============================================================
 * ERROR HANDLING
 * ============================================================
 * 
 * Authentication Errors (401, 403):
 *   - Check ONECOMPILER_API_KEY in .env
 *   - Verify key is valid and not expired
 * 
 * Rate Limiting (429):
 *   - Wait a few moments before retrying
 *   - Implement exponential backoff
 * 
 * Network Errors (ECONNREFUSED, ENOTFOUND):
 *   - Check internet connection
 *   - Verify OneCompiler API is accessible
 * 
 * Timeout (504):
 *   - Code took too long to execute
 *   - Check for infinite loops or heavy computation
 * 
 * Invalid Language:
 *   - Check supported languages list
 *   - Use correct language name
 * 
 * ============================================================
 * MIGRATION FROM PISTON
 * ============================================================
 * 
 * Previous Setup:
 *   - Piston service running locally or in Docker
 *   - No authentication required
 *   - Self-hosted infrastructure
 * 
 * New Setup:
 *   - Cloud-based OneCompiler API
 *   - Secure API key authentication
 *   - No infrastructure management needed
 *   - Scalable and reliable
 * 
 * What Happened to Piston:
 *   - pistonService.js still exists for reference
 *   - Not used in active code
 *   - Can be removed in cleanup phase
 * 
 * ============================================================
 * TESTING THE INTEGRATION
 * ============================================================
 * 
 * Check Compiler Health:
 *   GET /api/compiler/health
 * 
 * Expected Response:
 *   {
 *     "success": true,
 *     "provider": "onecompiler",
 *     "apiUrl": "https://api.onecompiler.com/api/v1",
 *     "health": "healthy",
 *     "supportedLanguages": ["python", "javascript", "java", "cpp", "c"],
 *     "message": "OneCompiler API is healthy"
 *   }
 * 
 * Run Simple Code:
 *   POST /api/submissions/run
 *   Body: {
 *     "code": "print('Hello, World!')",
 *     "language": "python",
 *     "stdin": ""
 *   }
 * 
 * Expected Response:
 *   {
 *     "success": true,
 *     "status": "accepted",
 *     "stdout": "Hello, World!",
 *     "time": "0.045",
 *     "memory": "12"
 *   }
 * 
 * ============================================================
 * TROUBLESHOOTING
 * ============================================================
 * 
 * Q: Code execution returns "API key not configured"
 * A: Set ONECOMPILER_API_KEY in server/.env and restart backend
 * 
 * Q: Getting authentication errors
 * A: Verify API key is correct in .env, check for typos
 * 
 * Q: Code execution very slow
 * A: First execution may be slower as OneCompiler spins up resources
 * 
 * Q: Some languages not working
 * A: Check SUPPORTED_LANGUAGES in compiler/languages.js
 * 
 * Q: Can I use this offline?
 * A: No, OneCompiler API requires internet connection
 * 
 * ============================================================
 * LOGGING
 * ============================================================
 * 
 * Backend logs code execution with:
 * 
 *   [OneCompiler] Executing python code...
 *   [OneCompiler] Execution completed: accepted (0.045s)
 * 
 * Errors are logged with full context for debugging.
 * 
 * ============================================================
 * PERFORMANCE NOTES
 * ============================================================
 * 
 * - First execution per session may be slightly slower
 * - Subsequent executions are faster due to caching
 * - Large test case suites may take longer (expected)
 * - Monitor rate limiting if many concurrent submissions
 * 
 * ============================================================
 * FUTURE ENHANCEMENTS
 * ============================================================
 * 
 * - Add execution caching for identical code
 * - Implement queue system for large batches
 * - Add detailed metrics collection
 * - Support for more languages
 * - Custom compilation flags per language
 * 
 * ============================================================
 */
