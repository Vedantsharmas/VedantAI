// config.js - Configuration for AntiGravity AI

const CONFIG = {
    // Replace with your actual Grok/OpenRouter API Key
    API_KEY: 'YOUR_OPENROUTER_API_KEY_HERE',
    
    // OpenRouter API Endpoint
    API_URL: 'https://openrouter.ai/api/v1/chat/completions',
    
    // AI Model
    MODEL: 'inclusionai/ring-2.6-1t:free',
    
    // App Constants
    FINANCE_KEYWORDS: [
        'finance', 'investment', 'money', 'stock', 'crypto', 'tax', 'loan', 
        'insurance', 'sip', 'mutual fund', 'bank', 'trading', 'budget',
        'portfolio', 'wealth', 'savings', 'interest', 'dividend', 'market',
        'equity', 'bond', 'commodity', 'derivative', 'inflation', 'gdp',
        'economy', 'startup', 'debt', 'credit', 'debit', 'wallet', 'payment',
        'revenue', 'profit', 'loss', 'accounting', 'fintech', 'pension',
        'mortgage', 'asset', 'liability', 'capital', 'broker', 'etf', 'nifty',
        'sensex', 'bitcoin', 'ethereum', 'dividend', 'yield', 'bull', 'bear'
    ]
};

export default CONFIG;
