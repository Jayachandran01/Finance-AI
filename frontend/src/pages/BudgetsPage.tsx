import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    Plus,
    AlertTriangle,
    Target,
    Wallet,
    BarChart3,
    Trash2,
    Loader2
} from 'lucide-react';
import clsx from 'clsx';
import { formatCurrency } from '../utils/helpers';
import apiClient from '../utils/apiClient';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { Modal } from '../components/ui/Modal';

const ProgressRing: React.FC<{ percentage: number; color: string; size?: number }> = ({ percentage, color, size = 80 }) => {
    const radius = (size - 10) / 2;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (Math.min(percentage, 100) / 100) * circumference;
    const isOver = percentage > 100;

    return (
        <div className="relative" style={{ width: size, height: size }}>
            <svg className="transform -rotate-90 origin-center" width={size} height={size}>
                <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--color-border-secondary)" strokeWidth="5" />
                <motion.circle
                    initial={{ strokeDashoffset: circumference }}
                    animate={{ strokeDashoffset: offset }}
                    transition={{ duration: 1, ease: 'easeOut' }}
                    cx={size / 2} cy={size / 2} r={radius} fill="none"
                    stroke={isOver ? '#ef4444' : color}
                    strokeWidth="5" strokeLinecap="round"
                    strokeDasharray={circumference}
                />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
                <span className={clsx('text-[11px] font-bold', isOver ? 'text-danger-500' : 'text-[var(--color-text-primary)]')}>
                    {Math.round(percentage)}%
                </span>
            </div>
        </div>
    );
};

