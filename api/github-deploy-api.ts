import express from 'express';
import { execFile } from 'child_process';
import util from 'util';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';

const execFilePromise = util.promisify(execFile);
export const githubDeployRouter = express.Router();

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
}

interface ParsedGitHubRepo {
  cleanRepoUrl: string;
  owner: string;
  repo: string;
}

// Strict GitHub HTTPS URL parser & SSRF guard
function parseGitHubRepoUrl(rawUrl: string): ParsedGitHubRepo | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  let cleaned = rawUrl.trim();
  cleaned = cleaned.replace(/^https?:\/\/[^@\s]+@github\.com\//i, 'https://github.com/');
  cleaned = cleaned.replace(/\/+$/, '');
  cleaned = cleaned.replace(/\/(settings|issues|pulls|actions|security|pulse|wiki|releases)(\/.*)?$/i, '');

  let parsed: URL;
  try {
    parsed = new URL(cleaned);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' || parsed.hostname.toLowerCase() !== 'github.com') {
    return null;
  }

  const segments = parsed.pathname.replace(/^\/+|\/+$/g, '').split('/');
  if (segments.length !== 2) return null;

  const owner = segments[0];
  const repo = segments[1].replace(/\.git$/i, '');
  const validName = /^[A-Za-z0-9._-]+$/;
  if (!validName.test(owner) || !validName.test(repo) || owner === '.' || owner === '..' || repo === '.' || repo === '..') {
    return null;
  }

  return {
    cleanRepoUrl: `https://github.com/${owner}/${repo}.git`,
    owner,
    repo,
  };
}

// Validate git branch name safely without shell metacharacters
function sanitizeBranchName(branch: string): string | null {
  const trimmed = (branch || '').trim();
  if (!trimmed || trimmed.length > 128) return null;
  if (trimmed.startsWith('-') || trimmed.startsWith('/') || trimmed.endsWith('/') || trimmed.endsWith('.lock')) return null;
  if (trimmed.includes('..') || trimmed.includes('@{') || trimmed.includes('\\')) return null;
  if (!/^[A-Za-z0-9._/-]+$/.test(trimmed)) return null;
  return trimmed;
}

// Sanitizer to guarantee PAT and auth headers are never logged or exposed in responses
function sanitizeLogs(text: string, pat?: string): string {
  if (!text) return '';
  let sanitized = text;
  if (pat && pat.trim().length > 0) {
    const rawPat = pat.trim();
    const encodedPat = encodeURIComponent(rawPat);
    const basicToken = Buffer.from(`x-access-token:${rawPat}`, 'utf8').toString('base64');
    for (const secret of [rawPat, encodedPat, basicToken]) {
      if (!secret) continue;
      const escaped = secret.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      sanitized = sanitized.replace(new RegExp(escaped, 'g'), '***REDACTED***');
    }
  }
  sanitized = sanitized.replace(/https:\/\/[^@\s]+@github\.com/gi, 'https://***@github.com');
  sanitized = sanitized.replace(/AUTHORIZATION:\s*basic\s+[A-Za-z0-9+/=]+/gi, 'AUTHORIZATION: basic ***REDACTED***');
  return sanitized;
}

// Ensure git trusts the current workspace directory even when .git UID differs from server UID
async function ensureSafeDirectory(cwd: string): Promise<void> {
  try {
    const { stdout } = await execFilePromise('git', ['config', '--global', '--get-all', 'safe.directory'], {
      cwd,
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
    });
    const existing = stdout.split(/\r?\n/).map((line) => line.trim());
    if (!existing.includes(cwd) && !existing.includes('*')) {
      await execFilePromise('git', ['config', '--global', '--add', 'safe.directory', cwd], {
        cwd,
        env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
      });
    }
  } catch {
    try {
      await execFilePromise('git', ['config', '--global', '--add', 'safe.directory', cwd], {
        cwd,
        env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
      });
    } catch {
      // Non-fatal: every runGit invocation also passes `-c safe.directory=<cwd>` directly
    }
  }
}

