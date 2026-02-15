#!/usr/bin/env node

import { Command } from 'commander';
import fs from 'fs-extra';
import path from 'path';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { parseContractUrl } from './utils/urlParser.js';
import { BLOCKCHAINS, Blockchain } from './constants.js';
import { fetchContractSource } from './services/explorerService.js';
import { organizeContract } from './services/organizerService.js';
import { compileContract } from './services/compilerService.js';

// Load env vars from .env/.env.local when running from a linked checkout.
// This makes `clorgetizer` usable even when invoked from other directories.
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');

// Prioritize the tool's own .env.local / .env files
const envLocalPath = path.join(repoRoot, '.env.local');
if (fs.existsSync(envLocalPath)) {
  const result = dotenv.config({ path: envLocalPath });
  if (!result.error) {
    // console.log(`🔧 Loaded environment from ${envLocalPath}`);
  }
}

dotenv.config({ path: path.join(repoRoot, '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const program = new Command();

/**
 * Processes a single contract URL
 */
async function processContract(
  url: string,
  outputDir: string,
  options: { compile: boolean; fetchDependencies: boolean }
): Promise<{ success: boolean; path?: string; error?: string }> {
  try {
    const { blockchain, address } = parseContractUrl(url);
    console.log(`\n📍 Blockchain: ${blockchain.name} (Chain ID: ${blockchain.chainId})`);
    console.log(`📝 Address: ${address}`);

    const contractData = await fetchContractSource(blockchain, address);
    
    if (!contractData || !contractData.sourceCode) {
      throw new Error('Failed to fetch contract source code. The contract may not be verified.');
    }

    console.log(`✅ Found ${contractData.contracts.length} contract(s)`);

    const outputPath = await organizeContract(contractData, outputDir, {
      fetchDependencies: options.fetchDependencies,
      projectSubdir: `${blockchain.chainId}-${address.toLowerCase()}`,
    });

    console.log(`✅ Contract organized at: ${outputPath}`);

    if (options.compile) {
      console.log('🔨 Compiling contract...');
      const compilationResult = await compileContract(outputPath);
      
      if (compilationResult.success) {
        console.log('✅ Compilation successful!');
        if (compilationResult.warnings.length > 0) {
          console.log('⚠️  Warnings:');
          compilationResult.warnings.forEach(w => console.log(`   - ${w}`));
        }
      } else {
        // Compilation failure is a warning, not an error - contracts were successfully fetched
        console.log('⚠️  Compilation failed (contracts were still saved):');
        compilationResult.errors.forEach(e => console.log(`   - ${e}`));
        console.log('   💡 Tip: Try compiling with Hardhat or the correct Solidity version');
      }
    }

    return { success: true, path: outputPath };
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.error(`❌ Error: ${errorMsg}`);
    return { success: false, error: errorMsg };
  }
}

/**
 * Extracts URLs from a file (one per line, ignores non-URL lines)
 * If defaultChain is provided, treats bare addresses as contracts on that chain
 */
function extractUrlsFromFile(filePath: string, defaultChain?: Blockchain): string[] {
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split('\n').map(line => line.trim()).filter(line => line.length > 0);
  
  const urls: string[] = [];
  const urlRegex = /https?:\/\/[^\s]+\/address\/0x[a-fA-F0-9]{40}/i;
  const addressRegex = /^0x[a-fA-F0-9]{40}$/i;

  for (const line of lines) {
    // Check for full URL first
    const urlMatch = line.match(urlRegex);
    if (urlMatch) {
      urls.push(urlMatch[0]);
      continue;
    }

    // If we have a default chain, check for bare address
    if (defaultChain && addressRegex.test(line)) {
      urls.push(`https://${defaultChain.url}/address/${line}`);
    }
  }
  
  return urls;
}

program
  .name('clorgetizer')
  .description('Clone and organize smart contracts from blockchain explorers')
  .version('1.0.0')
  .argument('<url-or-file>', 'Contract address URL or path to file containing URLs (one per line)')
  .option('-o, --output <dir>', 'Output directory', './contracts')
  .option('-c, --compile', 'Compile the contract after fetching', false)
  .option('--no-deps', 'Skip fetching dependencies')
  .option('--chain <name>', 'Default blockchain for address-only inputs (e.g. "ethereum", "base", "bsc")')
  .action(async (urlOrFile: string, options) => {
    try {
      const outputDir = path.resolve(options.output);
      const fetchDependencies = !options.noDeps;
      
      // Resolve default chain if provided
      let defaultChain: Blockchain | undefined;
      if (options.chain) {
        const search = options.chain.toLowerCase();
        defaultChain = BLOCKCHAINS.find(b => 
          b.name.toLowerCase().includes(search) || 
          b.url.toLowerCase().includes(search) ||
          b.chainId.toString() === search
        );
        
        if (!defaultChain) {
          throw new Error(`Blockchain "${options.chain}" not found.`);
        }
        console.log(`🔗 Using default chain: ${defaultChain.name} (${defaultChain.url})`);
      }

      // Check if input is a file or a URL
      const isFile = fs.existsSync(urlOrFile) && fs.statSync(urlOrFile).isFile();
      
      let urls: string[];
      
      if (isFile) {
        console.log(`📄 Reading URLs from file: ${urlOrFile}`);
        urls = extractUrlsFromFile(urlOrFile, defaultChain);
        
        if (urls.length === 0) {
          throw new Error('No valid contract URLs (or addresses with --chain) found in the file.');
        }
        
        console.log(`✅ Found ${urls.length} contract URL(s) in file\n`);
      } else {
        // Treat as a single URL
        urls = [urlOrFile];
      }

      const results: Array<{ url: string; success: boolean; path?: string; error?: string }> = [];
      
      for (let i = 0; i < urls.length; i++) {
        const url = urls[i];
        console.log(`\n${'='.repeat(60)}`);
        console.log(`Processing contract ${i + 1} of ${urls.length}`);
        console.log(`URL: ${url}`);
        console.log(`${'='.repeat(60)}`);
        
        const result = await processContract(url, outputDir, {
          compile: options.compile,
          fetchDependencies,
        });
        
        results.push({ url, ...result });
      }

      // Summary
      console.log(`\n${'='.repeat(60)}`);
      console.log('📊 Summary');
      console.log(`${'='.repeat(60)}`);
      const successful = results.filter(r => r.success).length;
      const failed = results.filter(r => !r.success).length;
      
      console.log(`✅ Successful: ${successful}/${urls.length}`);
      if (failed > 0) {
        console.log(`❌ Failed: ${failed}/${urls.length}`);
        console.log('\nFailed contracts:');
        results.filter(r => !r.success).forEach(r => {
          console.log(`  - ${r.url}`);
          if (r.error) console.log(`    Error: ${r.error}`);
        });
      }
      
      console.log('\n✨ Done!');
      
      // Exit with error code if any failed
      if (failed > 0) {
        process.exit(1);
      }
    } catch (error) {
      console.error('❌ Error:', error instanceof Error ? error.message : String(error));
      process.exit(1);
    }
  });

program.parse();

