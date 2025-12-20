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

export interface Blockchain {
  name: string;
  url: string;
}

export const BLOCKCHAINS: Blockchain[] = [
    { name: 'Base', url: 'basescan.org' },
    { name: 'Ethereum', url: 'etherscan.io' },
    { name: 'Polygon', url: 'polygonscan.com' },
    { name: 'HyperEVM', url: 'hyperevmscan.io' },
    { name: 'Arbitrum', url: 'arbiscan.io' },
    { name: 'Optimism', url: 'optimistic.etherscan.io' },
    { name: 'Avalanche', url: 'snowtrace.io' },
];