// Parameterized git runner using execFile (no shell interpolation, immune to dubious ownership)
async function runGit(
  args: string[],
  pat?: string,
  cwd: string = process.cwd()
): Promise<{ stdout: string; stderr: string; success: boolean }> {
  try {
    const gitArgs = ['-c', `safe.directory=${cwd}`, ...args];
    const { stdout, stderr } = await execFilePromise('git', gitArgs, {
      cwd,
      maxBuffer: 25 * 1024 * 1024,
      env: {
        ...process.env,
        GIT_TERMINAL_PROMPT: '0',
      },
    });
    return {
      stdout: sanitizeLogs(stdout, pat),
      stderr: sanitizeLogs(stderr, pat),
      success: true,
    };
  } catch (err: any) {
    return {
      stdout: sanitizeLogs(err.stdout || '', pat),
      stderr: sanitizeLogs(err.stderr || err.message || 'Git execution error', pat),
      success: false,
    };
  }
}

// GET /api/github/config - non-sensitive config & environment status
githubDeployRouter.get('/config', async (req, res) => {
  const cwd = process.cwd();
  try {
    await ensureSafeDirectory(cwd);
    const envPat = process.env.GITHUB_PAT || process.env.GITHUB_TOKEN || '';
    const hasEnvPat = envPat.trim().length > 0;
    const defaultRepo = process.env.GITHUB_REPO_URL || 'https://github.com/sovereignties3-star/48b.git';
    const defaultBranch = process.env.GITHUB_DEFAULT_BRANCH || 'main';

    const gitVer = await runGit(['--version'], undefined, cwd);
    const isGitRepo = fs.existsSync(path.join(cwd, '.git'));

    let currentBranch = '';
    let statusSummary = '';
    let remoteOrigin = '';
    let recentCommits: string[] = [];

    if (isGitRepo) {
      const branchRes = await runGit(['branch', '--show-current'], undefined, cwd);
      currentBranch = branchRes.stdout.trim() || 'HEAD (unborn)';

      const statusRes = await runGit(['status', '--short'], undefined, cwd);
      statusSummary = statusRes.stdout.trim();

      const remoteRes = await runGit(['remote', 'get-url', 'origin'], undefined, cwd);
      if (remoteRes.success) {
        remoteOrigin = sanitizeLogs(remoteRes.stdout.trim());
      }

      const logRes = await runGit(['log', '-n', '5', '--oneline'], undefined, cwd);
      if (logRes.success && logRes.stdout.trim()) {
        recentCommits = logRes.stdout.trim().split('\n');
      }
    }

    res.json({
      hasEnvPat,
      defaultRepo,
      defaultBranch,
      isGitRepo,
      gitVersion: gitVer.stdout.trim(),
      currentBranch,
      statusSummary,
      remoteOrigin,
      recentCommits,
      workspaceRoot: cwd,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/github/verify-pat - verify token with GitHub REST API
githubDeployRouter.post('/verify-pat', async (req, res) => {
  try {
    const pat = (req.body.pat || process.env.GITHUB_PAT || process.env.GITHUB_TOKEN || '').trim();
    const rawRepoUrl = (req.body.repoUrl || 'https://github.com/sovereignties3-star/48b.git').trim();

    if (!pat) {
      return res.status(400).json({ valid: false, error: 'No Personal Access Token provided.' });
    }

    const parsedRepo = parseGitHubRepoUrl(rawRepoUrl);
    if (!parsedRepo) {
      return res.status(400).json({ valid: false, error: 'Repository URL must be a valid https://github.com/<owner>/<repo> URL.' });
    }

    const userResp = await fetch('https://api.github.com/user', {
      headers: {
        Authorization: `Bearer ${pat}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'Rexmundi-Sovereign-Deployer/1.0',
      },
    });

    if (!userResp.ok) {
      const errText = await userResp.text();
      return res.status(userResp.status).json({
        valid: false,
        status: userResp.status,
        error: `GitHub Authentication Failed (${userResp.status}): ${errText}`,
      });
    }

    const userData = await userResp.json();
    const scopes = userResp.headers.get('x-oauth-scopes') || 'fine-grained-or-none';

    let repoCheck = { accessible: false, exists: false, details: null as any };
    try {
      const repoResp = await fetch(
        `https://api.github.com/repos/${encodeURIComponent(parsedRepo.owner)}/${encodeURIComponent(parsedRepo.repo)}`,
        {
          headers: {
            Authorization: `Bearer ${pat}`,
            Accept: 'application/vnd.github+json',
            'User-Agent': 'Rexmundi-Sovereign-Deployer/1.0',
          },
        }
      );
      if (repoResp.ok) {
        const repoData = await repoResp.json();
        repoCheck = {
          accessible: true,
          exists: true,
          details: {
            name: repoData.full_name,
            private: repoData.private,
            default_branch: repoData.default_branch,
            permissions: repoData.permissions,
          },
        };
      } else if (repoResp.status === 404) {
        repoCheck = { accessible: true, exists: false, details: 'Repository does not exist yet or token lacks access' };
      }
    } catch {
      // network issue, non-blocking
    }

    res.json({
      valid: true,
      user: {
        login: userData.login,
        name: userData.name,
        avatar_url: userData.avatar_url,
        scopes,
      },
      repoCheck,
    });
  } catch (error: any) {
    res.status(500).json({ valid: false, error: error.message });
  }
});

// POST /api/github/push - Executes the full commit & push workflow
githubDeployRouter.post('/push', async (req, res) => {
  const cwd = process.cwd();
  const steps: Array<{ step: string; command: string; output: string; success: boolean }> = [];
  const pat = (req.body.pat || process.env.GITHUB_PAT || process.env.GITHUB_TOKEN || '').trim();
  const rawRepoUrl = (req.body.repoUrl || 'https://github.com/sovereignties3-star/48b.git').trim();
  const safeBranch = sanitizeBranchName(req.body.branch || 'main');
  const commitMessage = String(req.body.commitMessage || 'first commit').replace(/[\r\n]+/g, ' ').trim().slice(0, 500) || 'first commit';
  const pushEntireRepo = req.body.pushEntireRepo !== false;
  const appendReadme = req.body.appendReadme === true;
  const forcePush = req.body.forcePush === true;
  const authorName = String(req.body.authorName || 'jocall3').replace(/[\r\n]+/g, ' ').trim().slice(0, 100) || 'jocall3';
  const authorEmail = String(req.body.authorEmail || 'sovereignties3@gmail.com').replace(/[\r\n]+/g, ' ').trim().slice(0, 150) || 'sovereignties3@gmail.com';

  if (!pat) {
    return res.status(400).json({
      success: false,
      error: 'GitHub Personal Access Token (PAT) is required to push to GitHub.',
      steps,
    });
  }

  const parsedRepo = parseGitHubRepoUrl(rawRepoUrl);
  if (!parsedRepo) {
    return res.status(400).json({
      success: false,
      error: 'Invalid GitHub repository URL. Must match https://github.com/<owner>/<repo>.git',
      steps,
    });
  }

  if (!safeBranch) {
    return res.status(400).json({
      success: false,
      error: 'Invalid target branch name.',
      steps,
    });
  }

  const { cleanRepoUrl } = parsedRepo;

  try {
    await ensureSafeDirectory(cwd);

    // Step 1: Append to README.md if requested
    if (appendReadme) {
      const readmePath = path.join(cwd, 'README.md');
      const headerToAdd = '\n# Rexmundi\n';
      try {
        if (!fs.existsSync(readmePath)) {
          fs.writeFileSync(readmePath, '# Rexmundi\n', 'utf8');
        } else {
          const currentContent = fs.readFileSync(readmePath, 'utf8');
          if (!currentContent.includes('# Rexmundi')) {
            fs.appendFileSync(readmePath, headerToAdd, 'utf8');
          }
        }
        steps.push({
          step: '1. Update README.md',
          command: 'ensure # Rexmundi in README.md',
          output: 'Verified # Rexmundi signature in README.md',
          success: true,
        });
      } catch (e: any) {
        steps.push({
          step: '1. Update README.md',
          command: 'ensure # Rexmundi in README.md',
          output: `Warning: Failed to update README.md: ${e.message}`,
          success: false,
        });
      }
    }

    // Step 2: Initialize Git if not initialized & trust directory
    const isGit = fs.existsSync(path.join(cwd, '.git'));
    if (!isGit) {
      const initRes = await runGit(['init'], pat, cwd);
      steps.push({
        step: '2. Git Init & Trust Directory',
        command: `git config --global --add safe.directory ${cwd} && git init`,
        output: initRes.stdout || initRes.stderr,
        success: initRes.success,
      });
      if (!initRes.success) {
        return res.status(400).json({
          success: false,
          error: `Git initialization failed: ${initRes.stderr}`,
          steps,
        });
      }
    } else {
      steps.push({
        step: '2. Git Init & Trust Directory',
        command: `git -c safe.directory=${cwd} status`,
        output: `Repository initialized and safe.directory exception active for ${cwd}`,
        success: true,
      });
    }

    // Step 3: Configure Git User & Email for commit
    const nameCfg = await runGit(['config', 'user.name', authorName], pat, cwd);
    const emailCfg = await runGit(['config', 'user.email', authorEmail], pat, cwd);
    steps.push({
      step: '3. Configure Author Identity',
      command: `git config user.name "${authorName}" && git config user.email "${authorEmail}"`,
      output: nameCfg.success && emailCfg.success
        ? `Configured commit author as ${authorName} <${authorEmail}>`
        : `${nameCfg.stderr} ${emailCfg.stderr}`.trim(),
      success: nameCfg.success && emailCfg.success,
    });
    if (!nameCfg.success || !emailCfg.success) {
      return res.status(400).json({
        success: false,
        error: `Failed to configure git author: ${nameCfg.stderr || emailCfg.stderr}`,
        steps,
      });
    }

    // Step 4: Ensure .gitignore protects node_modules, caches, and .env
    const gitignorePath = path.join(cwd, '.gitignore');
    if (!fs.existsSync(gitignorePath)) {
      fs.writeFileSync(
        gitignorePath,
        'node_modules/\ndist/\nbuild/\n.cache/\n.aistudio/\n.gmp_cache/\n.ai_data_platform_storage/\n*.hm\n.env*\n!.env.example\n',
        'utf8'
      );
    }

    // Step 5: Git Add
    const addArgs = pushEntireRepo ? ['add', '-A'] : ['add', 'README.md'];
    const addRes = await runGit(addArgs, pat, cwd);
    steps.push({
      step: '4. Stage Files',
      command: `git ${addArgs.join(' ')}`,
      output: addRes.stdout || addRes.stderr || (pushEntireRepo ? 'Staged entire repository' : 'Staged README.md'),
      success: addRes.success,
    });
    if (!addRes.success) {
      return res.status(400).json({
        success: false,
        error: `Failed to stage files: ${addRes.stderr}`,
        steps,
      });
    }

    // Step 6: Git Commit
    const statusBeforeCommit = await runGit(['status', '--porcelain'], pat, cwd);
    const headCheck = await runGit(['rev-parse', '--verify', 'HEAD'], pat, cwd);
    let commitSha = '';

    if (statusBeforeCommit.stdout.trim().length > 0 || !headCheck.success) {
      const commitArgs = statusBeforeCommit.stdout.trim().length > 0
        ? ['commit', '-m', commitMessage]
        : ['commit', '--allow-empty', '-m', commitMessage];
      const commitRes = await runGit(commitArgs, pat, cwd);
      steps.push({
        step: '5. Git Commit',
        command: `git commit -m "${commitMessage}"`,
        output: commitRes.stdout || commitRes.stderr,
        success: commitRes.success,
      });
      if (!commitRes.success) {
        return res.status(400).json({
          success: false,
          error: `Git commit failed: ${commitRes.stderr}`,
          steps,
        });
      }
      const shaRes = await runGit(['rev-parse', 'HEAD'], pat, cwd);
      commitSha = shaRes.stdout.trim();
    } else {
      steps.push({
        step: '5. Git Commit',
        command: `git commit -m "${commitMessage}"`,
        output: 'Working tree clean, no new uncommitted changes staged.',
        success: true,
      });
      commitSha = headCheck.stdout.trim();
    }

    // Step 7: Git Branch -M <branch>
    const branchRes = await runGit(['branch', '-M', safeBranch], pat, cwd);
    steps.push({
      step: `6. Set Branch ${safeBranch}`,
      command: `git branch -M ${safeBranch}`,
      output: branchRes.stdout || branchRes.stderr || `Branch set to ${safeBranch}`,
      success: branchRes.success,
    });
    if (!branchRes.success) {
      return res.status(400).json({
        success: false,
        error: `Failed to set branch ${safeBranch}: ${branchRes.stderr}`,
        steps,
      });
    }

    // Step 8: Git Remote Configuration (clean URL only — never store PAT on disk)
    const checkRemote = await runGit(['remote'], pat, cwd);
    const hasOrigin = checkRemote.stdout.split(/\r?\n/).map((r) => r.trim()).includes('origin');
    const remoteRes = hasOrigin
      ? await runGit(['remote', 'set-url', 'origin', cleanRepoUrl], pat, cwd)
      : await runGit(['remote', 'add', 'origin', cleanRepoUrl], pat, cwd);

    steps.push({
      step: '7. Configure Remote Origin',
      command: `git remote ${hasOrigin ? 'set-url' : 'add'} origin ${cleanRepoUrl}`,
      output: remoteRes.success
        ? `Origin configured cleanly for ${cleanRepoUrl} (using ephemeral header auth)`
        : remoteRes.stderr,
      success: remoteRes.success,
    });
    if (!remoteRes.success) {
      return res.status(400).json({
        success: false,
        error: `Failed to configure remote origin: ${remoteRes.stderr}`,
        steps,
      });
    }

    // Step 9: Git Push via ephemeral Authorization header
    const basicAuth = Buffer.from(`x-access-token:${pat}`, 'utf8').toString('base64');
    const pushArgs = [
      '-c',
      `http.https://github.com/.extraheader=AUTHORIZATION: basic ${basicAuth}`,
      'push',
      '-u',
      'origin',
      safeBranch,
    ];
    if (forcePush) {
      pushArgs.push('--force');
    }
    const pushRes = await runGit(pushArgs, pat, cwd);

    steps.push({
      step: `8. Git Push to ${safeBranch}`,
      command: `git push -u origin ${safeBranch}${forcePush ? ' --force' : ''}`,
      output: [pushRes.stdout, pushRes.stderr].filter(Boolean).join('\n') || `Pushed to ${cleanRepoUrl} (${safeBranch})`,
      success: pushRes.success,
    });

    if (!pushRes.success) {
      const isRejected = pushRes.stderr.includes('rejected') || pushRes.stderr.includes('fetch first') || pushRes.stderr.includes('non-fast-forward');
      return res.status(400).json({
        success: false,
        isRejected,
        error: `Push to GitHub failed: ${pushRes.stderr}`,
        steps,
        advice: isRejected
          ? 'The remote repository already contains commits. You can toggle "Force Push (--force)" to overwrite or rebase.'
          : 'Check token permissions (must have "repo" or "Contents: read/write" scope) and verify the repository exists on GitHub.',
      });
    }

    res.json({
      success: true,
      commitSha,
      branch: safeBranch,
      repoUrl: cleanRepoUrl,
      steps,
      summary: `Successfully committed and pushed ${pushEntireRepo ? 'the entire repository' : 'README.md'} to ${cleanRepoUrl} on branch ${safeBranch}!`,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: sanitizeLogs(error.message, pat),
      steps,
    });
  }
});

// POST /api/github/ai-chat - Conversational Git assistant & execution engine
githubDeployRouter.post('/ai-chat', async (req, res) => {
  const cwd = process.cwd();
  try {
    await ensureSafeDirectory(cwd);
    const message = (req.body.message || '').trim();
    const pat = (req.body.pat || process.env.GITHUB_PAT || process.env.GITHUB_TOKEN || '').trim();
    const rawRepoUrl = (req.body.repoUrl || 'https://github.com/sovereignties3-star/48b.git').trim();
    const parsedRepo = parseGitHubRepoUrl(rawRepoUrl);
    const repoUrl = parsedRepo ? parsedRepo.cleanRepoUrl : 'https://github.com/sovereignties3-star/48b.git';
    const branch = sanitizeBranchName(req.body.branch || 'main') || 'main';

    if (!message) {
      return res.status(400).json({ error: 'Message cannot be empty.' });
    }

    const gitStatusRes = await runGit(['status', '--short'], pat, cwd);
    const branchRes = await runGit(['branch', '--show-current'], pat, cwd);
    const currentBranch = branchRes.stdout.trim() || branch;
    const changedFiles = gitStatusRes.stdout.trim();

    const isPushIntent = /push|commit and push|deploy to github|ship to github/i.test(message);
    const isStatusIntent = /status|changes|diff|modified/i.test(message);
    const isReadmeIntent = /echo|readme|append/i.test(message);

    const ai = getAiClient();
    let aiResponse = '';
    let suggestedAction: any = null;

    if (ai) {
      const systemPrompt = `You are Rexmundi Git AI Copilot, a high-velocity sovereign systems release engineer.
You are helping the user manage git, commit, and push their codebase to GitHub (Repository: ${repoUrl}, Target Branch: ${branch}).
Current Git Status:
- Current Branch: ${currentBranch}
- Uncommitted Changes: ${changedFiles ? changedFiles : 'None (clean)'}
- GitHub PAT configured: ${pat ? 'Yes (configured)' : 'No (needs PAT)'}

Tone: Sharp, professional, authoritative, helpful.
When the user asks you to push or commit, confirm the command sequence:
1. git -c safe.directory=${cwd} add -A (or git add README.md)
2. git commit -m "commit message"
3. git branch -M ${branch}
4. git remote set-url origin ${repoUrl}
5. git push -u origin ${branch}

Provide direct, actionable advice or confirmation. If they asked to push, explain that they can click the "Execute Push Now" button or confirm the parameters.`;

      try {
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: [
            { role: 'user', parts: [{ text: `${systemPrompt}\n\nUser Message: ${message}` }] },
          ],
        });
        aiResponse = response.text || '';
      } catch {
        // Fallback to rule-based engine below
      }
    }

    if (!aiResponse) {
      if (isPushIntent) {
        aiResponse = `I am prepared to commit and push to **${repoUrl}** on branch **${branch}**.\n\nExecuting this will run:\n\`\`\`bash\ngit config --global --add safe.directory ${cwd}\ngit add -A\ngit commit -m "Sovereign Rexmundi Deployment"\ngit branch -M ${branch}\ngit remote set-url origin ${repoUrl}\ngit push -u origin ${branch}\n\`\`\`\nClick **"Push Entire Repo to GitHub"** below to execute immediately with your PAT.`;
        suggestedAction = {
          type: 'push',
          branch,
          repoUrl,
          pushEntireRepo: true,
          appendReadme: isReadmeIntent,
        };
      } else if (isStatusIntent) {
        aiResponse = `**Current Repository State:**\n- Branch: \`${currentBranch}\`\n- Remote: \`${repoUrl}\`\n- Uncommitted Files:\n\`\`\`\n${changedFiles || 'Working tree clean, no modified files.'}\n\`\`\``;
        suggestedAction = { type: 'status' };
      } else {
        aiResponse = `I am your **Rexmundi Sovereign Git Copilot**. I can execute autonomous commits, initialize git repositories, stage the entire codebase, and push directly to **${repoUrl}** (branch: \`${branch}\`) using your GitHub Personal Access Token.\n\nWhat would you like me to do? You can ask me to "Push entire repo", "Check git status", or "Append # Rexmundi to README.md and push".`;
      }
    }

    res.json({
      response: aiResponse,
      suggestedAction,
      context: {
        currentBranch,
        changedFilesCount: changedFiles ? changedFiles.split('\n').length : 0,
      },
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});
