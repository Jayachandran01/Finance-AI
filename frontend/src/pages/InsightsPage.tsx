import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Send, Bot, User, Sparkles, Loader2, RefreshCw } from 'lucide-react';
import apiClient from '../utils/apiClient';
import ReactMarkdown from 'react-markdown';
import clsx from 'clsx';
import toast from 'react-hot-toast';

interface Message {
    id: string;
    role: 'user' | 'assistant';
    content: string;
}

export const InsightsPage: React.FC = () => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isTyping]);

    const handleSend = async (e?: React.FormEvent) => {
        e?.preventDefault();
        if (!input.trim()) return;

        const userMsg: Message = { id: Date.now().toString(), role: 'user', content: input };
        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setIsTyping(true);

        try {
            const res = await apiClient.post('/chatbot/message', { message: userMsg.content });
            const botMsg: Message = {
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                content: res.data.data?.message || "I'm not sure how to respond to that."
            };
            setMessages(prev => [...prev, botMsg]);
        } catch (error) {
            toast.error('Failed to get a response from AI');
            const errorMsg: Message = { 
                id: (Date.now() + 1).toString(), 
                role: 'assistant', 
                content: 'Sorry, I encountered an error communicating with the financial engine. Please try again later.' 
            };
            setMessages(prev => [...prev, errorMsg]);
        } finally {
            setIsTyping(false);
        }
    };

    const suggestedPrompts = [
        "What's my total spending this month?",
        "How can I improve my savings rate?",
        "Are there any unusual expenses recently?",
        "Can I afford to buy a new laptop for ₹80,000?"
    ];

    return (
        <div className="flex flex-col h-[calc(100vh-8rem)] bg-[var(--color-bg-primary)]">
            {/* Header */}
            <div className="flex-shrink-0 mb-4 flex items-center justify-between">
                <div>
                    <h1 className="page-title flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-brand-500 to-indigo-600 flex items-center justify-center text-white shadow-glow-brand">
                            <Bot className="w-6 h-6" />
                        </div>
                        Finance AI Assistant
                    </h1>
                    <p className="page-subtitle mt-1">Ask questions about your finances, budgets, and savings.</p>
                </div>
                <button 
                    onClick={() => setMessages([])} 
                    className="flex items-center gap-2 px-4 py-2 bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-xl text-sm font-bold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-secondary)] transition-colors"
                >
                    <RefreshCw className="w-4 h-4" /> Clear Chat
                </button>
            </div>

            {/* Chat Area */}
            <div className="flex-1 overflow-y-auto w-full max-w-4xl mx-auto flex flex-col gap-6 p-4 rounded-3xl bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] shadow-sm custom-scrollbar relative">
                
                {messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center max-w-xl mx-auto px-4">
                        <div className="w-20 h-20 bg-brand-50 dark:bg-brand-900/10 rounded-full flex items-center justify-center mb-6">
                            <Sparkles className="w-10 h-10 text-brand-500" />
                        </div>
                        <h2 className="text-2xl font-bold text-[var(--color-text-primary)] mb-2">How can I help you today?</h2>
                        <p className="text-[var(--color-text-secondary)] mb-10">
                            I am your personal financial AI. I can analyze your spending, give you savings advice, or answer questions about your financial health.
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                            {suggestedPrompts.map((prompt, i) => (
                                <button
                                    key={i}
                                    onClick={() => setInput(prompt)}
                                    className="p-4 rounded-2xl border border-[var(--color-border-primary)] bg-[var(--color-bg-secondary)] text-left hover:border-brand-500 hover:bg-brand-50 dark:hover:bg-brand-900/10 transition-colors"
                                >
                                    <p className="text-sm font-medium text-[var(--color-text-primary)]">{prompt}</p>
                                </button>
                            ))}
                        </div>
                    </div>
                ) : (
                    <>
                        {messages.map((message) => (
                            <motion.div
                                key={message.id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className={clsx(
                                    'flex max-w-[85%] gap-4',
                                    message.role === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto'
                                )}
                            >
                                <div className={clsx(
                                    'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 mt-1',
                                    message.role === 'user' 
                                        ? 'bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)]' 
                                        : 'bg-brand-500 text-white shadow-glow-brand'
                                )}>
                                    {message.role === 'user' ? <User className="w-5 h-5 text-[var(--color-text-secondary)]" /> : <Bot className="w-5 h-5" />}
                                </div>
                                <div className={clsx(
                                    'px-5 py-3.5 rounded-2xl text-[15px] leading-relaxed',
                                    message.role === 'user'
                                        ? 'bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] text-[var(--color-text-primary)]'
                                        : 'text-[var(--color-text-primary)] bg-transparent'
                                )}>
                                    {message.role === 'user' ? (
                                        message.content
                                    ) : (
                                        <div className="prose prose-sm dark:prose-invert max-w-none">
                                            <ReactMarkdown>{message.content}</ReactMarkdown>
                                        </div>
                                    )}
                                </div>
                            </motion.div>
                        ))}
                        {isTyping && (
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-4 max-w-[85%] mr-auto">
                                <div className="w-10 h-10 rounded-xl bg-brand-500 text-white flex items-center justify-center flex-shrink-0 mt-1">
                                    <Bot className="w-5 h-5" />
                                </div>
                                <div className="flex items-center gap-2 px-5 py-4">
                                    <Loader2 className="w-5 h-5 animate-spin text-brand-500" />
                                    <span className="text-sm font-medium text-[var(--color-text-tertiary)]">AI is thinking...</span>
                                </div>
                            </motion.div>
                        )}
                        <div ref={messagesEndRef} />
                    </>
                )}
            </div>

            {/* Input Form */}
            <div className="flex-shrink-0 mt-4 max-w-4xl w-full mx-auto">
                <form onSubmit={handleSend} className="relative flex items-center">
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Message FinanceAI..."
                        className="w-full bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] shadow-sm rounded-2xl py-4 pl-5 pr-14 text-[var(--color-text-primary)] placeholder-[var(--color-text-tertiary)] focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-all text-[15px]"
                        disabled={isTyping}
                    />
                    <button
                        type="submit"
                        disabled={!input.trim() || isTyping}
                        className="absolute right-3 flex items-center justify-center w-10 h-10 rounded-xl bg-brand-500 text-white hover:bg-brand-600 disabled:opacity-50 disabled:hover:bg-brand-500 transition-colors"
                    >
                        <Send className="w-4 h-4" />
                    </button>
                </form>
                <p className="text-center text-xs text-[var(--color-text-tertiary)] mt-3">
                    FinanceAI can make mistakes. Verify important financial information.
                </p>
            </div>
        </div>
    );
};
