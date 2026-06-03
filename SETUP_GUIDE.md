# 🚀 Enterprise Coding Platform - Quick Setup Guide

## 📋 Prerequisites

Before you begin, ensure you have:

- **Node.js** 16.x or higher
- **npm** or **yarn**
- **MySQL** 5.7 or higher
- **Redis** 6.0 or higher
- **Docker** 20.10+ (for secure code execution)
- **Git**

## 🔧 Installation Steps

### 1. Clone Repository

```bash
git clone <repository-url>
cd EXPOSYS\ CODING
```

### 2. Backend Setup

#### a) Install Dependencies

```bash
cd server
npm install
```

#### b) Configure Environment

```bash
cp .env.example .env
# Edit .env with your database and Redis credentials
```

#### c) Setup Database

```bash
# Create database
mysql -u root -p < ../database/schema.sql
mysql -u root -p < ../database/enterprise_schema.sql

# Or use MySQL GUI to run the SQL files
```

#### d) Verify Services

```bash
# Test MySQL Connection
mysql -u root -p exposys_securecode -e "SELECT 1"

# Start Redis (in a new terminal)
redis-server

# Verify Redis
redis-cli ping
# Should return: PONG

# Verify Docker
docker ps
```

#### e) Start Backend Server

```bash
npm start
# Should see: "🚀 Exposys SecureCode API running on port 5000"
```

### 3. Frontend Setup

#### a) Install Dependencies

```bash
cd ../client
npm install
```

#### b) Start Development Server

```bash
npm run dev
# Should see: "Local: http://localhost:5174/"
```

### 4. Verify Installation

Open your browser and navigate to:

```
http://localhost:5174
```

Check the following:
- [ ] Frontend loads without errors
- [ ] WebSocket connection established
- [ ] Can see login page
- [ ] Network requests going to http://localhost:5000

### 5. Create Test Data

```bash
# Create sample admin user
cd server
npm run create-test-user

# Or manually via MySQL
# INSERT INTO admins (id, full_name, email, password_hash, role) VALUES (UUID(), 'Admin', 'admin@example.com', '<hash>', 'admin');
```

## 🐳 Docker Code Execution Setup

### Why Docker?

Docker provides:
- ✅ Isolated execution environment
- ✅ Resource limits (CPU, Memory)
- ✅ Security (No network access)
- ✅ Multiple language support
- ✅ Automatic cleanup

### Setup Docker Images

Ensure these images are available:

```bash
# Pull required Docker images
docker pull python:3.11-slim
docker pull node:18-alpine
docker pull openjdk:17-slim
docker pull gcc:11-bullseye
docker pull golang:1.21-alpine
docker pull rust:latest

# Verify
docker images
```

### Test Docker Execution

```bash
# Create test Python script
echo "print('Hello from Docker')" > test.py

# Run in Docker container
docker run --rm -v $(pwd):/app python:3.11-slim python /app/test.py

# Should output: Hello from Docker
```

## 🎯 Key Endpoints

### Authentication
```
POST /api/auth/register          # Create account
POST /api/auth/login             # Login
POST /api/auth/refresh           # Refresh token
POST /api/auth/logout            # Logout
```

### Code Execution
```
POST /api/submissions/run         # Run code (sample test)
POST /api/submissions/submit      # Submit code (hidden tests)
GET  /api/submissions/:id         # Get submission details
```

### Contests
```
POST /api/contests               # Create contest (admin)
GET  /api/contests               # List contests
POST /api/contests/:id/register  # Register for contest
POST /api/contests/:id/submit    # Submit to contest
GET  /api/contests/:id/leaderboard  # Get leaderboard
```

### Admin
```
POST /api/admin/problems         # Create problem
POST /api/admin/problems/:id/testcases  # Upload test cases
GET  /api/admin/submissions      # Get submissions
```

## 🧪 Testing

### Test Code Execution

```bash
# Test Run endpoint
curl -X POST http://localhost:5000/api/submissions/run \
  -H "Content-Type: application/json" \
  -d '{
    "code": "print(2 + 2)",
    "language": "python",
    "stdin": ""
  }'

# Should return output: 4
```

### Test Queue System

```bash
# Check queue status
redis-cli
> LLEN "bull:code-execution:active"
> LLEN "bull:submissions:active"
```

## 🔒 Security Checklist

Before production deployment:

- [ ] Change JWT_SECRET in .env
- [ ] Change COOKIE_SECRET in .env
- [ ] Set NODE_ENV=production
- [ ] Enable HTTPS
- [ ] Configure proper CORS origins
- [ ] Setup rate limiting
- [ ] Enable database backups
- [ ] Setup monitoring & logging
- [ ] Configure firewall
- [ ] Use environment variables for all secrets
- [ ] Implement DDoS protection

## 📊 Monitoring

### View Application Logs

```bash
# Backend logs (already showing in terminal)
tail -f server/logs/error.log

# Redis logs
redis-cli info stats

# Database connections
mysql -u root -p -e "SHOW PROCESSLIST;"
```

### Check Queue Status

```bash
# In Redis CLI
redis-cli
> KEYS "bull:*"
> LRANGE "bull:code-execution:active" 0 10
> HGETALL "bull:code-execution:count"
```

### Monitor Docker

```bash
# List running containers
docker ps

# View container logs
docker logs <container-id>

# Monitor resource usage
docker stats
```

## 🚨 Troubleshooting

### Issue: "Port 5000 is already in use"

```bash
# Find process using port 5000
lsof -i :5000

# Kill the process
kill -9 <PID>

# Or use different port
PORT=5001 npm start
```

### Issue: "Redis connection refused"

```bash
# Check if Redis is running
redis-cli ping

# If not, start Redis
redis-server

# On macOS with Homebrew
brew services start redis
```

### Issue: "Docker daemon is not running"

```bash
# On Linux
sudo systemctl start docker

# On macOS
# Open Docker Desktop application

# Verify
docker ps
```

### Issue: "Cannot connect to database"

```bash
# Check MySQL is running
mysql -u root -p -e "SELECT 1"

# If error, start MySQL
sudo systemctl start mysql

# Check connection in .env file
```

### Issue: "WebSocket connection failed"

```bash
# Check browser console for errors
# Verify backend is running on port 5000
# Check CORS configuration in backend
# Ensure CLIENT_URL in .env is correct
```

## 📈 Performance Tuning

### Database Optimization

```sql
-- Add indexes for common queries
ALTER TABLE submissions ADD INDEX idx_created (created_at DESC);
ALTER TABLE submissions ADD INDEX idx_status (status);
ALTER TABLE leaderboard ADD INDEX idx_score (score DESC);

-- Check query performance
EXPLAIN SELECT * FROM submissions WHERE status = 'accepted';
```

### Redis Configuration

```bash
# Increase max clients
redis-cli CONFIG SET maxclients 10000

# Optimize memory
redis-cli CONFIG SET maxmemory-policy allkeys-lru
```

### Node.js Optimization

```bash
# Increase file descriptors
ulimit -n 65536

# Use clustering (in production)
NODE_ENV=production npm start
```

## 🔄 Updating

### Update Dependencies

```bash
# Backend
cd server
npm update

# Frontend
cd ../client
npm update
```

### Update Database Schema

```bash
# Backup first
mysqldump -u root -p exposys_securecode > backup_$(date +%Y%m%d).sql

# Run migration
mysql -u root -p exposys_securecode < ../database/enterprise_schema.sql
```

## 📚 Learn More

- [Architecture Guide](./ENTERPRISE_PLATFORM_GUIDE.md)
- [API Documentation](./API_DOCS.md)
- [Docker Documentation](https://docs.docker.com/)
- [Redis Documentation](https://redis.io/docs/)
- [MySQL Documentation](https://dev.mysql.com/doc/)

## 💡 Tips for Production

1. **Use Load Balancer:** Distribute traffic across multiple backend instances
2. **Database Replication:** Setup master-slave replication for redundancy
3. **CDN:** Serve static assets from CDN
4. **Caching:** Use Redis more aggressively for caching
5. **Monitoring:** Setup Prometheus + Grafana for metrics
6. **Logging:** Centralize logs with ELK stack
7. **Backup:** Automated daily database backups
8. **SSL/TLS:** Enable HTTPS with valid certificates

## 🆘 Getting Help

- Check logs: `tail -f server.log`
- Check database: `mysql -u root -p exposys_securecode`
- Check Redis: `redis-cli ping`
- Check Docker: `docker ps`
- GitHub Issues: Submit detailed bug reports

---

**Platform Version:** 2.0 (Enterprise)
**Last Updated:** May 2024
**Status:** ✅ Production Ready
