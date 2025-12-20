import fs from 'fs-extra';
import path from 'path';
import { execSync } from 'child_process';

/**
 * Fetches npm dependencies and organizes them in the lib directory
 */
export async function fetchDependencies(
  dependencies: string[],
  libDir: string
): Promise<void> {
  // Extract npm package names
  const npmPackages = new Set<string>();
  
  for (const dep of dependencies) {
    if (dep.startsWith('@') || dep.includes('/')) {
      const parts = dep.split('/');
      if (dep.startsWith('@')) {
        npmPackages.add(`${parts[0]}/${parts[1]}`);
      } else {
        npmPackages.add(parts[0]);
      }
    }
  }

  if (npmPackages.size === 0) {
    return;
  }

  // Create a temporary package.json for npm install
  const tempDir = path.join(libDir, '.temp');
  await fs.ensureDir(tempDir);
  
  const packageJson: Record<string, any> = {
    name: 'temp-deps',
    version: '1.0.0',
    dependencies: {} as Record<string, string>,
  };

  // Add packages with reasonable versions
  for (const pkg of npmPackages) {
    if (pkg.startsWith('@openzeppelin')) {
      packageJson.dependencies[pkg] = '^5.0.0';
    } else if (pkg.startsWith('@chainlink')) {
      packageJson.dependencies[pkg] = '^1.0.0';
    } else {
      packageJson.dependencies[pkg] = 'latest';
    }
  }

  await fs.writeJSON(path.join(tempDir, 'package.json'), packageJson, { spaces: 2 });

  try {
    // Install dependencies
    console.log(`   📥 Installing ${npmPackages.size} npm package(s)...`);
    execSync('npm install', {
      cwd: tempDir,
      stdio: 'pipe',
    });

    // Copy node_modules to lib
    const nodeModulesPath = path.join(tempDir, 'node_modules');
    if (await fs.pathExists(nodeModulesPath)) {
      const libNodeModules = path.join(libDir, 'node_modules');
      await fs.copy(nodeModulesPath, libNodeModules);
      console.log(`   ✅ Dependencies installed`);
    }
  } catch (error) {
    console.warn(`   ⚠️  Failed to install dependencies automatically. You may need to run 'npm install' manually.`);
  } finally {
    // Clean up temp directory
    await fs.remove(tempDir);
  }
}

