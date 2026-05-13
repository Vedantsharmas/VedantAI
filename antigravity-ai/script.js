/**
 * AntiGravity AI - Production-Quality Finance Voice Assistant
 * Pure Vanilla JavaScript implementation
 */

import CONFIG from './config.js';

class AntiGravityAI {
    constructor() {
        this.orb = document.getElementById('orb');
        this.visualizer = document.getElementById('visualizer');
        this.overlay = document.getElementById('start-overlay');
        this.bars = document.querySelectorAll('.bar');
        this.langSelector = document.getElementById('lang-selector');

        this.recognition = null;
        this.synthesis = window.speechSynthesis;
        this.isListening = false;
        this.isSpeaking = false;
        this.isThinking = false;
        this.isRecognitionActive = false;
        this.networkErrorCount = 0;
        
        // Start with the default value from the selector
        this.currentLanguage = this.langSelector.value;
        this.speechQueue = [];
        
        // Full 15+ Language Support Map
        this.langMap = {
            'en': 'en-US',
            'hi': 'hi-IN',
            'gu': 'gu-IN',
            'es': 'es-ES',
            'fr': 'fr-FR',
            'de': 'de-DE',
            'it': 'it-IT',
            'pt': 'pt-PT',
            'ru': 'ru-RU',
            'zh': 'zh-CN',
            'ja': 'ja-JP',
            'ko': 'ko-KR',
            'ar': 'ar-SA',
            'tr': 'tr-TR',
            'bn': 'bn-IN',
            'it': 'it-IT',
            'nl': 'nl-NL',
            'sv': 'sv-SE',
            'pl': 'pl-PL'
        };

        this.init();
    }

    init() {
        this.overlay.addEventListener('click', () => this.startApp());
        this.orb.addEventListener('click', () => this.handleOrbClick());
        
        // Handle manual language selection
        this.langSelector.addEventListener('change', (e) => {
            this.currentLanguage = e.target.value;
            console.log("Language changed to:", this.currentLanguage);
            // Engine will pick up new language on next creation
        });
    }

    createRecognitionEngine() {
        // Clean up old instance if it exists
        if (this.recognition) {
            this.recognition.onstart = null;
            this.recognition.onresult = null;
            this.recognition.onerror = null;
            this.recognition.onend = null;
            try { this.recognition.stop(); } catch(e) {}
        }

        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            alert("Speech Recognition API not supported.");
            return null;
        }

        const rec = new SpeechRecognition();
        rec.continuous = false;
        rec.interimResults = false;
        rec.lang = this.currentLanguage;

        rec.onstart = () => {
            console.log("Recognition started (Fresh Engine)...");
            this.isRecognitionActive = true;
            this.setOrbState('listening');
        };

        rec.onresult = (event) => {
            const transcript = event.results[event.results.length - 1][0].transcript.trim();
            if (transcript) {
                this.lastTranscript = transcript;
                console.log("Captured:", transcript);
            }
        };

        rec.onerror = (event) => {
            console.error("Recognition error:", event.error);
            this.isRecognitionActive = false;
            if (event.error === 'network') {
                console.warn("Network error. Try clicking again.");
            }
            this.setOrbState('idle');
        };

        rec.onend = () => {
            console.log("Recognition ended.");
            this.isRecognitionActive = false;
            
            // If we have a transcript, process it automatically
            if (this.lastTranscript && !this.isThinking && !this.isSpeaking) {
                console.log("Processing captured transcript...");
                this.handleUserSpeech(this.lastTranscript);
                this.lastTranscript = ""; // Clear for next turn
            } else if (!this.isThinking && !this.isSpeaking) {
                this.setOrbState('idle');
            }
        };

        rec.onsoundstart = () => {
            if (this.isSpeaking) this.stopSpeaking();
        };

