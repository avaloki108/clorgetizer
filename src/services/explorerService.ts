import axios from 'axios';
import { Blockchain } from '../constants.js';

export interface ContractSourceFile {
  name: string;
  content: string;
}

export interface ContractInfo {
  name: string;
  sourceFiles: ContractSourceFile[];
  dependencies: string[];
}

export interface ContractData {
  sourceCode: string;
  contracts: ContractInfo[];
  compilerVersion?: string;
  optimizationUsed?: boolean;
  runs?: number;
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function stringifyApiErrorResult(result: unknown): string {
  if (typeof result === 'string') return result;
  try {
    return JSON.stringify(result);
  } catch {
    return String(result);
  }
}

function isRetryableEtherscanError(message: string | undefined, resultText: string): boolean {
  const hay = `${message || ''} ${resultText}`.toLowerCase();
  return (
    hay.includes('rate limit') ||
    hay.includes('max rate limit') ||
    hay.includes('too many request') ||
    hay.includes('try again later') ||
    hay.includes('temporarily unavailable')
  );
}

/**
 * Fetches contract source code from blockchain explorer APIs using Etherscan API v2
 */
export async function fetchContractSource(
  blockchain: Blockchain,
  address: string
): Promise<ContractData> {
  // Use provided API key or environment variable, default to the provided key
  const apiKey = process.env.ETHERSCAN_API_KEY || process.env.BLOCKCHAIN_API_KEY || 'R4F16C4TMRNIATTQXKZMUSM6GAWY4QFEPA';
  
  // Etherscan API v2 endpoint - supports all chains via chainid parameter
  const apiUrl = 'https://api.etherscan.io/v2/api';

  const maxAttempts = 4;
  const baseDelayMs = 1500;

  try {
    let response: any;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        response = await axios.get(apiUrl, {
          params: {
            module: 'contract',
            action: 'getsourcecode',
            address: address,
            chainid: blockchain.chainId,
            apikey: apiKey,
          },
          timeout: 30000,
          validateStatus: status => status >= 200 && status < 500,
        });

        // HTTP-level throttling
        if (response.status === 429) {
          if (attempt < maxAttempts) {
            await sleep(baseDelayMs * attempt);
            continue;
          }
          throw new Error('API Error: rate limited (HTTP 429). Set ETHERSCAN_API_KEY and retry.');
        }

        const status = response.data?.status;
        const message = response.data?.message;
        const resultText = stringifyApiErrorResult(response.data?.result);

        // Etherscan returns status "0" on failure; message is often "NOTOK" and real detail lives in result.
        if (String(status) !== '1') {
          const detail = resultText && resultText !== '[]' ? `: ${resultText}` : '';
          const errMsg = `API Error: ${message || 'NOTOK'}${detail}`;

          if (attempt < maxAttempts && isRetryableEtherscanError(message, resultText)) {
            await sleep(baseDelayMs * attempt);
            continue;
          }

          // Provide a more actionable hint for common cases.
          if (`${message || ''} ${resultText}`.toLowerCase().includes('invalid api key')) {
            throw new Error(`${errMsg}. Set ETHERSCAN_API_KEY and retry.`);
          }
          throw new Error(errMsg);
        }

        // Success
        break;
      } catch (innerError) {
        if (attempt < maxAttempts && axios.isAxiosError(innerError)) {
          // Network-ish/transient error
          await sleep(baseDelayMs * attempt);
          continue;
        }
        throw innerError;
      }
    }

    const contractInfo = response.data.result[0];
    
    if (!contractInfo || !contractInfo.SourceCode || contractInfo.SourceCode.trim() === '') {
      throw new Error('Contract source code not verified on blockchain explorer');
    }

    let sourceCode = contractInfo.SourceCode;
    let contracts: ContractInfo[] = [];
    let dependencies: string[] = [];

    // Handle different source code formats
    // Format 1: Single file (string)
    if (typeof sourceCode === 'string' && !sourceCode.startsWith('{{')) {
      contracts = [{
        name: contractInfo.ContractName || 'Contract',
        sourceFiles: [{ name: `${contractInfo.ContractName || 'Contract'}.sol`, content: sourceCode }],
        dependencies: extractDependencies(sourceCode),
      }];
    }
    // Format 2: JSON object with multiple files
    else if (sourceCode.startsWith('{{')) {
      // Remove outer braces if present
      sourceCode = sourceCode.replace(/^{{/, '{').replace(/}}$/, '}');
      try {
        const sourceObj = JSON.parse(sourceCode);
        
        // Handle different JSON structures
        // Collect all source files with their paths
        const allSourceFiles: Array<{ path: string; content: string }> = [];
        
        if (sourceObj.sources) {
          // Standard structure with sources object
          Object.entries(sourceObj.sources).forEach(([filePath, content]: [string, any]) => {
            allSourceFiles.push({
              path: filePath,
              content: typeof content === 'string' ? content : content.content || '',
            });
          });
        } else if (sourceObj.language === 'Solidity') {
          // Alternative structure
          Object.entries(sourceObj)
            .filter(([key]) => key !== 'language' && key !== 'settings')
            .forEach(([filePath, content]: [string, any]) => {
              allSourceFiles.push({
                path: filePath,
                content: typeof content === 'string' ? content : content.content || '',
              });
            });
        } else {
          // Fallback: treat as object of file paths
          Object.entries(sourceObj).forEach(([filePath, content]: [string, any]) => {
            allSourceFiles.push({
              path: filePath,
              content: typeof content === 'string' ? content : content.content || '',
            });
          });
        }

        // Group files by main contract (first file or file with matching name)
        const mainContractName = contractInfo.ContractName || 'Contract';
        const mainContractFile = allSourceFiles.find(f => 
          f.path.includes(mainContractName) || f.path.endsWith(`${mainContractName}.sol`)
        ) || allSourceFiles[0];

        contracts = [{
          name: mainContractName,
          sourceFiles: allSourceFiles.map(f => ({
            name: f.path, // Preserve full path structure
            content: f.content,
          })),
          dependencies: Array.from(new Set(
            allSourceFiles.flatMap(f => extractDependencies(f.content))
          )),
        }];

        // Collect all dependencies
        dependencies = Array.from(new Set(contracts.flatMap(c => c.dependencies)));
      } catch (parseError) {
        // If JSON parsing fails, treat as single file
        contracts = [{
          name: contractInfo.ContractName || 'Contract',
          sourceFiles: [{ name: `${contractInfo.ContractName || 'Contract'}.sol`, content: sourceCode }],
          dependencies: extractDependencies(sourceCode),
        }];
      }
    }

    return {
      sourceCode,
      contracts,
      compilerVersion: contractInfo.CompilerVersion,
      optimizationUsed: contractInfo.OptimizationUsed === '1',
      runs: parseInt(contractInfo.Runs || '0'),
    };
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(`Failed to fetch contract: ${error.message}`);
    }
    throw error;
  }
}

/**
 * Extracts import statements to find dependencies
 */
function extractDependencies(sourceCode: string): string[] {
  const dependencies: string[] = [];
  const importRegex = /import\s+(?:[^"']*?\s+from\s+)?["']([^"']+)["']/g;
  
  let match;
  while ((match = importRegex.exec(sourceCode)) !== null) {
    const importPath = match[1];
    // Only track npm packages (starting with @ or common package names)
    if (importPath.startsWith('@') || 
        importPath.startsWith('openzeppelin') ||
        importPath.startsWith('chainlink') ||
        importPath.startsWith('uniswap')) {
      dependencies.push(importPath);
    }
  }
  
  return dependencies;
}
