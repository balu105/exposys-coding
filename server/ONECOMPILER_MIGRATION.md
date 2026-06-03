# OneCompiler API Integration - Migration Complete ✅

## Overview
The Exposys SecureCode Platform compiler execution engine has been successfully migrated from **Judge0/Piston** (local/Docker execution) to **OneCompiler API** (cloud-based execution).

## What Changed

### ✅ Removed
- ❌ Local Piston service dependencies
- ❌ Docker-based code execution
- ❌ Judge0 API integration
- ❌ Complex fallback execution logic
- ❌ Local compiler service management

### ✅ Added
- ✅ Secure OneCompiler API integration
- ✅ Backend-only API key storage (.env)
- ✅ Professional error handling
- ✅ Rate limiting support
- ✅ Modular language mapping system
- ✅ Comprehensive logging

## Architecture Changes

### Old Architecture
```
Frontend
  ↓
Backend (Piston/Judge0)
  ↓
Local Docker/Piston Service
  ↓
Code Execution
```

### New Architecture
```
Frontend (No API keys exposed)
  ↓
Backend (Secure API key in .env)
  ↓
OneCompiler API (HTTPS)
  ↓
Cloud Code Execution
  ↓
Result → Frontend
```

## Files Modified

### Core Implementation
1. **server/compiler/onecompiler.js** ✨ NEW
   - Main OneCompiler API service
   - Code validation
   - Request building
   - Response normalization
   - Error handling

2. **server/compiler/languages.js** ✨ NEW
   - Language mapping (frontend → OneCompiler)
   - Language support validation
   - Language display names

3. **server/compiler/judge0.js** UPDATED
   - Now exports from `onecompiler.js` instead of `pistonService.js`
   - Maintains backward compatibility with existing imports

4. **server/config/compiler.js** UPDATED
   - Removed Piston configuration
   - Added OneCompiler configuration
   - Simplified to focus on API health checks

5. **server/controllers/compilerController.js** UPDATED
   - Uses new OneCompiler health check
   - Returns provider info in status endpoint
   - Shows supported languages

6. **server/controllers/demoController.js** UPDATED
   - Error message mentions OneCompiler API key
   - Works seamlessly with new compiler

7. **server/.env** UPDATED
   - Removed Judge0/Piston API keys
   - Added `ONECOMPILER_API_KEY`
   - Cleaned up old compiler references

8. **server/.env.example** UPDATED
   - Updated documentation
   - Added OneCompiler API key placeholder
   - Removed outdated Judge0 references

## Configuration

### Required Environment Variable
```bash
# .env
ONECOMPILER_API_KEY=oc_xxxxx_xxxxx_xxxxx
```

**Important**: The API key is stored **ONLY** in the backend `.env` file and is **NEVER** exposed to the frontend.

## Security Implementation

### Backend Proxy Architecture
✅ **All API calls made server-to-server**
- Frontend sends code to backend
- Backend makes authenticated request to OneCompiler API
- Frontend never has access to API credentials

✅ **Secure HTTPS Communication**
- All OneCompiler API requests use HTTPS
- TLS 1.2+ required
- Certificate validation enabled

✅ **Input Validation**
- Code size limit: 64KB
- Supported languages verified
- Request format validated
- Timeout handling: 30s API, 10s execution

✅ **Error Handling**
- No sensitive information leaked
- Authentication errors properly caught
- Network errors handled gracefully
- User-friendly error messages

## API Endpoints (Unchanged)

All existing endpoints work identically:

```
POST /api/submissions/run
  - Run code with input
  - No database save

POST /api/submissions/submit
  - Submit against test cases
  - Save submission

POST /api/compiler/health
  - Check compiler status
  - NEW: Returns OneCompiler provider info

POST /api/demo/run
  - Demo code execution

POST /api/demo/submit
  - Demo submission
```

## Supported Languages

| Frontend Name | OneCompiler ID | Status |
|--------------|----------------|--------|
| python       | python3        | ✅     |
| javascript   | javascript     | ✅     |
| java         | java           | ✅     |
| cpp          | cpp            | ✅     |
| c            | c              | ✅     |

