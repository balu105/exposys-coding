console.log('1. Importing dotenv...');
import 'dotenv/config';

console.log('2. Importing patchRedis...');
import '../server/config/patchRedis.js';

console.log('3. Importing logger...');
import logger from '../server/utils/logger.js';

console.log('4. Importing db...');
import { testPool } from '../server/config/db.js';

console.log('5. Importing authRoutes...');
import authRoutes from '../server/api/v1/auth.js';

console.log('6. Importing candidateRoutes...');
import candidateRoutes from '../server/api/v1/candidate.js';

console.log('7. Importing questionRoutes...');
import questionRoutes from '../server/api/v1/questions.js';

console.log('8. Importing testRoutes...');
import testRoutes from '../server/api/v1/tests.js';

console.log('9. Importing submissionRoutes...');
import submissionRoutes from '../server/api/v1/submissions.js';

console.log('10. Importing proctorRoutes...');
import proctorRoutes from '../server/api/v1/proctor.js';

console.log('11. Importing analyticsRoutes...');
import analyticsRoutes from '../server/api/v1/analytics.js';

console.log('12. Importing adminRoutes...');
import adminRoutes from '../server/api/v1/admin.js';

console.log('All imports completed successfully!');
