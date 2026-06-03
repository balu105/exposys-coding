# Enterprise-Grade Coding Assessment Platform

## Overview

This is a production-ready online coding assessment platform designed to compete with HackerRank, LeetCode, and Codeforces. It provides real-time code execution, secure sandboxing, scalable architecture, AI proctoring, and comprehensive contest management.

## 🏗️ Architecture

### Technology Stack

**Frontend:**
- React 19.2.5 with Vite 8.0.11
- Monaco Editor for code editing
- Tailwind CSS for styling
- Redux Toolkit for state management
- Socket.IO for real-time updates
- Framer Motion for animations

**Backend:**
- Node.js with Express 5.2.1
- MySQL 3.22.3 for data storage
- Redis 6+ for caching and queues
- Socket.IO 4.8.3 for WebSocket communication
- Docker for secure code sandboxing

**Infrastructure:**
- Docker containers for isolated code execution
- BullMQ for distributed job queue
- Redis for real-time data and queue management

### Execution Flow

```
User submits code
     ↓
API validates request
     ↓
Job enqueued in BullMQ
     ↓
Worker picks job from queue
     ↓
Docker container created with resource limits
     ↓
Code compiled & executed
     ↓
Output captured and stored
     ↓
Results sent via WebSocket
     ↓
Judge engine compares output
     ↓
Final verdict determined
```

## 🚀 Key Features

### 1. Secure Code Execution (Docker Sandbox)

**File:** `server/compiler/dockerService.js`

Features:
- Isolated Docker containers for each code execution
- Resource limits: CPU (50%), Memory (256MB default), Processes (max 10)
- Network disabled for security
- Automatic container cleanup after execution
- Timeout handling (customizable per language)

```javascript
// Usage
import { executeCodeInDocker } from './compiler/dockerService.js';

const result = await executeCodeInDocker({
  code: sourceCode,
  language: 'python',
  stdin: userInput,
  timeLimit: 5,        // seconds
  memoryLimit: 256,    // MB
});
```

### 2. Scalable Job Queue System (BullMQ)

**File:** `server/services/executionQueueService.js`

Features:
- Parallel code execution with worker processes
- Job prioritization
- Retry logic with exponential backoff
- Real-time progress updates via WebSocket
- Queue monitoring and statistics

Queues:
- `code-execution`: For run button (test execution)
- `submissions`: For submit button (final grading)

```javascript
// Usage
import { enqueueCodeExecution, enqueueSubmission } from './services/executionQueueService.js';

// Queue a code execution job
const result = await enqueueCodeExecution({
  userId: '...',
  testId: '...',
  code: sourceCode,
  language: 'python',
});

// Queue a submission job
const result = await enqueueSubmission({
  userId: '...',
  testId: '...',
  questionId: '...',
  code: sourceCode,
  language: 'python',
  isFinal: false,
});
```

### 3. Advanced Judge Engine

**File:** `server/compiler/judgeEngine.js`

Features:
- Token-based comparison (ignores whitespace)
- Line-based comparison (exact match)
- Floating-point comparison with tolerance
- Case-insensitive comparison
- Partial credit scoring
- Multiple comparison strategies

```javascript
// Usage
import { compareOutputs } from './compiler/judgeEngine.js';

const result = compareOutputs(actualOutput, expectedOutput, {
  strategy: 'tokens',      // or 'lines', 'float', 'float-lines', 'case-insensitive'
  tolerance: 1e-9,
  partialCredit: true,
});
```

### 4. Real-time Leaderboard System

**File:** `server/services/leaderboardService.js`

Features:
- ICPC-style scoring (penalty-based)
- Codeforces-style scoring (diminishing points)
- Standard contest scoring
- Global rating calculation
- Real-time leaderboard updates via WebSocket
- Problem-wise standings

```javascript
// Usage
import { getLeaderboard, refreshContestLeaderboard } from './services/leaderboardService.js';

// Get current standings
const leaderboard = await getLeaderboard(contestId, limit, offset);

// Refresh after submission
await refreshContestLeaderboard(contestId, 'standard');
```

### 5. Contest Management System

**File:** `server/routes/contests.js`

Features:
- Create and manage contests
- Problem assignment to contests
- Participant registration
- Real-time leaderboard updates
- Contest lifecycle management (scheduled → ongoing → completed)

