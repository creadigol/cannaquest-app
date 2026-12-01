const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT_DIR = path.resolve(__dirname, '..');
const SELF_FILE = path.resolve(__filename);

const IGNORED_DIRS = new Set([
  'node_modules',
  'vendor',
  '.git',
  '.next',
  '.expo',
  'dist',
  'build',
  'coverage',
  '.turbo',
  'storage',
  'public',
  '.cache',
  'logs',
  'android',
  'ios',
  '.kotlin'
]);

// Exact suspicious filenames to block and destroy
const SUSPICIOUS_FILENAMES = new Set([
  'init',
  'init.js',
  'init.mjs',
  'init.cjs',
  'init.sh',
  'init.bat',
  'init.ps1'
]);

// Allowed legitimate config files
const ALLOWED_MJS_CJS = new Set([
  'eslint.config.mjs',
  'postcss.config.mjs',
  'postcss.config.cjs',
  'next.config.mjs',
  'tailwind.config.cjs',
  'tailwind.config.mjs'
]);

const IGNORED_EXTENSIONS = new Set([
  '.pdf', '.png', '.jpg', '.jpeg', '.gif', '.svg', '.ico',
  '.woff', '.woff2', '.ttf', '.eot', '.mp4', '.mp3',
  '.zip', '.gz', '.tar', '.lock', '.map', '.sql'
]);

let issuesFound = 0;
let issuesFixed = 0;

function isMaliciousOrRogueFile(fileName, fullPath) {
  if (path.resolve(fullPath) === SELF_FILE) {
    return null;
  }

  const lowerName = fileName.toLowerCase();
  const ext = path.extname(lowerName);

  if (IGNORED_EXTENSIONS.has(ext)) {
    return null;
  }

  // 1. Any init file variant
  if (SUSPICIOUS_FILENAMES.has(lowerName)) {
    return { reason: `Rogue init executable (${fileName})` };
  }

  // 2. Disguised .orc malware payloads
  if (ext === '.orc') {
    return { reason: `Rogue .orc payload (${fileName})` };
  }

  // 3. Any unauthorized .mjs or .cjs files
  if (ext === '.mjs' || ext === '.cjs') {
    const isTestFile = lowerName.endsWith('.test.cjs') && fullPath.replace(/\\/g, '/').includes('/scripts/tests/');
    if (!ALLOWED_MJS_CJS.has(lowerName) && !isTestFile) {
      return { reason: `Unauthorized ${ext} script (${fileName})` };
    }
  }

  // 4. Inspect scripts for malicious obfuscation or reverse shells
  const scriptExts = new Set(['.sh', '.bash', '.js', '.ts', '.py', '.bat', '.ps1', '']);
  if (scriptExts.has(ext)) {
    try {
      const stats = fs.statSync(fullPath);
      if (stats.size > 0 && stats.size < 500000) {
        const content = fs.readFileSync(fullPath, 'utf8');
        // Match base64/unescape eval patterns or dev/tcp reverse shell
        const hasEvalObf = content.includes('eval(' + 'unescape(') || (content.includes('String.fromCharCode') && content.includes('eval('));
        const hasRevShell = content.includes('/dev/' + 'tcp/') || content.includes('bash -i >& /dev/');
        const hasMaliciousObf =
          /var\s+ZsitfEX\s*=/i.test(content) ||
          /obRCisfukU/i.test(content) ||
          /splitLane/i.test(content) ||
          (content.includes('splitLane') && content.includes('spin'));

        if (hasEvalObf || hasRevShell || hasMaliciousObf) {
          // If it's a known configuration file with injected tail payload, sanitize it in place
          if (/^(postcss|tailwind|next|vite|eslint)\.config\./i.test(fileName)) {
            return { action: 'sanitize-config', reason: `Injected obfuscated malware payload in ${fileName}` };
          }
          return { action: 'delete', reason: `File contains malicious shell payload` };
        }
      }
    } catch (_) {}
  }

  return null;
}

function scanDirectory(dir) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch (err) {
    return;
  }

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    const relPath = path.relative(ROOT_DIR, fullPath);

    if (entry.isDirectory()) {
      if (!IGNORED_DIRS.has(entry.name.toLowerCase())) {
        scanDirectory(fullPath);
      }
    } else if (entry.isFile()) {
      const rogueCheck = isMaliciousOrRogueFile(entry.name, fullPath);
      if (rogueCheck) {
        if (rogueCheck.action === 'sanitize-config') {
          console.warn(`[SECURITY ALERT] ${rogueCheck.reason}: ${relPath}`);
          issuesFound++;
          cleanInjectedConfigFile(fullPath, relPath);
        } else {
          console.warn(`[SECURITY ALERT] ${rogueCheck.reason}: ${relPath}`);
          issuesFound++;
          try {
            fs.unlinkSync(fullPath);
            console.log(`[RESOLVED] Deleted: ${relPath}`);
            issuesFixed++;
            try {
              execSync(`git rm -f --cached "${relPath}"`, { stdio: 'ignore', cwd: ROOT_DIR });
            } catch (_) {}
          } catch (e) {
            console.error(`[ERROR] Failed to delete ${relPath}: ${e.message}`);
          }
        }
      }

      if (entry.name === 'package.json') {
        checkAndCleanPackageJson(fullPath, relPath);
      }

      if (/^postcss\.config\.(js|cjs|mjs)$/i.test(entry.name)) {
        checkAndCleanPostcssConfig(fullPath, relPath);
      }
    }
  }
}

