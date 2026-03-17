import React, { useState, useRef } from 'react';
import { Mic, Check, Loader2, Play, Square, MessageSquare, Sparkles } from 'lucide-react';
import clsx from 'clsx';
import toast from 'react-hot-toast';
import { Modal } from '../ui/Modal';

interface VoiceInputProps {
    onTransactionCreated?: (transaction: any) => void;
}

const SAMPLE_PHRASES = [
    { text: 'Add expense 500 for groceries today', type: 'expense', bg: 'bg-danger-50 dark:bg-danger-900/20 border-danger-200/60 dark:border-danger-500/20' },
    { text: 'I spent 1200 on electricity bill yesterday', type: 'expense', bg: 'bg-danger-50 dark:bg-danger-900/20 border-danger-200/60 dark:border-danger-500/20' },
    { text: 'Add income 50000 salary this month', type: 'income', bg: 'bg-success-50 dark:bg-success-900/20 border-success-200/60 dark:border-success-500/20' },
    { text: 'Paid 800 for Netflix subscription', type: 'expense', bg: 'bg-danger-50 dark:bg-danger-900/20 border-danger-200/60 dark:border-danger-500/20' },
    { text: 'Received 10000 from freelance project', type: 'income', bg: 'bg-success-50 dark:bg-success-900/20 border-success-200/60 dark:border-success-500/20' },
];

const CATEGORIES = [
    'Food', 'Groceries', 'Transportation', 'Fuel', 'Rent', 'Utilities',
    'Internet', 'Entertainment', 'Shopping', 'Health', 'Insurance',
    'Education', 'Investments', 'Savings', 'Subscriptions', 'Travel',
    'Gifts', 'Personal Care', 'Bills', 'Salary', 'Other'
];