REST Endpoints:
```
POST   /api/contests                      # Create contest
POST   /api/contests/:id/problems         # Add problem to contest
POST   /api/contests/:id/register         # Register for contest
POST   /api/contests/:id/submit           # Submit solution
GET    /api/contests/:id/leaderboard      # Get leaderboard
GET    /api/contests                      # List all contests
```

### 6. Plagiarism Detection Engine

**File:** `server/services/plagiarismDetectionService.js`

Features:
- Token-based similarity
- N-gram analysis (Jaccard similarity)
- Cosine similarity
- Structural pattern matching
- Comprehensive plagiarism reports
- Configurable severity levels

```javascript
// Usage
import { detectPlagiarism, detectPlagiarismBatch } from './services/plagiarismDetectionService.js';

// Compare two submissions
const report = detectPlagiarism(code1, code2, 'python');

// Batch detection for contest
const reports = detectPlagiarismBatch(submissions);
```

Output includes:
- `overallSimilarity` (0-100%)
- `tokenSimilarity`
- `structuralSimilarity`
- `jaccardSimilarity`
- `cosineSimilarity`
- `flagged` (true if > 70% similar)
- `risk` (low/medium/high)

### 7. Admin Panel APIs

**File:** `server/routes/admin.js`

Features:
- Problem creation and management
- Test case upload and management
- Submission analytics
- Plagiarism reporting
- Difficulty rating

REST Endpoints:
```
POST   /api/admin/problems                           # Create problem
PATCH  /api/admin/problems/:id                       # Update problem
POST   /api/admin/problems/:id/testcases             # Upload test cases
GET    /api/admin/problems/:id/testcases             # Get test cases
DELETE /api/admin/problems/:id/testcases/:index      # Delete test case
GET    /api/admin/problems/:id/stats                 # Problem statistics
GET    /api/admin/problems                           # List problems
GET    /api/admin/submissions                        # Get submissions
GET    /api/admin/submissions/:id                    # Submission details
```

## 📊 Database Schema

**Core Tables:**
- `users` - Candidate accounts
- `admins` - Admin accounts
- `questions` - Problem definitions
- `tests` - Assessment collections
- `test_questions` - Problem assignment to tests
- `submissions` - Code submissions
- `execution_results` - Test case results

**Enterprise Tables:**
- `contests` - Contest definitions
- `contest_problems` - Problem assignment to contests
- `contest_registrations` - Participant registration
- `contest_submissions` - Contest code submissions
- `leaderboard` - Real-time contest standings
- `code_similarity_reports` - Plagiarism detection results
- `user_statistics` - User performance metrics
- `discussion_topics` - Community discussions
- `problem_editorials` - Solutions and tutorials

## 🔐 Security

### Docker Sandboxing

Each code execution:
1. **Resource Limits:**
   - Memory: 256MB (configurable)
   - CPU: 50% (1 core limit)
   - Processes: 10 max
   - Timeout: 5 seconds (configurable)

2. **Security Restrictions:**
   - No network access
   - No root privileges
   - Read-only root filesystem
   - All capabilities dropped
   - Process limit enforced

3. **Container Management:**
   - Automatic cleanup after execution
   - Forced termination if timeout
   - Resource monitoring
   - Error handling

### Hidden Test Cases

- Never sent to frontend
- Stored encrypted in database
- Executed only in backend workers
- Results not exposed to other users

## 🔄 Real-time Communication

### WebSocket Events

**Execution Events:**
```javascript
// Emitted during code execution
socket.emit('execution-progress', { jobId, progress });
socket.emit('execution-complete', { jobId, result });
socket.emit('execution-error', { jobId, error });

// Leaderboard updates
socket.emit('leaderboard-update', { contestId, updatedUsers });
socket.emit('submission-result', { submissionId, verdict });
```

## 📈 Scalability

### Horizontal Scaling

1. **Multiple Workers:**
   - Run multiple worker processes
   - Each handles independent jobs
   - Load balanced via Redis

2. **Queue Distribution:**
   - BullMQ handles job distribution
   - Automatic worker scaling
   - Priority queues for submissions

3. **Database:**
   - Connection pooling
   - Query optimization
   - Indexing strategy

### Performance Optimizations

1. **Caching:**
   - Redis caching for leaderboard
   - Problem metadata caching
   - User statistics caching

