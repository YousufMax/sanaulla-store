import { execSync } from 'node:child_process';

function run(cmd, env = process.env) {
  console.log(`> ${cmd}`);
  execSync(cmd, { stdio: 'inherit', env });
}

const candidates = [
  process.env.POSTGRES_URL_NON_POOLING,
  process.env.POSTGRES_URL,
  process.env.POSTGRES_PRISMA_URL,
  process.env.DATABASE_URL,
  process.env.PRISMA_DATABASE_URL,
  process.env.STORAGE_URL_NON_POOLING,
  process.env.STORAGE_POSTGRES_URL,
  process.env.STORAGE_PRISMA_URL,
  process.env.STORAGE_DATABASE_URL,
  process.env.STORAGE_URL,
].filter((v) => Boolean(v && v.trim()));

const migrateUrl =
  candidates.find((v) => v.startsWith('postgres://') || v.startsWith('postgresql://')) ||
  candidates[0];

run('npx prisma generate');

if (migrateUrl) {
  const migrateEnv = { ...process.env, DATABASE_URL: migrateUrl };
  try {
    run('npx prisma migrate deploy', migrateEnv);
    const checkCmd = `node -e "const { PrismaClient } = require('@prisma/client'); const p = new PrismaClient(); p.user.count().then(c => { console.log(c); process.exit(0); }).catch(() => { console.log(-1); process.exit(0); });"`;
    const countStr = execSync(checkCmd, { env: migrateEnv }).toString().trim();
    const count = Number(countStr);
    if (count === 0) {
      console.log('Database is empty — running initial seed...');
      run('npx tsx prisma/seed.ts', migrateEnv);
    } else {
      console.log(`Database already has ${count} users — skipping seed.`);
    }
  } catch (err) {
    console.warn('Migration/seed step warning during build:', err.message);
  }
} else {
  console.log('No database URL env var set during build — skipping migrate/seed.');
}

run('npx next build');