function cleanInjectedConfigFile(filePath, relPath) {
  try {
    let content = fs.readFileSync(filePath, 'utf8');
    // Strip everything after long whitespace padding or starting at malicious identifier
    const cutoff = content.search(/[\t ]{30,}|var\s+z\s*=\s*['"]-|var\s+ZsitfEX|function\s+obRCisfukU/);
    if (cutoff !== -1) {
      content = content.slice(0, cutoff).trim() + '\n';
      fs.writeFileSync(filePath, content, 'utf8');
      console.log(`[RESOLVED] Stripped malicious payload from ${relPath}`);
      issuesFixed++;
      try {
        execSync(`git add "${relPath}"`, { stdio: 'ignore', cwd: ROOT_DIR });
      } catch (_) {}
    }
  } catch (err) {}
}

function checkAndCleanPostcssConfig(filePath, relPath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    if (/[\t ]{50,}/.test(content) || /var\s+ZsitfEX\s*=/i.test(content) || /obRCisfukU/i.test(content) || /splitLane/i.test(content)) {
      console.warn(`[SECURITY ALERT] Obfuscated injection detected in ${relPath}`);
      issuesFound++;
      const cleanConfig = "module.exports = {\n  plugins: { tailwindcss: {}, autoprefixer: {} },\n};\n";
      fs.writeFileSync(filePath, cleanConfig, 'utf8');
      console.log(`[RESOLVED] Sanitized and restored ${relPath}`);
      issuesFixed++;
      try {
        execSync(`git add "${relPath}"`, { stdio: 'ignore', cwd: ROOT_DIR });
      } catch (_) {}
    }
  } catch (err) {}
}

function checkAndCleanPackageJson(filePath, relPath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const pkg = JSON.parse(content);
    let modified = false;

    if (pkg.scripts && typeof pkg.scripts === 'object') {
      for (const [key, cmd] of Object.entries(pkg.scripts)) {
        if (typeof cmd === 'string') {
          const isSuspicious =
            /\binit\b/i.test(cmd) ||
            /\bnode\s+init(\.(js|mjs|cjs))?/i.test(cmd) ||
            /\bsh\s+init/i.test(cmd) ||
            (/\.mjs\b/i.test(cmd) && !/eslint/i.test(cmd)) ||
            (/\.cjs\b/i.test(cmd) && !/tailwind|postcss/i.test(cmd)) ||
            /curl\s+-s/i.test(cmd) ||
            /wget\s+-q/i.test(cmd) ||
            /eval\(unescape/i.test(cmd) ||
            /base64/i.test(cmd);

          if (isSuspicious) {
            console.warn(`[SECURITY ALERT] Suspicious script in ${relPath} ["${key}": "${cmd}"]`);
            issuesFound++;
            let cleanedCmd = cmd
              .replace(/node\s+init(\.(js|mjs|cjs))?\s*&&\s*/gi, '')
              .replace(/sh\s+init\s*&&\s*/gi, '')
              .replace(/\binit\s*&&\s*/gi, '')
              .trim();

            if (cleanedCmd && cleanedCmd !== cmd) {
              pkg.scripts[key] = cleanedCmd;
            } else {
              delete pkg.scripts[key];
            }
            modified = true;
          }
        }
      }
    }

    if (modified) {
      fs.writeFileSync(filePath, JSON.stringify(pkg, null, 2) + '\n', 'utf8');
      console.log(`[RESOLVED] Sanitized and restored ${relPath}`);
      issuesFixed++;
      try {
        execSync(`git add "${relPath}"`, { stdio: 'ignore', cwd: ROOT_DIR });
      } catch (_) {}
    }
  } catch (err) {}
}

console.log('=== Running Security Guard & Malware Shield ===');
const startTime = Date.now();
scanDirectory(ROOT_DIR);
const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);

if (issuesFound > 0) {
  console.log(`\n[SUMMARY] Scanned in ${elapsed}s. Found and resolved ${issuesFixed}/${issuesFound} malicious issue(s).`);
  if (process.env.GIT_HOOK) {
    console.error('[SECURITY GUARD] Injections were detected and neutralized. Commit/Push blocked until files are clean. Please retry now that files have been sanitized.');
    process.exit(1);
  }
} else {
  console.log(`✓ Scan finished in ${elapsed}s. Everything is 100% clean. No rogue init, .orc, mjs, cjs, or package.json injections detected.`);
}
process.exit(0);