        return rec;
    }

    handleOrbClick() {
        // If AI is speaking, clicking the orb shuts it up
        if (this.isSpeaking) {
            this.stopSpeaking();
            return;
        }

        // If AI is thinking, do nothing
        if (this.isThinking) {
            return;
        }

        // If already listening, do nothing. Just wait for user to finish speaking.
        if (this.isRecognitionActive) {
            console.log("Already listening. Just speak and I will auto-detect when you stop.");
            return;
        }

        // Start listening
        console.log("Starting fresh recognition...");
        this.lastTranscript = "";
        this.isListening = true;
        
        this.recognition = this.createRecognitionEngine();
        if (this.recognition) {
            this.safeStartRecognition();
        }
    }

    safeStartRecognition() {
        if (!this.recognition || this.isRecognitionActive) return;
        try {
            this.recognition.start();
        } catch (e) {
            console.warn("Recognition start failed:", e);
        }
    }

    startApp() {
        this.overlay.style.display = 'none';
        this.isListening = true;
        this.recognition = this.createRecognitionEngine();
        this.safeStartRecognition();
        this.animateVisualizer();
    }

    setOrbState(state) {
        this.orb.className = `orb ${state}`;
        if (state === 'listening' || state === 'speaking') {
            this.visualizer.classList.add('active');
        } else {
            this.visualizer.classList.remove('active');
        }
    }

    animateVisualizer() {
        if (!this.visualizer.classList.contains('active')) {
            requestAnimationFrame(() => this.animateVisualizer());
            return;
        }

        this.bars.forEach(bar => {
            let height;
            if (this.orb.classList.contains('listening')) {
                height = Math.random() * 30 + 5;
            } else if (this.orb.classList.contains('speaking')) {
                height = Math.random() * 50 + 10;
            } else {
                height = 5;
            }
            bar.style.height = `${height}px`;
        });

        requestAnimationFrame(() => this.animateVisualizer());
    }

    async handleUserSpeech(text) {
        console.log("User said:", text);

        // Interruption check
        if (this.isSpeaking) {
            this.stopSpeaking();
        }

        this.setOrbState('thinking');
        this.isThinking = true;
        this.isListening = false;

        try {
            const response = await this.fetchGrokResponse(text);
            await this.speak(response);
        } catch (error) {
            console.error("API Error:", error);
            await this.speak("I am sorry, I am having trouble connecting to my financial database.");
        } finally {
            this.isThinking = false;
            this.isListening = false;
            this.setOrbState('idle');
        }
    }

    async fetchGrokResponse(userInput) {
        // OpenRouter often works without a proxy, but we'll keep it as a fallback if you hit CORS errors
        const targetUrl = CONFIG.API_URL;
        
        const langName = this.langSelector.options[this.langSelector.selectedIndex].text;

        const response = await fetch(targetUrl, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${CONFIG.API_KEY}`,
                'Content-Type': 'application/json',
                'HTTP-Referer': window.location.href, // Required by OpenRouter
                'X-Title': 'AntiGravity AI' // Required by OpenRouter
            },
            body: JSON.stringify({
                model: CONFIG.MODEL,
                messages: [
                    {
                        role: "system",
                        content: `You are AntiGravity AI, a multilingual finance-only AI voice assistant.
You ONLY answer finance-related questions.
Allowed topics: banking, investments, taxation, stock market, SIP, cryptocurrency, budgeting, insurance, loans, mutual funds, trading, business finance.
Reject all unrelated topics politely.

IMPORTANT: The user has explicitly selected to speak and listen in: ${langName}. 
You MUST respond entirely in this language, regardless of any small errors in the transcript.
Do not include any language tags or code blocks. Just reply with conversational, voice-friendly text.`
                    },
                    {
                        role: "user",
                        content: userInput
                    }
                ]
            })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            console.error("OpenRouter Error Data:", errorData);
            throw new Error(`API Error: ${response.statusText}`);
        }
        
        const data = await response.json();
        
        if (data.choices && data.choices[0].message) {
            return data.choices[0].message.content;
        }
        
        throw new Error("Unexpected API response format");
    }

    async speak(text) {
        return new Promise((resolve) => {
            this.isSpeaking = true;
            this.isThinking = false;
            this.setOrbState('speaking');

            // Cancel any current speech
            this.synthesis.cancel();

            const detectedLang = this.currentLanguage;
            
            // Remove markdown formatting like **, *, #, _, ` so it isn't spoken aloud
            const cleanText = text.replace(/[*#_`~]+/g, '').trim();
            
            const utterance = new SpeechSynthesisUtterance(cleanText);
            utterance.lang = detectedLang;

            // Advanced Voice Selection for Natural Accents
            const voices = this.synthesis.getVoices();
            let preferredVoice = null;
            const langPrefix = detectedLang.split('-')[0];
            
            // 1. Try exact match (e.g., hi-IN)
            preferredVoice = voices.find(v => v.lang === detectedLang);
            
            // 2. Try prefix match (e.g., hi)
            if (!preferredVoice) {
                preferredVoice = voices.find(v => v.lang.startsWith(langPrefix));
            }
            
            // 3. Regional Fallback: If Gujarati/Bengali lacks a voice, use an Indian English voice for a natural accent.
            if (!preferredVoice && detectedLang.endsWith('-IN')) {
                preferredVoice = voices.find(v => v.lang === 'en-IN' || v.name.includes('India') || v.name.includes('Heera') || v.name.includes('Ravi'));
            }

            if (preferredVoice) {
                utterance.voice = preferredVoice;
            }

            utterance.pitch = 1.0;
            utterance.rate = 1.0;

            utterance.onend = () => {
                this.isSpeaking = false;
                this.setOrbState('idle');
                resolve();
            };

            utterance.onerror = (e) => {
                console.error("Speech Synthesis Error:", e);
                this.isSpeaking = false;
                this.setOrbState('idle');
                resolve();
            };

            this.synthesis.speak(utterance);
        });
    }

    stopSpeaking() {
        this.synthesis.cancel();
        this.isSpeaking = false;
        this.setOrbState('idle');
    }

    resumeListening() {
        // This is now manual, so we just reset state
        this.isThinking = false;
        this.isSpeaking = false;
        this.isListening = false;
        this.setOrbState('idle');
    }
}

// Ensure voices are loaded
window.speechSynthesis.onvoiceschanged = () => {
    window.speechSynthesis.getVoices();
};

// Start the application
window.addEventListener('DOMContentLoaded', () => {
    new AntiGravityAI();
});