export const BudgetsPage: React.FC = () => {
    const queryClient = useQueryClient();
    const [view, setView] = useState<'cards' | 'comparison'>('cards');
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [newBudget, setNewBudget] = useState({ category: '', amount: '' });

    // Fetch Budgets
    const { data: budgets = [], isLoading: isBudgetsLoading } = useQuery({
        queryKey: ['budgets'],
        queryFn: async () => {
            const res = await apiClient.get('/budgets');
            return res.data.data;
        }
    });

    // Create Budget Mutation
    const createMutation = useMutation({
        mutationFn: async (payload: { category: string; amount: number }) => {
            const res = await apiClient.post('/budgets', payload);
            return res.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['budgets'] });
            toast.success('Budget created successfully');
            setIsCreateModalOpen(false);
            setNewBudget({ category: '', amount: '' });
        },
        onError: () => toast.error('Failed to create budget')
    });

    // Delete Mutation
    const deleteMutation = useMutation({
        mutationFn: async (id: number) => {
            await apiClient.delete(`/budgets/${id}`);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['budgets'] });
            toast.success('Budget deleted');
        }
    });

    const handleCreate = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newBudget.category || !newBudget.amount) return;
        createMutation.mutate({
            category: newBudget.category,
            amount: parseFloat(newBudget.amount)
        });
    };

    const totalBudget = budgets.reduce((sum: number, b: any) => sum + parseFloat(b.amount), 0);
    const totalSpent = budgets.reduce((sum: number, b: any) => sum + parseFloat(b.spent), 0);
    const overBudgetCount = budgets.filter((b: any) => parseFloat(b.spent) > parseFloat(b.amount)).length;

    // Default categories if user needs hints
    const predefinedCategories = ['Food & Dining', 'Transportation', 'Shopping', 'Entertainment', 'Utilities', 'Health', 'General'];

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6 lg:space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="page-title text-transparent bg-clip-text bg-gradient-to-r from-brand-600 to-indigo-600 dark:from-white dark:to-slate-300">Budgets</h1>
                    <p className="page-subtitle">Track, manage, and optimize your monthly spending limits.</p>
                </div>
                <button onClick={() => setIsCreateModalOpen(true)} className="btn-primary flex items-center justify-center gap-2 text-sm shadow-glow-brand">
                    <Plus className="w-4 h-4" /> Create Budget
                </button>
            </div>

            <AnimatePresence>
                {overBudgetCount > 0 && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="shadow-card p-4 border-l-4 border-danger-500 bg-danger-50/50 dark:bg-danger-900/10 rounded-r-xl">
                        <div className="flex items-start gap-3">
                            <AlertTriangle className="w-5 h-5 text-danger-500 mt-0.5 flex-shrink-0" />
                            <div>
                                <p className="text-sm font-bold text-danger-600 dark:text-danger-400">
                                    {overBudgetCount} budget{overBudgetCount > 1 ? 's' : ''} exceeded
                                </p>
                                <p className="text-xs text-[var(--color-text-secondary)] mt-1 tracking-wide">
                                    You have exceeded the spending limits for {overBudgetCount} categor{overBudgetCount > 1 ? 'ies' : 'y'}.
                                </p>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Smart KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 lg:gap-5">
                <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-6 flex flex-col justify-center relative overflow-hidden group">
                    <div className="flex items-center gap-4 mb-2">
                        <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-900/20 flex items-center justify-center">
                            <Wallet className="w-5 h-5 text-brand-600 dark:text-brand-400" />
                        </div>
                        <div>
                            <p className="text-[11px] text-[var(--color-text-tertiary)] uppercase tracking-wider font-bold mb-0.5">Total Limits</p>
                            <p className="text-2xl font-bold text-[var(--color-text-primary)]">{formatCurrency(totalBudget)}</p>
                        </div>
                    </div>
                    <div className="absolute -bottom-6 -right-6 w-24 h-24 rounded-full bg-brand-500/10 blur-2xl group-hover:bg-brand-500/20 transition-all" />
                </div>
                <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-6 flex flex-col justify-center relative overflow-hidden group">
                    <div className="flex items-center gap-4 mb-2">
                        <div className="w-10 h-10 rounded-xl bg-success-50 dark:bg-success-900/20 flex items-center justify-center">
                            <Target className="w-5 h-5 text-success-600 dark:text-success-400" />
                        </div>
                        <div>
                            <p className="text-[11px] text-[var(--color-text-tertiary)] uppercase tracking-wider font-bold mb-0.5">Remaining</p>
                            <p className="text-2xl font-bold text-success-600 dark:text-success-400">{formatCurrency(Math.max(0, totalBudget - totalSpent))}</p>
                        </div>
                    </div>
                    <div className="absolute -bottom-6 -right-6 w-24 h-24 rounded-full bg-success-500/10 blur-2xl group-hover:bg-success-500/20 transition-all" />
                </div>
                <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-6 flex flex-col justify-center relative overflow-hidden group">
                    <div className="flex items-center gap-4 mb-2">
                        <div className="w-10 h-10 rounded-xl bg-danger-50 dark:bg-danger-900/20 flex items-center justify-center">
                            <AlertTriangle className="w-5 h-5 text-danger-600 dark:text-danger-400" />
                        </div>
                        <div>
                            <p className="text-[11px] text-[var(--color-text-tertiary)] uppercase tracking-wider font-bold mb-0.5">Over Budget</p>
                            <p className="text-2xl font-bold text-danger-600 dark:text-danger-400">{overBudgetCount} <span className="text-xs font-medium text-[var(--color-text-tertiary)]">categories</span></p>
                        </div>
                    </div>
                    <div className="absolute -bottom-6 -right-6 w-24 h-24 rounded-full bg-danger-500/10 blur-2xl group-hover:bg-danger-500/20 transition-all" />
                </div>
            </div>

            <div className="flex items-center gap-2 bg-[var(--color-bg-secondary)] w-fit p-1 rounded-xl shadow-inner border border-[var(--color-border-primary)]">
                <button onClick={() => setView('cards')} className={clsx('flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all', view === 'cards' ? 'bg-[var(--color-bg-primary)] text-brand-600 shadow-sm' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]')}>
                    <Target className="w-4 h-4" /> Progress Cards
                </button>
                <button onClick={() => setView('comparison')} className={clsx('flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all', view === 'comparison' ? 'bg-[var(--color-bg-primary)] text-brand-600 shadow-sm' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]')}>
                    <BarChart3 className="w-4 h-4" /> Comparison List
                </button>
            </div>

            {isBudgetsLoading ? (
                <div className="flex flex-col items-center justify-center py-20 text-[var(--color-text-tertiary)]">
                    <Loader2 className="w-8 h-8 animate-spin mb-4 text-brand-500" />
                    <p className="text-sm font-bold tracking-wide">Loading budgets...</p>
                </div>
            ) : budgets.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-24 text-[var(--color-text-tertiary)] shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-3xl">
                    <Target className="w-16 h-16 mx-auto mb-4 opacity-30" />
                    <p className="text-base font-bold text-[var(--color-text-primary)]">No Active Budgets</p>
                    <p className="text-sm mt-1 mb-6 text-[var(--color-text-secondary)]">Set spending limits for your categories to stay on track.</p>
                    <button onClick={() => setIsCreateModalOpen(true)} className="btn-primary text-sm shadow-glow-brand">Create Your First Budget</button>
                </div>
            ) : view === 'cards' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                    {budgets.map((item: any, idx: number) => {
                        const amount = parseFloat(item.amount);
                        const spent = parseFloat(item.spent);
                        const percentage = (spent / amount) * 100;
                        const isOver = spent > amount;
                        const color = '#3b82f6'; // Generic color, ideally mapped from category

                        return (
                            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: idx * 0.05 }} key={item.id} className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-6 group relative">
                                <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button 
                                        onClick={() => window.confirm('Delete budget?') && deleteMutation.mutate(item.id)}
                                        className="p-1.5 rounded-md hover:bg-danger-50 hover:text-danger-600 text-[var(--color-text-tertiary)] transition-colors"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                                <div className="flex items-start justify-between mb-6">
                                    <div>
                                        <p className="text-base font-bold text-[var(--color-text-primary)]">{item.category}</p>
                                        <p className="text-[10px] font-bold text-[var(--color-text-tertiary)] uppercase tracking-wider mt-1">{item.period} Limit</p>
                                    </div>
                                    <ProgressRing percentage={percentage} color={color} size={64} />
                                </div>
                                <div className="space-y-3">
                                    <div className="flex justify-between items-end">
                                        <span className="text-xs font-semibold text-[var(--color-text-tertiary)]">Spent</span>
                                        <span className={clsx('text-base font-bold tabular-nums', isOver ? 'text-danger-500' : 'text-[var(--color-text-primary)]')}>
                                            {formatCurrency(spent)}
                                        </span>
                                    </div>
                                    <div className="h-2.5 w-full bg-[var(--color-bg-tertiary)] rounded-full overflow-hidden shadow-inner">
                                        <motion.div initial={{ width: 0 }} animate={{ width: `${Math.min(percentage, 100)}%` }} transition={{ duration: 1 }} className="h-full rounded-full" style={{ backgroundColor: isOver ? '#ef4444' : color }} />
                                    </div>
                                    <div className="flex justify-between items-center text-[11px] font-bold">
                                        <span className="text-[var(--color-text-secondary)]">Budget: {formatCurrency(amount)}</span>
                                        <span className={isOver ? "text-danger-500" : "text-[var(--color-text-tertiary)]"}>
                                            {isOver ? `Over by ${formatCurrency(spent - amount)}` : `${formatCurrency(amount - spent)} left`}
                                        </span>
                                    </div>
                                </div>
                            </motion.div>
                        );
                    })}
                </div>
            ) : (
                <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-6">
                    <h3 className="text-sm font-bold text-[var(--color-text-primary)] mb-6 uppercase tracking-wider">Overall List</h3>
                    <div className="space-y-6">
                        {budgets.map((item: any, idx: number) => {
                            const amount = parseFloat(item.amount);
                            const spent = parseFloat(item.spent);
                            const spentWidth = Math.min((spent / amount) * 100, 100);
                            const isOver = spent > amount;

                            return (
                                <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.05 }} key={item.id} className="flex items-center gap-4 group">
                                    <div className="w-32 flex-shrink-0">
                                        <span className="text-sm font-bold text-[var(--color-text-primary)] truncate block">{item.category}</span>
                                    </div>
                                    <div className="flex-1 relative h-6">
                                        <div className="absolute inset-y-0 left-0 right-0 flex items-center">
                                            <div className="w-full h-3 rounded-full bg-[var(--color-bg-tertiary)] overflow-hidden shadow-inner">
                                                <motion.div initial={{ width: 0 }} animate={{ width: `${spentWidth}%` }} transition={{ duration: 0.8 }} className="h-full rounded-full" style={{ backgroundColor: isOver ? '#ef4444' : '#3b82f6' }} />
                                            </div>
                                        </div>
                                    </div>
                                    <div className="w-40 flex items-center justify-end flex-shrink-0 text-sm">
                                        <span className={clsx('font-bold tabular-nums', isOver ? 'text-danger-500' : 'text-[var(--color-text-primary)]')}>{formatCurrency(spent)}</span>
                                        <span className="text-[var(--color-text-tertiary)] mx-1">/</span>
                                        <span className="text-[var(--color-text-secondary)] font-medium tabular-nums">{formatCurrency(amount)}</span>
                                    </div>
                                    <button 
                                        onClick={() => window.confirm('Delete budget?') && deleteMutation.mutate(item.id)}
                                        className="w-8 h-8 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-danger-50 hover:text-danger-600 text-[var(--color-text-tertiary)] transition-all"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </motion.div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Create Budget Modal */}
            <Modal isOpen={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)} title="New Budget Limit">
                <form onSubmit={handleCreate} className="space-y-5">
                    <div>
                        <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2">Category</label>
                        <select 
                            required 
                            value={newBudget.category} 
                            onChange={(e) => setNewBudget({ ...newBudget, category: e.target.value })} 
                            className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border-primary)] rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50 appearance-none font-medium"
                        >
                            <option value="" disabled>Select a category to track</option>
                            {predefinedCategories.map(cat => (
                                <option key={cat} value={cat}>{cat}</option>
                            ))}
                        </select>
                    </div>
                    <div className="relative">
                        <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2">Monthly Limit Amount</label>
                        <div className="absolute left-4 top-[38px] text-[var(--color-text-tertiary)] font-bold">₹</div>
                        <input 
                            type="number" 
                            required 
                            min="1" 
                            placeholder="0.00" 
                            value={newBudget.amount} 
                            onChange={(e) => setNewBudget({ ...newBudget, amount: e.target.value })} 
                            className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border-primary)] rounded-xl pl-8 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50 font-bold tabular-nums"
                        />
                    </div>
                    <button type="submit" disabled={createMutation.isPending} className="w-full btn-primary py-3 rounded-xl mt-4 flex items-center justify-center gap-2 shadow-glow-brand">
                        {createMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Set Budget Limit'}
                    </button>
                </form>
            </Modal>
        </motion.div>
    );
};
