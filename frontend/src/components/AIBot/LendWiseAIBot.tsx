import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Minus, X, Send, Loader2, Sparkles } from 'lucide-react';
import { apiSendChatMessage } from '../../api';

interface Message {
    id: string;
    sender: 'user' | 'bot';
    text: string;
    timestamp: string;
}

const INITIAL_BOT_MESSAGE: Message = {
    id: 'welcome-1',
    sender: 'bot',
    text: "Hi, I'm IRA AI.\n\nI can help you check loan balances, active EMIs, overdue payments, and guide you through the workspace.",
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
};

const SUGGESTED_QUESTIONS = [
    "What is my total balance?",
    "Show active loans",
    "Do I have any overdue EMIs?",
    "How to record a payment?"
];

export const LendWiseAIBot: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [showGreeting, setShowGreeting] = useState(false);
    const [hasInteracted, setHasInteracted] = useState(false);
    const [message, setMessage] = useState('');
    const [messages, setMessages] = useState<Message[]>([INITIAL_BOT_MESSAGE]);
    const [loading, setLoading] = useState(false);
    const chatEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (isOpen) {
            chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages, loading, isOpen]);

    useEffect(() => {
        const handleAuthExpired = () => {
            setMessages([INITIAL_BOT_MESSAGE]);
        };
        window.addEventListener('lendwise-auth-expired', handleAuthExpired);
        return () => window.removeEventListener('lendwise-auth-expired', handleAuthExpired);
    }, []);

    useEffect(() => {
        if (hasInteracted) return;
        let hideTimer: number | undefined;
        const greetingTimer = window.setTimeout(() => {
            if (!hasInteracted && !isOpen) {
                setShowGreeting(true);
                hideTimer = window.setTimeout(() => setShowGreeting(false), 6000);
            }
        }, 9000);

        return () => {
            window.clearTimeout(greetingTimer);
            if (hideTimer) window.clearTimeout(hideTimer);
        };
    }, [hasInteracted, isOpen]);

    const handleBotClick = () => {
        setIsOpen(true);
        setHasInteracted(true);
        setShowGreeting(false);
    };

    const handleClose = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsOpen(false);
    };

    const handleSendMessage = async (textToSend?: string) => {
        const query = (textToSend || message).trim();
        if (!query || loading) return;

        const userMsg: Message = {
            id: `user-${Date.now()}`,
            sender: 'user',
            text: query,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };

        setMessages((prev) => [...prev, userMsg]);
        if (!textToSend) setMessage('');
        setLoading(true);

        try {
            const res = await apiSendChatMessage(query);
            const botMsg: Message = {
                id: `bot-${Date.now()}`,
                sender: 'bot',
                text: res.reply || res.message || "I'm here to help with your loans and financial queries.",
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            };
            setMessages((prev) => [...prev, botMsg]);
        } catch (err: unknown) {
            const rawText = err instanceof Error ? err.message : '';
            const botErrText =
                rawText && !rawText.includes('Unexpected token') && !rawText.includes('<!DOCTYPE')
                    ? rawText
                    : "Sorry, I couldn't process your request right now. Please try again later.";
            setMessages((prev) => [
                ...prev,
                {
                    id: `bot-err-${Date.now()}`,
                    sender: 'bot',
                    text: botErrText,
                    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                }
            ]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed z-[900] bottom-[84px] right-4 md:bottom-6 md:right-6 flex flex-col items-end pointer-events-none">
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 18, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 18, scale: 0.98, transition: { duration: 0.16 } }}
                        transition={{ duration: 0.2 }}
                        className="pointer-events-auto flex flex-col overflow-hidden mb-3
                                   w-[calc(100vw-2rem)] max-w-[375px] h-[min(500px,70vh)] rounded-[22px]"
                        style={{
                            background: 'var(--ira-glass-bg-elevated)',
                            backdropFilter: 'blur(22px)',
                            WebkitBackdropFilter: 'blur(22px)',
                            border: '1px solid var(--ira-glass-border-strong)',
                            boxShadow: 'var(--ira-shadow-lg)',
                        }}
                    >
                        {/* Header */}
                        <div
                            className="flex items-center justify-between px-4 py-3.5"
                            style={{ borderBottom: '1px solid var(--ira-glass-border)' }}
                        >
                            <div className="flex items-center gap-3">
                                <div
                                    className="w-9 h-9 rounded-xl flex items-center justify-center"
                                    style={{
                                        background: 'var(--ira-mint-tint)',
                                        border: '1px solid var(--ira-glass-border-mint)',
                                        color: 'var(--ira-mint)'
                                    }}
                                >
                                    <Sparkles size={17} aria-hidden="true" />
                                </div>
                                <div>
                                    <div className="text-sm font-semibold" style={{ color: 'var(--ira-text-primary)' }}>
                                        IRA Assistant
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'var(--ira-mint)' }} />
                                        <span className="text-[11px] font-medium" style={{ color: 'var(--ira-mint)' }}>
                                            Ready to help
                                        </span>
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center gap-1">
                                <button
                                    type="button"
                                    aria-label="Minimize assistant"
                                    onClick={handleClose}
                                    className="p-1.5 rounded-lg bg-transparent border-0 cursor-pointer"
                                    style={{ color: 'var(--ira-text-muted)' }}
                                >
                                    <Minus size={17} />
                                </button>
                                <button
                                    type="button"
                                    aria-label="Close assistant"
                                    onClick={handleClose}
                                    className="p-1.5 rounded-lg bg-transparent border-0 cursor-pointer"
                                    style={{ color: 'var(--ira-text-muted)' }}
                                >
                                    <X size={17} />
                                </button>
                            </div>
                        </div>

                        {/* Chat Body */}
                        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
                            {messages.map((msg) => (
                                <div
                                    key={msg.id}
                                    className={`flex flex-col gap-1 max-w-[86%] ${msg.sender === 'user' ? 'ml-auto items-end' : 'items-start'}`}
                                >
                                    <div
                                        className="px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-wrap"
                                        style={
                                            msg.sender === 'user'
                                                ? {
                                                    background: 'var(--ira-mint-tint-strong)',
                                                    border: '1px solid var(--ira-glass-border-mint)',
                                                    color: 'var(--ira-text-primary)',
                                                    borderRadius: '14px 14px 4px 14px'
                                                }
                                                : {
                                                    background: 'var(--ira-overlay-subtle)',
                                                    border: '1px solid var(--ira-glass-border)',
                                                    color: 'var(--ira-text-secondary)',
                                                    borderRadius: '14px 14px 14px 4px'
                                                }
                                        }
                                    >
                                        {msg.text}
                                    </div>
                                    <span className="text-[10px] px-1" style={{ color: 'var(--ira-text-muted)' }}>
                                        {msg.timestamp}
                                    </span>
                                </div>
                            ))}

                            {loading && (
                                <div className="flex items-start max-w-[85%]">
                                    <div
                                        className="px-3.5 py-2.5 text-[13px] flex items-center gap-2 rounded-2xl"
                                        style={{
                                            background: 'var(--ira-overlay-subtle)',
                                            border: '1px solid var(--ira-glass-border)',
                                            color: 'var(--ira-text-secondary)'
                                        }}
                                    >
                                        <Loader2 size={14} className="animate-spin" style={{ color: 'var(--ira-mint)' }} />
                                        <span>Thinking...</span>
                                    </div>
                                </div>
                            )}

                            {!loading && (
                                <div className="flex flex-col gap-2 pt-2 mt-auto">
                                    <span
                                        className="text-[10px] font-semibold uppercase tracking-wider pl-0.5"
                                        style={{ color: 'var(--ira-text-muted)' }}
                                    >
                                        Quick Prompts
                                    </span>
                                    <div className="flex flex-wrap gap-1.5">
                                        {SUGGESTED_QUESTIONS.map((q) => (
                                            <button
                                                key={q}
                                                type="button"
                                                onClick={() => handleSendMessage(q)}
                                                className="px-3 py-1.5 rounded-full text-[11px] font-medium cursor-pointer text-left"
                                                style={{
                                                    background: 'var(--ira-mint-tint)',
                                                    border: '1px solid var(--ira-glass-border-mint)',
                                                    color: 'var(--ira-text-primary)'
                                                }}
                                            >
                                                {q}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                            <div ref={chatEndRef} />
                        </div>

                        {/* Input Area */}
                        <div className="p-3" style={{ borderTop: '1px solid var(--ira-glass-border)' }}>
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    handleSendMessage();
                                }}
                                className="flex items-center gap-2 rounded-2xl px-3 py-1.5"
                                style={{
                                    background: 'var(--ira-bg-elevated)',
                                    border: '1px solid var(--ira-glass-border-strong)'
                                }}
                            >
                                <input
                                    type="text"
                                    value={message}
                                    onChange={(e) => setMessage(e.target.value)}
                                    placeholder="Ask IRA Assistant..."
                                    aria-label="Message IRA Assistant"
                                    className="flex-1 bg-transparent text-[13px] outline-none border-0 py-1.5"
                                    style={{ color: 'var(--ira-text-primary)' }}
                                    disabled={loading}
                                />
                                <button
                                    type="submit"
                                    aria-label="Send message"
                                    disabled={!message.trim() || loading}
                                    className="w-8 h-8 rounded-xl flex items-center justify-center border-0 shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                    style={{
                                        background: message.trim() && !loading ? 'var(--ira-mint)' : 'var(--ira-bg-surface)',
                                        color: message.trim() && !loading ? 'var(--ira-btn-primary-fg)' : 'var(--ira-text-muted)'
                                    }}
                                >
                                    <Send size={14} />
                                </button>
                            </form>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Launcher Button */}
            <div className="relative pointer-events-auto flex justify-end">
                <AnimatePresence>
                    {showGreeting && !isOpen && (
                        <motion.div
                            initial={{ opacity: 0, y: 8, scale: 0.96 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.96 }}
                            className="absolute bottom-[100%] right-0 mb-3 w-48 p-3 rounded-2xl text-xs leading-snug"
                            style={{
                                background: 'var(--ira-bg-elevated)',
                                border: '1px solid var(--ira-glass-border-mint)',
                                color: 'var(--ira-text-primary)',
                                boxShadow: 'var(--ira-shadow-md)'
                            }}
                        >
                            Need help with loans or dues? Ask <strong style={{ color: 'var(--ira-mint)' }}>IRA Assistant</strong>.
                        </motion.div>
                    )}
                </AnimatePresence>

                <button
                    type="button"
                    aria-label="Open IRA Assistant"
                    onClick={handleBotClick}
                    className="w-13 h-13 md:w-14 md:h-14 rounded-2xl flex items-center justify-center cursor-pointer transition-transform hover:scale-105"
                    style={{
                        width: '54px',
                        height: '54px',
                        background: 'linear-gradient(135deg, var(--ira-mint-bright) 0%, var(--ira-mint) 55%, var(--ira-teal) 100%)',
                        color: 'var(--ira-btn-primary-fg)',
                        border: '1px solid rgba(255, 255, 255, 0.25)',
                        boxShadow: 'var(--ira-shadow-mint), var(--ira-shadow-md)'
                    }}
                >
                    <Sparkles size={22} aria-hidden="true" />
                </button>
            </div>
        </div>
    );
};
