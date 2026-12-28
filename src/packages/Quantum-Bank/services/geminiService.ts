
import { GoogleGenAI } from "@google/genai";
import { getCurrentUserFinancialDataSummary } from './dataService';
import type { User } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  // This is a fallback for development.
  console.warn("API_KEY is not set. Using a placeholder. AI features will use mocked logic.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY || 'placeholder-api-key' });

export const getGeminiResponse = async (prompt: string, user: User): Promise<string> => {
    
    // Always fetch the latest financial data for context
    const financialContext = await getCurrentUserFinancialDataSummary(user.username);
    
    const lowerCasePrompt = prompt.toLowerCase();
    
    // Enhanced local logic that uses real data
    if (lowerCasePrompt.includes('balance')) {
        return `Your total account balance is $${financialContext.totalBalance.toFixed(2)}. This is spread across ${financialContext.accountCount} accounts. Would you like a detailed breakdown?`;
    }
    if (lowerCasePrompt.includes('spending') && (lowerCasePrompt.includes('last month') || lowerCasePrompt.includes('monthly'))) {
        const topCategory = financialContext.topSpendingCategory;
        return `Last month, your total spending was $${financialContext.monthlySpending.toFixed(2)}. Your largest spending category was '${topCategory.category}' with a total of $${topCategory.amount.toFixed(2)}.`;
    }
    if (lowerCasePrompt.includes('investment') || lowerCasePrompt.includes('portfolio')) {
        return `Your investment accounts currently have a combined value of $${financialContext.investmentValue.toFixed(2)}. Your portfolio is showing a positive trend this quarter.`;
    }
    if (lowerCasePrompt.includes('budget')) {
        const overBudget = financialContext.budgets.find(b => b.spent > b.limit);
        if (overBudget) {
            return `You are currently over budget in the '${overBudget.category}' category by $${(overBudget.spent - overBudget.limit).toFixed(2)}. Would you like some tips on how to manage this?`;
        }
        return "You are currently on track with all your budgets this month. Great job! Keep it up.";
    }
     if (lowerCasePrompt.includes('credit score')) {
        // This remains a static mock as we don't store this data
        return "Your latest credit score is 780, which is considered 'Excellent'. Keep up the great work with on-time payments!";
    }

    // Fallback to Gemini API if no local keyword is matched
    if (!API_KEY) {
        return "The AI assistant is currently in a limited mode. I can answer basic questions about your balance, spending, budget, or investments based on your current data.";
    }

    try {
        const fullPrompt = `
You are a helpful and professional financial assistant for a platform called Quantum Bank.
Your user's current financial context is as follows:
- Total Balance: $${financialContext.totalBalance.toFixed(2)}
- Number of Accounts: ${financialContext.accountCount}
- Total Monthly Spending: $${financialContext.monthlySpending.toFixed(2)}
- Top Spending Category: ${financialContext.topSpendingCategory.category} ($${financialContext.topSpendingCategory.amount.toFixed(2)})
- Budget Status: ${financialContext.budgets.map(b => `${b.category}: $${b.spent.toFixed(2)} spent of $${b.limit.toFixed(2)}`).join(', ')}

Based on this context, answer the following user prompt concisely: "${prompt}"
        `;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: fullPrompt,
        });
        
        return response.text;
    } catch (error) {
        console.error("Error getting response from Gemini:", error);
        return "Sorry, I encountered an error while processing your request. Please try again later.";
    }
};