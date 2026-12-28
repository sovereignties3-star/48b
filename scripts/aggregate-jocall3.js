import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const TARGET_BASE = path.join(process.cwd(), 'src', 'packages');
const MANIFEST_PATH = path.join(process.cwd(), 'src', 'modules-manifest.ts');

import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const TARGET_BASE = path.join(process.cwd(), 'src', 'packages');
const MANIFEST_PATH = path.join(process.cwd(), 'src', 'modules-manifest.ts');
const MASTER_PACKAGE_JSON = path.join(process.cwd(), 'package.json');

if (!fs.existsSync(TARGET_BASE)) {
  fs.mkdirSync(TARGET_BASE, { recursive: true });
}

async function getAllRepos() {
  let allRepos = [];
  let page = 1;
  while (true) {
    const response = execSync(`curl -s "https://api.github.com/users/jocall3/repos?per_page=100&page=${page}"`).toString();
    const data = JSON.parse(response);
    if (!data || data.length === 0) break;
    allRepos = allRepos.concat(data.map(repo => repo.name));
    page++;
  }
  return allRepos;
}

async function processRepo(repo) {
  console.log(`Evaluating jocall3/${repo}...`);
  const targetDir = path.join(TARGET_BASE, repo);
  
  if (fs.existsSync(targetDir)) {
    fs.rmSync(targetDir, { recursive: true, force: true });
  }
  
  try {
    execSync(`git clone --depth 1 "https://github.com/jocall3/${repo}" "${targetDir}"`, { stdio: 'ignore' });
    
    // Validate build
    let buildSuccess = false;
    if (fs.existsSync(path.join(targetDir, 'package.json'))) {
      try {
        execSync('npm ci --ignore-scripts || npm install --ignore-scripts', { cwd: targetDir, stdio: 'ignore' });
        execSync('npm run build || npm run compile || npm run prepare', { cwd: targetDir, stdio: 'ignore' });
        buildSuccess = true;
      } catch {
        buildSuccess = false;
      }
    } else {
      buildSuccess = true;
    }

    if (buildSuccess) {
      console.log(`SUCCESS: jocall3/${repo} passed validation.`);
      return repo;
    } else {
      console.log(`FAIL: jocall3/${repo} failed validation.`);
      fs.rmSync(targetDir, { recursive: true, force: true });
      return null;
    }
  } catch (err) {
    console.error(`ERROR: jocall3/${repo} processing failed: ${err.message}`);
    return null;
  }
}

async function run() {
  console.log('Fetching repositories...');
  const repos = await getAllRepos();
  console.log(`Found ${repos.length} repositories.`);

  const validModules = [];
  for (const repo of repos) {
    const module = await processRepo(repo);
    if (module) validModules.push(module);
  }

  // Update manifest
  const manifestContent = `
export const modules = ${JSON.stringify(validModules, null, 2)};
export const moduleCount = ${validModules.length};
`;
  fs.writeFileSync(MANIFEST_PATH, manifestContent);

  // Update workspace package.json
  const pkg = JSON.parse(fs.readFileSync(MASTER_PACKAGE_JSON, 'utf8'));
  pkg.workspaces = validModules.map(m => `src/packages/${m}`);
  fs.writeFileSync(MASTER_PACKAGE_JSON, JSON.stringify(pkg, null, 2));

  console.log(`Aggregated ${validModules.length} modules and updated workspaces.`);
}

run();