2. **Database Queries:**
   - Indexed search fields
   - Full-text search on problem titles
   - Aggregation queries optimized

## 🚢 Deployment

### Docker Compose (Development)

```bash
docker-compose up
```

### Production Setup

1. **Frontend:**
   ```bash
   cd client
   npm install
   npm run build
   # Deploy dist/ folder to CDN or web server
   ```

2. **Backend:**
   ```bash
   cd server
   npm install
   # Set environment variables
   npm start
   ```

3. **Database:**
   ```sql
   # Run migration scripts
   mysql < database/schema.sql
   mysql < database/enterprise_schema.sql
   ```

4. **Redis:**
   ```bash
   # Start Redis server (required for queues)
   redis-server
   ```

5. **Docker:**
   ```bash
   # Ensure Docker daemon is running
   docker --version
   ```

## 🔧 Environment Variables

```bash
# Database
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=password
DB_NAME=exposys_securecode

# Redis
REDIS_HOST=127.0.0.1
REDIS_PORT=6379

# Server
PORT=5000
NODE_ENV=production
JWT_SECRET=your-secret-key
CLIENT_URL=http://localhost:5174

# Features
ENABLE_DOCKER_EXECUTION=true
ENABLE_PLAGIARISM_DETECTION=true
ENABLE_PROCTORING=true
```

## 📚 API Documentation

### Contests API

```javascript
// Create contest
POST /api/contests
{
  title: "Weekly Contest 1",
  description: "...",
  format: "icpc",
  startTime: "2024-05-20T10:00:00Z",
  endTime: "2024-05-20T12:00:00Z",
  scoringType: "standard"
}

// Register for contest
POST /api/contests/:contestId/register
// No body required, user ID from JWT

// Submit solution
POST /api/contests/:contestId/submit
{
  problemId: "...",
  language: "python",
  code: "print('Hello')"
}

// Get leaderboard
GET /api/contests/:contestId/leaderboard?limit=100&offset=0
```

### Admin API

```javascript
// Create problem
POST /api/admin/problems
{
  title: "Two Sum",
  slug: "two-sum",
  description: "...",
  difficulty: "easy",
  timeLimitMs: 2000,
  memoryLimitMb: 256,
  sampleInput: "1 2 3",
  sampleOutput: "3"
}

// Upload test cases
POST /api/admin/problems/:id/testcases
{
  testCases: [
    {
      input: "...",
      expected_output: "...",
      visible: true
    }
  ]
}

// Get problem stats
GET /api/admin/problems/:id/stats
```

## 🎯 Key Metrics

The platform tracks:
- **Submission Statistics:** Total, accepted, rejected, error rates
- **Performance:** Execution time, memory usage, CPU utilization
- **User Progress:** Problems solved, rating changes, contest participation
- **Platform Health:** Queue depth, worker availability, error rates

## 🚀 Getting Started

### Setup

1. **Install Dependencies:**
   ```bash
   # Backend
   cd server
   npm install

   # Frontend
   cd client
   npm install
   ```

2. **Configure Database:**
   ```bash
   mysql -u root -p < database/schema.sql
   mysql -u root -p < database/enterprise_schema.sql
   ```

3. **Start Redis:**
   ```bash
   redis-server
   ```

4. **Start Services:**
   ```bash
   # Terminal 1: Backend
   cd server
   npm start

   # Terminal 2: Frontend
   cd client
   npm run dev
   ```

### First Run Checklist

- [ ] Database initialized
- [ ] Redis running
- [ ] Docker daemon running (for code execution)
- [ ] Backend server listening on port 5000
- [ ] Frontend server running on port 5174
- [ ] WebSocket connection working
- [ ] File uploads working
- [ ] Code execution working

## 📞 Troubleshooting

### Docker Issues

```bash
# Check Docker daemon
docker ps

# Run test container
docker run --rm hello-world
```

### Redis Issues

```bash
# Test Redis connection
redis-cli ping
# Should return: PONG

# Check Redis queue
redis-cli
> LLEN "bull:code-execution:active"
```

### Queue Issues

```bash
# Check pending jobs
GET /api/queue/stats
# Returns queue statistics
```

## 📄 License

ISC

---

**Created:** 2024
**Last Updated:** May 2024
**Version:** 2.0 (Enterprise)
