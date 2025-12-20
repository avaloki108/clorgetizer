import { BLOCKCHAINS, Blockchain } from '../constants.js';

export interface ParsedUrl {
  blockchain: Blockchain;
  address: string;
}

/**
 * Parses a blockchain explorer URL to extract the blockchain and contract address
 */
export function parseContractUrl(url: string): ParsedUrl {
  try {
    const urlObj = new URL(url);
    let hostname = urlObj.hostname.replace('www.', '');
    
    // Find matching blockchain - try exact match first, then domain match
    let blockchain = BLOCKCHAINS.find((b: Blockchain) => hostname === b.url);
    
    // If no exact match, try to match by domain (handles subdomains)
    if (!blockchain) {
      // Find all potential matches
      const matches = BLOCKCHAINS.filter((b: Blockchain) => {
        const domain = b.url.split('.').slice(-2).join('.'); // Get root domain (e.g., etherscan.io)
        const hostnameDomain = hostname.split('.').slice(-2).join('.');
        return hostnameDomain === domain || hostname.endsWith('.' + domain) || hostname === domain;
      });
      
      if (matches.length > 0) {
        // Prefer exact subdomain match (e.g., sepolia.etherscan.io should match sepolia.etherscan.io entry)
        blockchain = matches.find((b: Blockchain) => hostname === b.url) || matches[0];
      }
    }
    
    // If still no match, try partial match on the main domain part
    if (!blockchain) {
      const matches = BLOCKCHAINS.filter((b: Blockchain) => {
        const mainDomain = b.url.split('.')[0]; // e.g., "etherscan" from "etherscan.io"
        return hostname.includes(mainDomain);
      });
      
      if (matches.length > 0) {
        // Prefer mainnet entries (usually shorter chain IDs or specific naming)
        blockchain = matches.find((b: Blockchain) => !b.name.toLowerCase().includes('testnet')) || matches[0];
      }
    }

    if (!blockchain) {
      throw new Error(`Unsupported blockchain explorer: ${hostname}. Supported explorers: ${BLOCKCHAINS.map(b => b.url).join(', ')}`);
    }

    // Extract address from path (e.g., /address/0x...)
    const pathMatch = urlObj.pathname.match(/\/address\/(0x[a-fA-F0-9]{40})/);
    if (!pathMatch) {
      throw new Error('Invalid contract URL format. Expected format: https://explorer.com/address/0x...');
    }

    const address = pathMatch[1];
    if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
      throw new Error('Invalid Ethereum address format');
    }

    return { blockchain, address };
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Failed to parse contract URL');
  }
}

