# Clorgetizer

A command-line tool to clone and organize smart contracts from blockchain explorers. Fetch verified contract source code, resolve dependencies, and compile contracts for local auditing.

## Features

- 🔍 Fetch contract source code from major blockchain explorers (Ethereum, Base, Polygon, Arbitrum, Optimism, Avalanche)
- 📁 Organize contracts into structured directories
- 📦 Automatically resolve and download npm dependencies (OpenZeppelin, Chainlink, etc.)
- 🔨 Compile contracts using Solidity compiler
- 🎯 Support for multi-file contracts and complex dependency structures

## Installation

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Local Development

```bash
# Clone the repository
git clone <repository-url>
cd clorgetizer

# Install dependencies
npm install

# Build the project
npm run build

# Link globally for CLI usage
npm link
```

### Global Installation

```bash
npm install -g clorgetizer
```

## Usage

### Basic Usage

```bash
# Single contract URL
clorgetizer <contract-url>

# Or process multiple contracts from a file
clorgetizer <file-path>
```

### Examples

```bash
# Fetch a single contract from Base
clorgetizer https://basescan.org/address/0x9df9982b320bbef6930289e325b08be52b0da8bb

# Fetch and compile a single contract
clorgetizer https://basescan.org/address/0x9df9982b320bbef6930289e325b08be52b0da8bb --compile

# Process multiple contracts from a file
clorgetizer list-of-contracts.txt --compile --output ~/web3/votre

# Specify output directory
clorgetizer https://etherscan.io/address/0x... --output ./my-contracts

# Skip dependency fetching
clorgetizer https://basescan.org/address/0x... --no-deps

# Process file without compilation
clorgetizer contracts.txt --output ./contracts
```

### File Format

When using a file, it should contain one contract URL per line. The tool automatically extracts URLs and ignores non-URL lines:

```
https://basescan.org/address/0x9df9982b320bbef6930289e325b08be52b0da8bb
ConfigHub
https://basescan.org/address/0x7ef9ed1911bcdd8f342c1a1b5473a26e7810ac74
ChainlinkOracle
https://basescan.org/address/0x3df6b4d330efe788f39cafae8633187187dcb1a6
```

The tool will process all valid URLs found in the file and provide a summary at the end.

### Options

- `-o, --output <dir>` - Output directory (default: `./contracts`)
- `-c, --compile` - Compile the contract after fetching
- `--no-deps` - Skip fetching npm dependencies

### Supported Blockchains

The tool uses **Etherscan API v2** which supports 70+ blockchains, including:

**Mainnets:**
- Ethereum, Base, Polygon, Arbitrum One, Optimism, Avalanche, BNB Smart Chain
- Blast, Linea, Mantle, Scroll, zkSync, Taiko, and many more

**Testnets:**
- Sepolia, Holesky, Base Sepolia, Polygon Amoy, Arbitrum Sepolia, and more

**Full list:** The tool supports all blockchains available through Etherscan API v2. Simply provide the contract URL from any supported explorer.

## API Keys

The tool comes with a default API key configured. For higher rate limits or production use, you can set your own API key via environment variables:

```bash
export ETHERSCAN_API_KEY=your_api_key_here
export BLOCKCHAIN_API_KEY=your_api_key_here
```

The tool will use the environment variable if set, otherwise it will use the default key.

Get your own API key from [Etherscan](https://etherscan.io/apis) - one key works for all supported chains via API v2.

## Output Structure

The tool creates a structured directory:

```
contracts/
└── ContractName/
    ├── contracts/
    │   └── ContractName.sol
    ├── lib/
    │   └── node_modules/
    │       └── @openzeppelin/
    ├── package.json
    └── hardhat.config.js
```

## Compilation

The tool supports compilation using the Solidity compiler (`solc`). Install it with:

```bash
# Option 1: Global installation
npm install -g solc

# Option 2: Use npx (no installation needed)
# The tool will automatically use npx solc if available
```

Alternatively, you can use Hardhat:

```bash
cd contracts/ContractName
npm install --save-dev hardhat @nomicfoundation/hardhat-toolbox
npx hardhat compile
```

## Development

```bash
# Build TypeScript
npm run build

# Watch mode
npm run dev

# Run CLI locally
npm start <contract-url>
```

## Troubleshooting

### "Contract source code not verified"
- The contract must be verified on the blockchain explorer
- Only verified contracts have public source code

### "Solidity compiler not found"
- Install solc: `npm install -g solc`
- Or use npx: the tool will automatically try `npx solc`

### "Failed to fetch contract"
- Check your internet connection
- Verify the contract address is correct
- Some explorers may require API keys for rate limiting

## License

MIT
