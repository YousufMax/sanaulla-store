import { execSync } from 'node:child_process';

function run(cmd, env = process.env) {
  console.log(`> ${cmd}`);
  execSync(cmd, { stdio: 'inherit', env });
}

// Prefer direct POSTGRES_URL for prisma migrate deploy if DATABASE_URL is prisma+postgres://
const migrateUrl =
  process.env.DATABASE_URL?.startsWith('prisma+')
    ? process.env.POSTGRES_URL || process.env.DATABASE_URL
    : process.env.DATABASE_URL || process.env.POSTGRES_URL;

run('npx prisma generate');

if (migrateUrl) {
  const migrateEnv = { ...process.env, DATABASE_URL: migrateUrl };
  try {
    run('npx prisma migrate deploy', migrateEnv);
    // Seed only if Product table is empty
    const checkCmd = `node -e "const { PrismaClient } = require('@prisma/client'); const p = new PrismaClient(); p.product.count().then(c => { console.log(c); process.exit(0); }).catch(() => { console.log(-1); process.exit(0); });"`;
    const countStr = execSync(checkCmd, { env: migrateEnv }).toString().trim();
    const count = Number(countStr);
    if (count === 0) {
      console.log('Database is empty — running initial seed...');
      run('npx tsx prisma/seed.ts', migrateEnv);
    } else {
      console.log(`Database already has ${count} products — skipping seed.`);
    }
  } catch (err) {
    console.warn('Migration/seed step warning during build:', err.message);
  }
} else {
  console.log('No DATABASE_URL set during build — skipping migrate/seed.');
}

run('npx next build');
