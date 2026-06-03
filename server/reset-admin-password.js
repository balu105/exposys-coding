import 'dotenv/config';
import { query } from './config/db.js';
const hash = '$2b$12$nd1Jm3hTMv9gv./46atOmuDRdO1zjVcIExCBeveSp4IkGlV1d1.de';
await query('UPDATE admins SET password_hash = ? WHERE email = ?', [hash, 'admin@exposysdatalabs.com']);
console.log('updated');