export const VoiceInput: React.FC<VoiceInputProps> = ({ onTransactionCreated }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [liveTranscript, setLiveTranscript] = useState('');
    const [confidence, setConfidence] = useState(0);
    const [detectedData, setDetectedData] = useState<any>(null);

    const recognitionRef = useRef<any>(null);
    // Ref to avoid React closure stale-value bug in speech recognition callbacks
    const latestTranscriptRef = useRef('');

    const startListening = () => {
        if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
            toast.error('Speech recognition not supported. Please use Chrome or Edge.');
            return;
        }

        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = false;
        recognitionRef.current.interimResults = true;
        recognitionRef.current.lang = 'en-IN';

        latestTranscriptRef.current = '';
        setLiveTranscript('');
        setIsListening(true);

        recognitionRef.current.onresult = (event: any) => {
            let interim = '';
            let final = '';
            for (let i = event.resultIndex; i < event.results.length; ++i) {
                if (event.results[i].isFinal) {
                    final += event.results[i][0].transcript;
                } else {
                    interim += event.results[i][0].transcript;
                }
            }
            const text = final || interim;
            latestTranscriptRef.current = text; // always write to ref
            setLiveTranscript(text);
        };

        recognitionRef.current.onerror = (event: any) => {
            setIsListening(false);
            if (event.error !== 'aborted') {
                toast.error('Microphone error: ' + event.error);
            }
        };

        recognitionRef.current.onend = () => {
            setIsListening(false);
            // Read from ref, not state — avoids stale closure
            const text = latestTranscriptRef.current.trim();
            if (text) {
                processVoice(text);
            }
        };

        recognitionRef.current.start();
    };

    const stopListening = () => {
        if (recognitionRef.current) recognitionRef.current.stop();
    };

    const processVoice = async (text: string) => {
        setIsProcessing(true);
        try {
            const { default: apiClient } = await import('../../utils/apiClient');
            const response = await apiClient.post('/ml/voice', { transcript: text });
            const aiData = response.data.data;

            if (!aiData || !aiData.amount) {
                toast.error('Could not extract a transaction. Say something like "spent 500 on groceries today".');
                setIsProcessing(false);
                return;
            }

            setDetectedData({
                description: aiData.description || text,
                amount: aiData.amount || 0,
                category: aiData.category || 'Other',
                type: aiData.type || 'expense',
                date: aiData.date || new Date().toISOString().split('T')[0],
                confidence: aiData.confidence || 0.9,
            });
            setConfidence(aiData.confidence || 0.9);
        } catch (error: any) {
            console.error('Voice processing error:', error);
            toast.error('AI could not process voice. Please try again.');
        } finally {
            setIsProcessing(false);
        }
    };

    const handleConfirm = () => {
        if (!detectedData) return;
        onTransactionCreated?.({ ...detectedData, source: 'voice' });
        setIsOpen(false);
        setLiveTranscript('');
        setDetectedData(null);
        latestTranscriptRef.current = '';
    };

    const handleClose = () => {
        setIsOpen(false);
        setDetectedData(null);
        setLiveTranscript('');
        latestTranscriptRef.current = '';
        if (recognitionRef.current) recognitionRef.current.abort();
        setIsListening(false);
        setIsProcessing(false);
    };

    return (
        <>
            {/* Floating mic button */}
            <button
                onClick={() => setIsOpen(true)}
                className={clsx(
                    'fixed bottom-8 right-8 z-40 w-14 h-14 rounded-full bg-brand-600 text-white shadow-elevated flex items-center justify-center transition-all duration-300 hover:bg-brand-700 hover:scale-110 active:scale-95',
                    isOpen && 'translate-y-24 opacity-0 pointer-events-none'
                )}
                title="Add transaction by voice"
            >
                <Mic className="w-6 h-6" />
            </button>

            <Modal isOpen={isOpen} onClose={handleClose} title="🎙️ Voice Transaction" size="md">
                {/* Processing state — shown while Gemini parses */}
                {isProcessing ? (
                    <div className="flex flex-col items-center justify-center py-12 gap-4">
                        <Loader2 className="w-12 h-12 text-brand-600 animate-spin" />
                        <p className="font-bold text-[var(--color-text-primary)] text-lg">AI is parsing your voice…</p>
                        {liveTranscript && (
                            <p className="text-sm text-[var(--color-text-secondary)] italic max-w-xs text-center">"{liveTranscript}"</p>
                        )}
                    </div>
                ) : !detectedData ? (
                    /* Recording UI */
                    <div className="space-y-5">
                        <div className="flex flex-col items-center pt-2 pb-1">
                            <div className={clsx(
                                'w-24 h-24 rounded-full flex items-center justify-center text-white mb-4 transition-all duration-500 relative',
                                isListening
                                    ? 'bg-rose-500 shadow-[0_0_50px_rgba(244,63,94,0.5)]'
                                    : 'bg-gradient-to-br from-brand-500 to-brand-700 shadow-glow-brand'
                            )}>
                                {isListening && (
                                    <span className="absolute inset-0 rounded-full bg-rose-400 animate-ping opacity-40" />
                                )}
                                <Mic className={clsx('w-10 h-10 relative z-10', isListening && 'animate-bounce')} />
                            </div>
                            <h3 className="text-xl font-bold text-[var(--color-text-primary)]">
                                {isListening ? 'Listening… speak now' : 'Ready to record'}
                            </h3>
                            {isListening && (
                                <p className="text-sm italic font-medium text-brand-600 dark:text-brand-400 mt-2 text-center px-4 min-h-[2.5rem]">
                                    {liveTranscript ? `"${liveTranscript}"` : "Go ahead, I'm listening…"}
                                </p>
                            )}
                        </div>

                        {!isListening && (
                            <div className="rounded-2xl border border-[var(--color-border-primary)] bg-[var(--color-bg-secondary)] overflow-hidden">
                                <div className="flex items-center gap-2 px-4 py-3 border-b border-[var(--color-border-primary)] bg-[var(--color-bg-tertiary)]">
                                    <MessageSquare className="w-4 h-4 text-brand-500" />
                                    <p className="text-xs font-bold uppercase tracking-widest text-[var(--color-text-secondary)]">Try saying…</p>
                                </div>
                                <div className="p-3 space-y-2">
                                    {SAMPLE_PHRASES.map((phrase, i) => (
                                        <div key={i} className={clsx('flex items-start gap-2.5 p-3 rounded-xl border text-sm', phrase.bg)}>
                                            <span className={clsx(
                                                'text-[10px] font-bold uppercase px-2 py-0.5 rounded-md mt-0.5 flex-shrink-0',
                                                phrase.type === 'income'
                                                    ? 'bg-success-200/60 text-success-700 dark:bg-success-500/20 dark:text-success-300'
                                                    : 'bg-danger-200/60 text-danger-700 dark:bg-danger-500/20 dark:text-danger-300'
                                            )}>
                                                {phrase.type}
                                            </span>
                                            <span className="font-medium text-[var(--color-text-primary)]">"{phrase.text}"</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div className="flex justify-center pb-2">
                            {isListening ? (
                                <button
                                    onClick={stopListening}
                                    className="flex items-center gap-2 px-8 py-3.5 rounded-full bg-rose-500 hover:bg-rose-600 text-white font-bold shadow-lg transition-all"
                                >
                                    <Square className="w-5 h-5 fill-current" /> Stop Recording
                                </button>
                            ) : (
                                <button
                                    onClick={startListening}
                                    className="flex items-center gap-3 px-10 py-4 rounded-full bg-brand-600 hover:bg-brand-700 text-white font-bold text-lg shadow-glow-brand transition-all hover:scale-105 active:scale-95"
                                >
                                    <Play className="w-5 h-5 fill-current" /> Start Recording
                                </button>
                            )}
                        </div>
                    </div>
                ) : (
                    /* Transaction Preview — editable before saving */
                    <div className="space-y-5">
                        <div className="flex items-center gap-3 p-4 rounded-2xl bg-success-50 dark:bg-success-900/20 border border-success-200/60 dark:border-success-500/20">
                            <div className="w-10 h-10 rounded-full bg-success-100 dark:bg-success-500/20 flex items-center justify-center flex-shrink-0">
                                <Sparkles className="w-5 h-5 text-success-600" />
                            </div>
                            <div>
                                <h3 className="font-bold text-[var(--color-text-primary)]">Transaction Preview</h3>
                                <p className="text-xs font-semibold text-success-600 dark:text-success-400">
                                    AI Confidence: {(confidence * 100).toFixed(0)}% · Edit any field before saving
                                </p>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-1.5">Description</label>
                                <input
                                    type="text"
                                    value={detectedData.description}
                                    onChange={(e) => setDetectedData({ ...detectedData, description: e.target.value })}
                                    className="w-full bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] rounded-xl px-4 py-2.5 text-sm font-medium focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-1.5">Amount (₹)</label>
                                    <input
                                        type="number"
                                        value={detectedData.amount}
                                        onChange={(e) => setDetectedData({ ...detectedData, amount: parseFloat(e.target.value) || 0 })}
                                        className="w-full bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] rounded-xl px-4 py-2.5 text-base font-bold tabular-nums focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-1.5">Date</label>
                                    <input
                                        type="date"
                                        value={detectedData.date}
                                        onChange={(e) => setDetectedData({ ...detectedData, date: e.target.value })}
                                        className="w-full bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] rounded-xl px-4 py-2.5 text-sm font-medium focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-1.5">
                                    Category <span className="text-brand-500 normal-case font-normal">(AI suggested)</span>
                                </label>
                                <select
                                    value={detectedData.category}
                                    onChange={(e) => setDetectedData({ ...detectedData, category: e.target.value })}
                                    className="w-full bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] rounded-xl px-4 py-2.5 text-sm font-medium focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                                >
                                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-1.5">Type</label>
                                <div className="flex gap-3">
                                    {(['expense', 'income'] as const).map((t) => (
                                        <button
                                            key={t}
                                            type="button"
                                            onClick={() => setDetectedData({ ...detectedData, type: t })}
                                            className={clsx(
                                                'flex-1 py-2.5 rounded-xl text-sm font-bold border transition-all',
                                                detectedData.type === t
                                                    ? t === 'expense' ? 'bg-danger-500 text-white border-danger-500' : 'bg-success-500 text-white border-success-500'
                                                    : 'bg-[var(--color-bg-secondary)] border-[var(--color-border-primary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-tertiary)]'
                                            )}
                                        >
                                            {t === 'expense' ? '↓ Expense' : '↑ Income'}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="flex gap-3 pt-1">
                            <button onClick={() => setDetectedData(null)} className="btn-secondary flex-1 rounded-xl py-3">
                                ← Re-record
                            </button>
                            <button onClick={handleConfirm} className="btn-primary flex-1 rounded-xl py-3 shadow-glow-brand flex items-center justify-center gap-2">
                                <Check className="w-4 h-4" /> Save Transaction
                            </button>
                        </div>
                    </div>
                )}
            </Modal>
        </>
    );
};
