import React, { useState, useRef, useEffect } from 'react';
import { analyzeContract } from './services/geminiService';
import { MOCK_CONTRACT_SOURCE, MOCK_DEPENDENCIES, BLOCKCHAINS } from './constants';
import { PlayIcon, RefreshIcon, CopyIcon, CheckIcon } from './components/icons';

type OutputLineType = 'command' | 'info' | 'code' | 'success' | 'error' | 'gemini';

interface OutputLine {
  id: number;
  type: OutputLineType;
  text: string;
}

const App: React.FC = () => {
  const [blockchain, setBlockchain] = useState(BLOCKCHAINS[0].url);
  const [address, setAddress] = useState('0x9df9982b320bbef6930289e325b08be52b0da8bb');
  const [outputLines, setOutputLines] = useState<OutputLine[]>([]);
  const [status, setStatus] = useState<'idle' | 'running' | 'done' | 'error'>('idle');
  const [isCopied, setIsCopied] = useState(false);
  const outputEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    outputEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [outputLines]);

  const addLine = (type: OutputLineType, text: string, delay: number = 250): Promise<void> => {
    return new Promise(resolve => {
      setTimeout(() => {
        setOutputLines(prev => [...prev, { id: prev.length, type, text }]);
        resolve();
      }, delay);
    });
  };

  const handleRun = async () => {
    if (status === 'running' || !blockchain || !address) return;

    setStatus('running');
    setOutputLines([]);
    setIsCopied(false);

    try {
      const fullUrl = `https://${blockchain}/address/${address}`;
      const contractName = "MyToken"; // In a real tool, this would be parsed
      const projectPath = `./contract-audit/${contractName}`;

      await addLine('command', `$ audit-contract --url ${fullUrl}`);
      await addLine('info', `Connecting to ${blockchain}...`);
      await addLine('info', `Fetching source code for address ${address}...`);
      await addLine('success', `Successfully fetched source code.`);
      
      await addLine('info', `\nCreating local project directory: ${projectPath}`);
      await addLine('success', `Directory created.`);
      
      await addLine('info', `Saving main contract to ${projectPath}/${contractName}.sol...`);
      await addLine('code', MOCK_CONTRACT_SOURCE);

      await addLine('info', '\nResolving dependencies from source code...');
      for (const dep of MOCK_DEPENDENCIES) {
          await addLine('info', `Found dependency: ${dep.path}`, 50);
      }
      
      await addLine('info', '\nFetching dependencies from npm...');
      await addLine('success', 'Downloaded @openzeppelin/contracts@5.0.2');

      for (const dep of MOCK_DEPENDENCIES) {
          await addLine('success', `Saved to: ${projectPath}/lib/${dep.path}`, 100);
      }
      
      await addLine('info', `\nCompiling contract from local project...`);
      await addLine('command', `$ solc ${projectPath}/${contractName}.sol --include-path ${projectPath}/lib/`);
      await addLine('success', 'Compilation successful. No warnings.');
      await addLine('success', `\nProject saved locally at ${projectPath}. Ready for audit.`);
      
      await addLine('gemini', '\nAnalyzing contract with Gemini...');
      const analysis = await analyzeContract(MOCK_CONTRACT_SOURCE);
      await addLine('gemini', `Gemini Analysis: ${analysis}`);
      
      setStatus('done');
    } catch (e) {
      const error = e instanceof Error ? e.message : 'An unknown error occurred.';
      await addLine('error', `\nError: ${error}`);
      setStatus('error');
    }
  };

  const handleReset = () => {
    setOutputLines([]);
    setStatus('idle');
    setIsCopied(false);
  };
  
  const handleCopy = () => {
    navigator.clipboard.writeText(MOCK_CONTRACT_SOURCE);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };
  
  const renderOutputLine = (line: OutputLine) => {
    switch (line.type) {
      case 'command':
        return <p className="text-cyan-400">{line.text}</p>;
      case 'info':
        return <p className="text-gray-400 whitespace-pre-wrap">{line.text}</p>;
      case 'success':
        return <p className="text-green-400 whitespace-pre-wrap">{line.text}</p>;
      case 'error':
        return <p className="text-red-500">{line.text}</p>;
      case 'gemini':
         return <p className="text-purple-400 whitespace-pre-wrap">{line.text}</p>;
      case 'code':
        return (
          <div className="relative border border-gray-700 rounded-md bg-gray-900/50 my-2">
            <button
              onClick={handleCopy}
              className="absolute top-2 right-2 p-1.5 bg-gray-700 hover:bg-gray-600 rounded-md text-gray-300 transition-colors"
              aria-label="Copy code"
            >
              {isCopied ? <CheckIcon /> : <CopyIcon />}
            </button>
            <pre className="p-4 text-sm text-yellow-200 overflow-x-auto">
              <code>{line.text}</code>
            </pre>
          </div>
        );
      default:
        return <p className="text-gray-200">{line.text}</p>;
    }
  };


  return (
    <div className="min-h-screen bg-gray-900 text-gray-200 font-mono flex flex-col items-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-4xl mx-auto">
        <header className="text-center mb-6">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-cyan-400">
            Solidity Contract Toolchain Simulator
          </h1>
          <p className="text-gray-400 mt-2 text-sm max-w-2xl mx-auto">
            This tool simulates fetching a contract from a blockchain explorer, saving it to a local folder with all dependencies, and compiling it for a local audit.
          </p>
        </header>

        <div className="bg-black/50 border border-gray-700 rounded-lg shadow-2xl shadow-purple-500/10 overflow-hidden">
          <div className="bg-gray-800/50 h-10 flex items-center px-4 border-b border-gray-700">
            <div className="flex space-x-2">
              <div className="w-3 h-3 rounded-full bg-red-500"></div>
              <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
              <div className="w-3 h-3 rounded-full bg-green-500"></div>
            </div>
            <p className="text-center text-sm text-gray-400 flex-grow">bash</p>
          </div>

          <div className="p-4 flex flex-col sm:flex-row items-center flex-wrap gap-4 border-b border-gray-700/50 bg-gray-800/30">
            <div className="flex flex-col sm:flex-row gap-4 w-full items-center">
                <select 
                    value={blockchain}
                    onChange={(e) => setBlockchain(e.target.value)}
                    className="bg-gray-900 border border-gray-600 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 rounded-md px-3 py-2 text-gray-200 text-sm"
                    disabled={status === 'running'}
                >
                    {BLOCKCHAINS.map(b => <option key={b.url} value={b.url}>{b.name}</option>)}
                </select>
                <input
                  id="address"
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Enter contract address"
                  className="w-full bg-gray-900 border border-gray-600 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 rounded-md px-3 py-2 text-gray-200 text-sm flex-grow"
                  disabled={status === 'running'}
                />
            </div>
            <div className="flex gap-2 ml-auto">
              <button
                onClick={handleRun}
                disabled={status === 'running' || !address}
                className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 disabled:bg-gray-500 disabled:cursor-not-allowed transition-colors"
              >
                <PlayIcon />
                {status === 'running' ? 'Running...' : 'Run'}
              </button>
              <button
                onClick={handleReset}
                disabled={status === 'running'}
                className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 disabled:bg-gray-500 disabled:cursor-not-allowed transition-colors"
              >
                <RefreshIcon />
              </button>
            </div>
          </div>

          <div className="p-4 h-96 overflow-y-auto text-sm leading-relaxed">
            {outputLines.length > 0 ? (
              outputLines.map((line) => (
                <div key={line.id}>{renderOutputLine(line)}</div>
              ))
            ) : (
              <p className="text-gray-500">Output will appear here. Click 'Run' to start the audit preparation.</p>
            )}
            <div ref={outputEndRef} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
