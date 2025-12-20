const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const heuristics = [
  {
    test: /ERC20|IERC20/i,
    message: 'Implements ERC20 token behavior (transfer, allowance, and metadata helpers).',
  },
  {
    test: /Ownable|onlyOwner/i,
    message: 'Ownership gating detected; privileged actions restricted to the deployer/owner.',
  },
  {
    test: /AccessControl|hasRole|grantRole/i,
    message: 'Role-based access control hooks found for fine-grained permissions.',
  },
  {
    test: /Pausable|whenNotPaused|whenPaused/i,
    message: 'Pause switches present to allow emergency halts.',
  },
  {
    test: /ReentrancyGuard|nonReentrant/i,
    message: 'Reentrancy protections applied around sensitive external calls.',
  },
  {
    test: /UUPSUpgradeable|Initializable/i,
    message: 'Upgradeable pattern hints (UUPS/Initializable modifiers).',
  },
  {
    test: /function\s+mint\s*\(/i,
    message: 'Custom mint function allows token supply expansion.',
  },
  {
    test: /function\s+burn\s*\(/i,
    message: 'Burn routine allows token holders to destroy supply.',
  },
  {
    test: /@openzeppelin\//i,
    message: 'Depends on OpenZeppelin libraries for audited building blocks.',
  },
];

const figureOutContractName = (source: string): string => {
  const match = source.match(/contract\s+([A-Za-z0-9_]+)/);
  return match ? match[1] : 'the contract';
};

const describePurpose = (source: string): string => {
  const lowered = source.toLowerCase();
  if (/erc20/i.test(source)) return 'an ERC20 token implementation geared toward fungible assets';
  if (/erc721|erc1155/i.test(source)) return 'an NFT-style token implementation';
  if (lowered.includes('vault')) return 'a vault-like component that manages pooled funds or custody';
  if (lowered.includes('router')) return 'a routing/coordination contract';
  if (lowered.includes('governor') || lowered.includes('timelock')) return 'a governance control module';
  return 'a Solidity module with custom business logic';
};

const detectHighlights = (source: string): string[] => {
  const highlights = heuristics.filter(rule => rule.test.test(source)).map(rule => `- ${rule.message}`);
  const events = source.match(/event\s+[A-Za-z0-9_]+/g) ?? [];
  if (events.length > 0) {
    highlights.push(`- Emits ${events.length} event${events.length === 1 ? '' : 's'} for on-chain monitoring.`);
  }

  const modifiers = source.match(/modifier\s+([A-Za-z0-9_]+)/g) ?? [];
  if (modifiers.length > 0) {
    highlights.push(`- Declares ${modifiers.length} custom modifier${modifiers.length === 1 ? '' : 's'} for reusable checks.`);
  }

  if (/require\s*\(/i.test(source)) {
    highlights.push('- Leans on require/assert statements for parameter and state validation.');
  }

  return highlights.length > 0 ? highlights : ['- No obvious guardrails detected beyond basic Solidity checks.'];
};

/**
 * Produces an offline contract summary using lightweight heuristics.
 * Provides deterministic output so the UI stays functional without external AI providers.
 */
export const analyzeContract = async (sourceCode: string): Promise<string> => {
  await sleep(600);

  const contractName = figureOutContractName(sourceCode);
  const purpose = describePurpose(sourceCode);
  const totalFunctions = (sourceCode.match(/function\s+[A-Za-z0-9_]+\s*\(/g) ?? []).length;
  const linesOfCode = sourceCode.split(/\r?\n/).length;

  const overview = [
    `${contractName} looks like ${purpose}.`,
    `Rough size: ~${linesOfCode} lines with ${totalFunctions} function${totalFunctions === 1 ? '' : 's'} declared.`,
  ];

  const highlights = detectHighlights(sourceCode);

  return [
    overview.join(' '),
    '',
    'Key observations:',
    ...highlights,
  ].join('\n');
};
