// Backup: node scripts/backup.js  (or npm run backup)
// Needs the MongoDB Database Tools (mongodump) installed. Writes a compressed archive to server/backups/.
require('dotenv').config();
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

if (!process.env.MONGO_URI) {
  console.error('MONGO_URI is missing in .env');
  process.exit(1);
}
const dir = path.join(__dirname, '..', 'backups');
fs.mkdirSync(dir, { recursive: true });
const file = path.join(dir, 'eventsphere-' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.gz');

const r = spawnSync('mongodump', ['--uri=' + process.env.MONGO_URI, '--archive=' + file, '--gzip'], { stdio: 'inherit' });
if (r.error || r.status !== 0) {
  console.error('Backup failed. Is mongodump installed? https://www.mongodb.com/try/download/database-tools');
  process.exit(1);
}
console.log('Backup saved: ' + file);
console.log('Restore with: mongorestore --uri="<MONGO_URI>" --archive=' + file + ' --gzip');
