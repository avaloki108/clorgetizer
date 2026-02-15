import { execSync } from 'child_process';
import path from 'path';
import fs from 'fs-extra';

export interface CompilationResult {
  success: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Detects the required Solidity version from pragma statements
 */
type DetectedSolidityVersion = { version: string; isExact: boolean };

async function detectSolidityVersion(
  contractFiles: string[]
): Promise<DetectedSolidityVersion | null> {
  const versionRegex = /pragma\s+solidity\s+([^;]+);/i;

  const exactVersions: string[] = [];
  const rangeVersions: string[] = [];

  function compareVersions(a: string, b: string): number {
    const pa = a.split('.').map(n => parseInt(n, 10));
    const pb = b.split('.').map(n => parseInt(n, 10));
    for (let i = 0; i < 3; i++) {
      const da = pa[i] ?? 0;
      const db = pb[i] ?? 0;
      if (da !== db) return da - db;
    }
    return 0;
  }
  
  for (const file of contractFiles) {
    try {
      const content = await fs.readFile(file, 'utf-8');
      const match = content.match(versionRegex);
      if (match) {
        // Extract version (e.g., "0.8.22", "^0.8.0", ">=0.8.0 <0.9.0")
        const versionSpec = match[1].trim();
        const exact = versionSpec.match(/^(\d+\.\d+\.\d+)$/);
        if (exact) {
          exactVersions.push(exact[1]);
          continue;
        }

        const any = versionSpec.match(/(\d+\.\d+\.\d+)/);
        if (any) {
          rangeVersions.push(any[1]);
          continue;
        }
      }
    } catch {
      // Continue to next file
    }
  }

  if (exactVersions.length > 0) {
    const best = exactVersions.sort(compareVersions).at(-1);
    if (best) return { version: best, isExact: true };
  }

  if (rangeVersions.length > 0) {
    const best = rangeVersions.sort(compareVersions).at(-1);
    if (best) return { version: best, isExact: false };
  }

  return null;
}

/**
 * Compiles Solidity contracts using solc
 */
export async function compileContract(projectPath: string): Promise<CompilationResult> {
  const contractsDir = path.join(projectPath, 'contracts');
  const libDir = path.join(projectPath, 'lib');
  
  // Check if contracts directory exists
  if (!(await fs.pathExists(contractsDir))) {
    return {
      success: false,
      errors: ['Contracts directory not found'],
      warnings: [],
    };
  }

  // Find all .sol files
  const contractFiles = await findSolFiles(contractsDir);
  
  if (contractFiles.length === 0) {
    return {
      success: false,
      errors: ['No Solidity files found'],
      warnings: [],
    };
  }

  // Detect required Solidity version
  const required = await detectSolidityVersion(contractFiles);
  if (required) {
    console.log(
      `   📌 Detected Solidity pragma: ${required.isExact ? '' : '(range) '}${required.version}`
    );
  }

  // Check if solc-select is available and use it to switch versions
  let solcCommand = 'solc';

  try {
    // Check if solc-select is available
    execSync('solc-select --version', { stdio: 'pipe' });
    
    if (required) {
      // Check if the required version is installed
      try {
        const versionsOutput = execSync('solc-select versions', { encoding: 'utf-8', stdio: 'pipe' });
        const availableVersions = versionsOutput.split('\n')
          .map(line => line.trim())
          .filter(line => line.match(/^\d+\.\d+\.\d+/))
          .map(line => line.split(' ')[0]);
        
        if (availableVersions.includes(required.version)) {
          // Switch to the required version
          execSync(`solc-select use ${required.version}`, { stdio: 'pipe' });
          console.log(`   🔄 Switched to Solidity ${required.version}`);
        } else {
          console.log(
            `   ⚠️  Required version ${required.version} not installed. Available: ${availableVersions.join(', ')}`
          );
          console.log(`   💡 Install with: solc-select install ${required.version}`);
        }
      } catch {
        // solc-select versions command failed, continue with default
      }
    }
    
    // Verify solc is available
    execSync('solc --version', { stdio: 'pipe' });
  } catch {
    // solc-select not available or solc not in PATH, try npx
    try {
      if (required?.isExact) {
        execSync(`npx --yes solc@${required.version} --version`, { stdio: 'pipe' });
        solcCommand = `npx --yes solc@${required.version}`;
      } else {
        execSync('npx --yes solc --version', { stdio: 'pipe' });
        solcCommand = 'npx --yes solc';
      }
    } catch {
      return {
        success: false,
        errors: [
          'Solidity compiler (solc) not found. Install it with:',
          '  npm install -g solc',
          '  or install solc-select: pip install solc-select',
          '  or use: npx solc',
          '  or install hardhat: npm install --save-dev hardhat @nomicfoundation/hardhat-toolbox',
        ],
        warnings: [],
      };
    }
  }

  const errors: string[] = [];
  const warnings: string[] = [];

  try {
    // solc requires --base-path to be set before --include-path can be used
    // Set base path to the project directory
    const basePath = projectPath;
    
    // Build include paths for additional directories (like node_modules)
    const includePaths: string[] = [];
    
    // Add lib/node_modules if it exists (for npm packages)
    const nodeModulesPath = path.join(libDir, 'node_modules');
    if (await fs.pathExists(nodeModulesPath)) {
      const nodeModulesRel = path.relative(basePath, nodeModulesPath);
      if (nodeModulesRel && nodeModulesRel !== '.' && nodeModulesRel.trim() !== '') {
        includePaths.push(nodeModulesRel);
      }
    }
    
    // Add lib directory if it exists and is different from node_modules
    if (await fs.pathExists(libDir)) {
      const libRel = path.relative(basePath, libDir);
      if (libRel && libRel !== '.' && libRel.trim() !== '' && !libRel.includes('node_modules')) {
        includePaths.push(libRel);
      }
    }

    // Compile each contract file
    for (const contractFile of contractFiles) {
      // Get relative path of contract file from project
      const contractFileRel = path.relative(projectPath, contractFile);
      const contractFileToUse = contractFileRel || path.basename(contractFile);
      
      // Build command with base-path (required) and include-paths (optional)
      const escapedBasePath = basePath.replace(/"/g, '\\"');
      let command = `--base-path "${escapedBasePath}"`;
      
      // Add include paths if we have any
      if (includePaths.length > 0) {
        const includeArgs = includePaths
          .filter(p => p && p.trim() !== '')
          .map(p => {
            const escaped = p.replace(/"/g, '\\"');
            return `--include-path="${escaped}"`;
          })
          .join(' ');
        command += ` ${includeArgs}`;
      }
      
      // Add input file and output options
      command += ` "${contractFileToUse}" --bin --abi --optimize`;
      
      const fullCommand = `${solcCommand} ${command}`;
      
      try {
        const output = execSync(fullCommand, {
          cwd: projectPath,
          encoding: 'utf-8',
          stdio: 'pipe',
        });
        
        // Check for warnings in output
        if (output.includes('Warning:')) {
          const warningLines = output.split('\n').filter(l => l.includes('Warning:'));
          warnings.push(...warningLines);
        }
      } catch (compileError: any) {
        const errorMsg = compileError.stdout?.toString() || compileError.stderr?.toString() || compileError.message;
        // Extract just the first few lines of the error for readability
        const errorLines = errorMsg.split('\n').slice(0, 5).join('\n');
        errors.push(`Failed to compile ${path.relative(projectPath, contractFile)}:\n${errorLines}`);
      }
    }

    return {
      success: errors.length === 0,
      errors,
      warnings,
    };
  } catch (error) {
    return {
      success: false,
      errors: [error instanceof Error ? error.message : String(error)],
      warnings,
    };
  }
}

async function findSolFiles(dir: string): Promise<string[]> {
  const files: string[] = [];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...await findSolFiles(fullPath));
    } else if (entry.name.endsWith('.sol')) {
      files.push(fullPath);
    }
  }
  
  return files;
}
