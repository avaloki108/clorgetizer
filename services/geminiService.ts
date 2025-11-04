import { GoogleGenAI } from "@google/genai";

/**
 * Analyzes the provided Solidity source code using the Gemini API.
 * @param sourceCode The Solidity contract source code as a string.
 * @returns A string containing Gemini's analysis of the contract.
 */
export const analyzeContract = async (sourceCode: string): Promise<string> => {
  // Return a mock response if the API key is not available in the environment.
  // This allows the UI to function for demonstration purposes without a real API key.
  if (!process.env.API_KEY) {
    console.warn("API_KEY environment variable not set. Returning mock Gemini analysis.");
    return new Promise(resolve => {
        setTimeout(() => {
             resolve("This is a mock analysis. The contract defines a standard ERC20 token called 'MyToken' (MTK). It uses OpenZeppelin's secure base contracts for the token implementation and ownership control. The owner of the contract has the exclusive ability to mint new tokens.");
        }, 1000);
    });
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `You are an expert blockchain developer. Briefly explain what this Solidity contract does in a short, easy-to-understand paragraph. Focus on its main purpose and functions. Do not include any preamble like "This contract is..." or "Here's an analysis...".

      Contract Code:
      \`\`\`solidity
      ${sourceCode}
      \`\`\`
      `,
    });

    return response.text;
  } catch (error) {
    console.error("Error analyzing contract with Gemini:", error);
    // Provide a user-friendly error message
    if (error instanceof Error && error.message.includes('API key not valid')) {
        return "Error: The provided API key is not valid. Please check your configuration.";
    }
    return "Error: Could not analyze the contract. Please check the console for more details.";
  }
};
