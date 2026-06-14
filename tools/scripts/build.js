const { execSync } = require('child_process');
const path = require('path');

const root = path.resolve(__dirname, '../..');

function run(command, cwd) {
  console.log(`Running: ${command} in ${cwd}`);
  execSync(command, { cwd, stdio: 'inherit' });
}

console.log('--- Building Luma Monorepo ---');

// 1. Build Backend
run('./gradlew :services:core-api:bootJar', root);

// 2. Build Frontend/Desktop
run('npm install', root);
run('npm run build --workspace=apps/desktop', root);

console.log('--- Build Complete ---');