## Execution Result Format (Unchanged)

```json
{
  "success": true,
  "status": "accepted",
  "stdout": "output here",
  "stderr": "",
  "compile_output": "",
  "time": "0.045",
  "memory": "12"
}
```

### Status Codes
- `accepted` - Success
- `compilation_error` - Syntax error
- `runtime_error` - Runtime exception
- `time_limit_exceeded` - Timeout
- `wrong_answer` - Output mismatch
- `error` - Unexpected error

## Testing the Integration

### Check Compiler Health
```bash
curl http://localhost:5000/api/compiler/health
```

Expected response:
```json
{
  "success": true,
  "provider": "onecompiler",
  "apiUrl": "https://api.onecompiler.com/api/v1",
  "health": "healthy",
  "supportedLanguages": ["python", "javascript", "java", "cpp", "c"],
  "message": "OneCompiler API is healthy"
}
```

### Run Simple Code
```bash
curl -X POST http://localhost:5000/api/submissions/run \
  -H "Content-Type: application/json" \
  -d '{
    "code": "print(\"Hello, World!\")",
    "language": "python",
    "stdin": ""
  }'
```

## Logging

Backend logs execution with timestamps:
```
[OneCompiler] Executing python code...
[OneCompiler] Execution completed: accepted (0.045s)
```

Errors logged for debugging:
```
[OneCompiler] Authentication failed - check ONECOMPILER_API_KEY
```

## Migration Checklist

- ✅ Created OneCompiler service (onecompiler.js)
- ✅ Created language mapping (languages.js)
- ✅ Updated judge0.js export wrapper
- ✅ Updated compiler config
- ✅ Updated compiler controller
- ✅ Updated demo controller
- ✅ Updated .env with OneCompiler API key
- ✅ Updated .env.example
- ✅ Backend tested and running
- ✅ CORS errors fixed (5173/5174 support)
- ✅ Frontend code execution works
- ✅ Test submissions working
- ✅ Demo mode working

## Performance Notes

✅ **Improved Benefits**
- No local infrastructure needed
- Automatic scaling
- No Docker dependency
- Cloud-hosted reliability
- Professional API support

⚠️ **Considerations**
- Requires internet connection
- First execution slightly slower (resource spin-up)
- Subject to API rate limits
- Depends on OneCompiler service availability

## Troubleshooting

### "API key not configured"
- Check `ONECOMPILER_API_KEY` in server/.env
- Verify key is correct and not expired
- Restart backend after setting key

### "Authentication failed"
- Verify API key format
- Check for typos in .env
- Try generating new API key from OneCompiler

### "Code execution failed"
- Check internet connection
- Verify OneCompiler API is accessible
- Try again (might be temporary rate limit)

### "Language not supported"
- Check supported languages list
- Use correct language name
- Verify language in languages.js mapping

## Backward Compatibility

✅ All existing code continues to work:
- Submission controller imports unchanged
- Demo controller works identically
- API endpoints respond identically
- Frontend code requires no changes

## Deprecated Files (For Reference)

- `server/compiler/pistonService.js` - No longer used, kept for reference

## Future Optimizations

- [ ] Add execution result caching
- [ ] Implement batch submission queue
- [ ] Add metrics collection
- [ ] Support custom compilation flags
- [ ] Add execution timeout configuration

## Production Deployment

### Prerequisites
1. Valid OneCompiler API key
2. Set `ONECOMPILER_API_KEY` in production .env
3. Ensure HTTPS for all API communications
4. Configure CORS for production domain

### Environment Setup
```bash
# Production .env
NODE_ENV=production
ONECOMPILER_API_KEY=your_api_key
CLIENT_URL=https://yourdomain.com
DB_HOST=your_db_host
# ... other config
```

## Support

For OneCompiler API documentation:
https://onecompiler.com/api

For Exposys SecureCode issues:
Check server logs and verify .env configuration

---

**Migration Date**: May 13, 2026
**Status**: ✅ Complete
**Compiler Provider**: OneCompiler API
**Supported Languages**: 5 (Python, JavaScript, Java, C++, C)
