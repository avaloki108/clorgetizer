import fs from 'fs-extra';
import path from 'path';
import { ContractData } from './explorerService.js';
import { fetchDependencies } from './dependencyService.js';

export interface OrganizeOptions {
  fetchDependencies?: boolean;
  /**
   * Optional subdirectory to further namespace the project output.
   * Useful when cloning multiple addresses that share the same ContractName.
   */
  projectSubdir?: string;
}

function sanitizePathSegment(input: string): string {
  // Keep it simple and portable across OSes/filesystems.
  // Replace anything that could be interpreted as a path separator or traversal.
  return input
    .trim()
    .replace(/\.+/g, '.')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 120);
}

/**
 * Organizes contract files into a structured directory
 */
export async function organizeContract(
  contractData: ContractData,
  outputDir: string,
  options: OrganizeOptions = {}
): Promise<string> {
  // Determine project name from first contract or use default
  const projectName = contractData.contracts[0]?.name || 'Contract';
  const projectSubdir = options.projectSubdir
    ? sanitizePathSegment(options.projectSubdir)
    : '';

  const projectPath = projectSubdir
    ? path.resolve(outputDir, projectName, projectSubdir)
    : path.resolve(outputDir, projectName);

  // Create project directory
  await fs.ensureDir(projectPath);
  
  // Create subdirectories
  const contractsDir = path.join(projectPath, 'contracts');
  const libDir = path.join(projectPath, 'lib');
  await fs.ensureDir(contractsDir);
  await fs.ensureDir(libDir);

  // Save all contract files, preserving directory structure
  for (const contract of contractData.contracts) {
    for (const sourceFile of contract.sourceFiles) {
      // Preserve the directory structure from the source path
      // e.g., "contracts/utils/Context.sol" -> contracts/utils/Context.sol
      // or "utils/Context.sol" -> contracts/utils/Context.sol
      let relativePath = sourceFile.name;
      
      // Remove leading "contracts/" if present (we're already in contracts dir)
      if (relativePath.startsWith('contracts/')) {
        relativePath = relativePath.substring('contracts/'.length);
      }
      
      // Ensure the directory exists
      const filePath = path.join(contractsDir, relativePath);
      const fileDir = path.dirname(filePath);
      await fs.ensureDir(fileDir);
      
      await fs.writeFile(filePath, sourceFile.content, 'utf-8');
      console.log(`   📄 Saved: ${filePath}`);
    }
  }

  // Fetch and organize dependencies if requested
  if (options.fetchDependencies !== false) {
    const allDependencies = Array.from(
      new Set(contractData.contracts.flatMap(c => c.dependencies))
    );

    if (allDependencies.length > 0) {
      console.log(`\n📦 Fetching ${allDependencies.length} dependencies...`);
      await fetchDependencies(allDependencies, libDir);
    }
  }

  // Create package.json for npm dependencies
  const packageJson = {
    name: projectName.toLowerCase(),
    version: '1.0.0',
    description: 'Cloned smart contract project',
    dependencies: {} as Record<string, string>,
  };

  // Extract npm package names from dependencies
  const npmDeps = contractData.contracts
    .flatMap(c => c.dependencies)
    .filter(dep => dep.startsWith('@') || dep.includes('/'))
    .map(dep => {
      // Convert import path to package name
      // e.g., "@openzeppelin/contracts/token/ERC20/ERC20.sol" -> "@openzeppelin/contracts"
      const parts = dep.split('/');
      if (dep.startsWith('@')) {
        return `${parts[0]}/${parts[1]}`;
      }
      return parts[0];
    })
    .filter((dep, index, self) => self.indexOf(dep) === index);

  // Add common packages with latest versions (can be improved with actual version detection)
  for (const dep of npmDeps) {
    if (dep.startsWith('@openzeppelin')) {
      packageJson.dependencies[dep] = '^5.0.0';
    } else if (dep.startsWith('@chainlink')) {
      packageJson.dependencies[dep] = '^1.0.0';
    } else if (dep.includes('uniswap')) {
      packageJson.dependencies[dep] = '^1.0.0';
    } else {
      packageJson.dependencies[dep] = 'latest';
    }
  }

  if (Object.keys(packageJson.dependencies).length > 0) {
    await fs.writeJSON(
      path.join(projectPath, 'package.json'),
      packageJson,
      { spaces: 2 }
    );
    console.log(`   📦 Created package.json`);
  }

  // Create a simple hardhat config if solc is available
  const hardhatConfig = `// Hardhat configuration for ${projectName}
// Run: npm install --save-dev hardhat @nomicfoundation/hardhat-toolbox
// Then: npx hardhat compile

module.exports = {
  solidity: {
    version: "${contractData.compilerVersion || '0.8.20'}",
    settings: {
      optimizer: {
        enabled: ${contractData.optimizationUsed || false},
        runs: ${contractData.runs || 200},
      },
    },
  },
  paths: {
    sources: './contracts',
    cache: './cache',
    artifacts: './artifacts',
  },
};
`;

  await fs.writeFile(
    path.join(projectPath, 'hardhat.config.js'),
    hardhatConfig,
    'utf-8'
  );

  return projectPath;
}

