export interface Blockchain {
  name: string;
  url: string;
  chainId: number;
}

// Etherscan API v2 Chain IDs
export const BLOCKCHAINS: Blockchain[] = [
    { name: 'Ethereum Mainnet', url: 'etherscan.io', chainId: 1 },
    { name: 'Sepolia Testnet', url: 'sepolia.etherscan.io', chainId: 11155111 },
    { name: 'Holesky Testnet', url: 'holesky.etherscan.io', chainId: 17000 },
    { name: 'Hoodi Testnet', url: 'hoodi.etherscan.io', chainId: 560048 },
    { name: 'Abstract Mainnet', url: 'abstract.etherscan.io', chainId: 2741 },
    { name: 'Abstract Sepolia Testnet', url: 'abstract-sepolia.etherscan.io', chainId: 11124 },
    { name: 'ApeChain Curtis Testnet', url: 'apechain-curtis.etherscan.io', chainId: 33111 },
    { name: 'ApeChain Mainnet', url: 'apechain.etherscan.io', chainId: 33139 },
    { name: 'Arbitrum Nova Mainnet', url: 'nova.arbiscan.io', chainId: 42170 },
    { name: 'Arbitrum One Mainnet', url: 'arbiscan.io', chainId: 42161 },
    { name: 'Arbitrum Sepolia Testnet', url: 'sepolia-arbiscan.io', chainId: 421614 },
    { name: 'Avalanche C-Chain', url: 'snowtrace.io', chainId: 43114 },
    { name: 'Avalanche Fuji Testnet', url: 'testnet.snowtrace.io', chainId: 43113 },
    { name: 'Base Mainnet', url: 'basescan.org', chainId: 8453 },
    { name: 'Base Sepolia Testnet', url: 'sepolia.basescan.org', chainId: 84532 },
    { name: 'Berachain Bepolia Testnet', url: 'berachain-bepolia.etherscan.io', chainId: 80069 },
    { name: 'Berachain Mainnet', url: 'berachain.etherscan.io', chainId: 80094 },
    { name: 'BitTorrent Chain Mainnet', url: 'bttcscan.com', chainId: 199 },
    { name: 'BitTorrent Chain Testnet', url: 'testnet.bttcscan.com', chainId: 1029 },
    { name: 'Blast Mainnet', url: 'blastscan.io', chainId: 81457 },
    { name: 'Blast Sepolia Testnet', url: 'sepolia.blastscan.io', chainId: 168587773 },
    { name: 'BNB Smart Chain Mainnet', url: 'bscscan.com', chainId: 56 },
    { name: 'BNB Smart Chain Testnet', url: 'testnet.bscscan.com', chainId: 97 },
    { name: 'Celo Mainnet', url: 'celoscan.io', chainId: 42220 },
    { name: 'Celo Sepolia Testnet', url: 'sepolia.celoscan.io', chainId: 11142220 },
    { name: 'Fraxtal Mainnet', url: 'fraxscan.com', chainId: 252 },
    { name: 'Fraxtal Hoodi Testnet', url: 'hoodi.fraxscan.com', chainId: 2523 },
    { name: 'Gnosis', url: 'gnosisscan.io', chainId: 100 },
    { name: 'HyperEVM Mainnet', url: 'hyperevm.etherscan.io', chainId: 999 },
    { name: 'HyperEVM Mainnet', url: 'hyperevmscan.io', chainId: 999 },
    { name: 'Katana Bokuto', url: 'katana-bokuto.etherscan.io', chainId: 737373 },
    { name: 'Katana Mainnet', url: 'katana.etherscan.io', chainId: 747474 },
    { name: 'Linea Mainnet', url: 'lineascan.build', chainId: 59144 },
    { name: 'Linea Sepolia Testnet', url: 'sepolia.lineascan.build', chainId: 59141 },
    { name: 'Mantle Mainnet', url: 'mantlescan.io', chainId: 5000 },
    { name: 'Mantle Sepolia Testnet', url: 'sepolia.mantlescan.io', chainId: 5003 },
    { name: 'Memecore Testnet', url: 'memecore-testnet.etherscan.io', chainId: 43521 },
    { name: 'Monad Testnet', url: 'monad-testnet.etherscan.io', chainId: 10143 },
    { name: 'Moonbase Alpha Testnet', url: 'moonbase.moonscan.io', chainId: 1287 },
    { name: 'Moonbeam Mainnet', url: 'moonscan.io', chainId: 1284 },
    { name: 'Moonriver Mainnet', url: 'moonriver.moonscan.io', chainId: 1285 },
    { name: 'OP Mainnet', url: 'optimistic.etherscan.io', chainId: 10 },
    { name: 'OP Sepolia Testnet', url: 'sepolia-optimistic.etherscan.io', chainId: 11155420 },
    { name: 'opBNB Mainnet', url: 'opbnb.bscscan.com', chainId: 204 },
    { name: 'opBNB Testnet', url: 'opbnb-testnet.bscscan.com', chainId: 5611 },
    { name: 'Polygon Amoy Testnet', url: 'amoy.polygonscan.com', chainId: 80002 },
    { name: 'Polygon Mainnet', url: 'polygonscan.com', chainId: 137 },
    { name: 'Scroll Mainnet', url: 'scrollscan.com', chainId: 534352 },
    { name: 'Scroll Sepolia Testnet', url: 'sepolia.scrollscan.com', chainId: 534351 },
    { name: 'Sei Mainnet', url: 'seitrace.com', chainId: 1329 },
    { name: 'Sei Testnet', url: 'testnet.seitrace.com', chainId: 1328 },
    { name: 'Sonic Mainnet', url: 'sonicscan.org', chainId: 146 },
    { name: 'Sonic Testnet', url: 'testnet.sonicscan.org', chainId: 14601 },
    { name: 'Sophon Mainnet', url: 'sophon.etherscan.io', chainId: 50104 },
    { name: 'Sophon Sepolia Testnet', url: 'sepolia-sophon.etherscan.io', chainId: 531050104 },
    { name: 'Swellchain Mainnet', url: 'swellchain.etherscan.io', chainId: 1923 },
    { name: 'Swellchain Testnet', url: 'testnet.swellchain.etherscan.io', chainId: 1924 },
    { name: 'Taiko Hoodi', url: 'taiko-hoodi.etherscan.io', chainId: 167013 },
    { name: 'Taiko Mainnet', url: 'taikoscan.io', chainId: 167000 },
    { name: 'Unichain Mainnet', url: 'unichain.etherscan.io', chainId: 130 },
    { name: 'Unichain Sepolia Testnet', url: 'sepolia-unichain.etherscan.io', chainId: 1301 },
    { name: 'World Mainnet', url: 'world.etherscan.io', chainId: 480 },
    { name: 'World Sepolia Testnet', url: 'sepolia-world.etherscan.io', chainId: 4801 },
    { name: 'XDC Apothem Testnet', url: 'apothem.xdcscan.com', chainId: 51 },
    { name: 'XDC Mainnet', url: 'xdcscan.com', chainId: 50 },
    { name: 'zkSync Mainnet', url: 'explorer.zksync.io', chainId: 324 },
    { name: 'zkSync Sepolia Testnet', url: 'sepolia.explorer.zksync.io', chainId: 300 },
];

// Keep old exports for backward compatibility with React app if needed
export const MOCK_CONTRACT_SOURCE = `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title MyToken
 * @dev A simple ERC20 token with minting restricted to the owner.
 */
contract MyToken is ERC20, Ownable {
    /**
     * @dev Sets the initial state of the contract.
     * The deployer is set as the owner.
     * The token is named "MyToken" with the symbol "MTK".
     */
    constructor(address initialOwner) ERC20("MyToken", "MTK") Ownable(initialOwner) {}

    /**
     * @dev Creates new tokens and assigns them to an account.
     * Can only be called by the owner.
     * @param to The address that will receive the minted tokens.
     * @param amount The amount of tokens to mint.
     */
    function mint(address to, uint256 amount) public onlyOwner {
        _mint(to, amount);
    }
}
`;

export const MOCK_DEPENDENCIES = [
    { path: '@openzeppelin/contracts/token/ERC20/ERC20.sol' },
    { path: '@openzeppelin/contracts/access/Ownable.sol' }
];
