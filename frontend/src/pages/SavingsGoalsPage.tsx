import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Plus,
    Target,
    PiggyBank,
    TrendingUp,
    CheckCircle,
    X,
    Loader2,
    Calendar,
    ArrowUpRight
} from 'lucide-react';
import clsx from 'clsx';
import { formatCurrency, formatRelativeTime } from '../utils/helpers';
import apiClient from '../utils/apiClient';
import toast from 'react-hot-toast';

export const SavingsGoalsPage: React.FC = () => {
    const queryClient = useQueryClient();
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isContributeModalOpen, setIsContributeModalOpen] = useState<number | null>(null);
    const [newGoal, setNewGoal] = useState({ name: '', target_amount: '', current_amount: '0', deadline: '', color: '#10b981' });
    const [contributionAmount, setContributionAmount] = useState('');

    // Fetch Goals
    const { data: goals = [], isLoading } = useQuery({
        queryKey: ['savings'],
        queryFn: async () => {
            const res = await apiClient.get('/savings');
            return res.data.data;
        }
    });

    // Create Goal
    const createMutation = useMutation({
        mutationFn: async (payload: any) => {
            const res = await apiClient.post('/savings', payload);
            return res.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['savings'] });
            toast.success('Savings goal created');
            setIsCreateModalOpen(false);
            setNewGoal({ name: '', target_amount: '', current_amount: '0', deadline: '', color: '#10b981' });
        },
        onError: () => toast.error('Failed to create goal')
    });

    // Contribute to Goal
    const contributeMutation = useMutation({
        mutationFn: async ({ id, amount }: { id: number, amount: number }) => {
            const res = await apiClient.post(`/savings/${id}/contribute`, { amount });
            return res.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['savings'] });
            toast.success('Contribution added!');
            setIsContributeModalOpen(null);
            setContributionAmount('');
        },
        onError: () => toast.error('Failed to add contribution')
    });

    // Delete Goal
    const deleteMutation = useMutation({
        mutationFn: async (id: number) => {
            await apiClient.delete(`/savings/${id}`);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['savings'] });
            toast.success('Goal deleted');
        }
    });

    const handleCreate = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newGoal.name || !newGoal.target_amount) return;
        createMutation.mutate({
            name: newGoal.name,
            target_amount: parseFloat(newGoal.target_amount),
            current_amount: parseFloat(newGoal.current_amount) || 0,
            deadline: newGoal.deadline || undefined,
            color: newGoal.color
        });
    };

    const handleContribute = (e: React.FormEvent) => {
        e.preventDefault();
        if (!isContributeModalOpen || !contributionAmount) return;
        contributeMutation.mutate({
            id: isContributeModalOpen,
            amount: parseFloat(contributionAmount)
        });
    };

    const totalTarget = goals.reduce((sum: number, g: any) => sum + parseFloat(g.target_amount), 0);
    const totalSaved = goals.reduce((sum: number, g: any) => sum + parseFloat(g.current_amount), 0);
    const completedCount = goals.filter((g: any) => g.is_completed).length;

    const colors = ['#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#06b6d4'];

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6 lg:space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="page-title text-transparent bg-clip-text bg-gradient-to-r from-success-500 to-emerald-700 dark:from-success-400 dark:to-emerald-200">Savings Goals</h1>
                    <p className="page-subtitle">Set targets and track your progress to financial freedom.</p>
                </div>
                <button onClick={() => setIsCreateModalOpen(true)} className="btn-primary !bg-success-600 hover:!bg-success-700 flex items-center justify-center gap-2 text-sm shadow-[0_0_20px_rgba(16,185,129,0.3)]">
                    <Target className="w-4 h-4" /> Create New Goal
                </button>
            </div>

            {/* Overview KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 lg:gap-5">
                <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-6 flex items-center gap-4 group overflow-hidden relative">
                    <div className="w-12 h-12 rounded-xl bg-brand-50 dark:bg-brand-900/20 flex items-center justify-center flex-shrink-0">
                        <PiggyBank className="w-6 h-6 text-brand-600 dark:text-brand-400" />
                    </div>
                    <div>
                        <p className="text-[11px] text-[var(--color-text-tertiary)] uppercase tracking-wider font-bold mb-0.5">Total Saved</p>
                        <p className="text-2xl font-bold text-[var(--color-text-primary)]">{formatCurrency(totalSaved)}</p>
                    </div>
                    <div className="absolute -bottom-6 -right-6 w-24 h-24 rounded-full bg-brand-500/10 blur-2xl group-hover:bg-brand-500/20 transition-all" />
                </div>
                <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-6 flex items-center gap-4 group overflow-hidden relative">
                    <div className="w-12 h-12 rounded-xl bg-[var(--color-bg-secondary)] flex items-center justify-center flex-shrink-0">
                        <Target className="w-6 h-6 text-[var(--color-text-secondary)]" />
                    </div>
                    <div>
                        <p className="text-[11px] text-[var(--color-text-tertiary)] uppercase tracking-wider font-bold mb-0.5">Total Target</p>
                        <p className="text-2xl font-bold text-[var(--color-text-primary)]">{formatCurrency(totalTarget)}</p>
                    </div>
                </div>
                <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-6 flex items-center gap-4 group overflow-hidden relative">
                    <div className="w-12 h-12 rounded-xl bg-success-50 dark:bg-success-900/20 flex items-center justify-center flex-shrink-0">
                        <CheckCircle className="w-6 h-6 text-success-600 dark:text-success-400" />
                    </div>
                    <div>
                        <p className="text-[11px] text-[var(--color-text-tertiary)] uppercase tracking-wider font-bold mb-0.5">Completed Goals</p>
                        <p className="text-2xl font-bold text-success-600 dark:text-success-400">{completedCount} <span className="text-xs font-medium text-[var(--color-text-tertiary)] uppercase">/ {goals.length}</span></p>
                    </div>
                     <div className="absolute -bottom-6 -right-6 w-24 h-24 rounded-full bg-success-500/10 blur-2xl group-hover:bg-success-500/20 transition-all" />
                </div>
            </div>

            {/* Goals Grid */}
            {isLoading ? (
                <div className="flex flex-col items-center justify-center py-20 text-[var(--color-text-tertiary)]">
                    <Loader2 className="w-8 h-8 animate-spin mb-4 text-success-500" />
                    <p className="text-sm font-bold tracking-wide">Loading goals...</p>
                </div>
            ) : goals.length === 0 ? (
                 <div className="flex flex-col items-center justify-center py-24 text-[var(--color-text-tertiary)] shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-3xl">
                    <PiggyBank className="w-16 h-16 mx-auto mb-4 opacity-30 text-success-500" />
                    <p className="text-base font-bold text-[var(--color-text-primary)]">No Savings Goals Yet</p>
                    <p className="text-sm mt-1 mb-6 text-[var(--color-text-secondary)]">Create your first goal to start tracking progress.</p>
                    <button onClick={() => setIsCreateModalOpen(true)} className="btn-primary !bg-success-600 text-sm shadow-[0_0_15px_rgba(16,185,129,0.3)]">Create Target</button>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    {goals.map((goal: any, idx: number) => {
                        const target = parseFloat(goal.target_amount);
                        const current = parseFloat(goal.current_amount);
                        const percentage = Math.min((current / target) * 100, 100);
                        const isCompleted = goal.is_completed || percentage >= 100;

                        return (
                            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.05 }} key={goal.id} className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-6 relative group overflow-hidden">
                                {isCompleted && (
                                    <div className="absolute -right-12 top-6 bg-success-500 text-white text-[10px] font-bold py-1 px-12 transform rotate-45 shadow-sm">
                                        COMPLETED
                                    </div>
                                )}
                                
                                <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-2">
                                     <button onClick={() => window.confirm('Delete this goal?') && deleteMutation.mutate(goal.id)} className="p-1.5 rounded bg-[var(--color-bg-primary)] border border-[var(--color-border-primary)] text-[var(--color-text-tertiary)] hover:border-danger-300 hover:text-danger-500 transition-colors">
                                        <X className="w-3.5 h-3.5" />
                                     </button>
                                </div>

                                <div className="flex items-center gap-4 mb-6">
                                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-inner" style={{ backgroundColor: `${goal.color}20`, color: goal.color }}>
                                        <Target className="w-7 h-7" />
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-bold text-[var(--color-text-primary)] pr-10">{goal.name}</h3>
                                        <div className="flex items-center gap-3 mt-1 text-[11px] font-semibold text-[var(--color-text-tertiary)]">
                                            {goal.deadline && (
                                                <span className="flex items-center gap-1">
                                                    <Calendar className="w-3 h-3" /> Due {new Date(goal.deadline).toLocaleDateString()}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-2 mb-6">
                                    <div className="flex items-end justify-between">
                                        <div className="flex flex-col">
                                            <span className="text-[10px] font-bold text-[var(--color-text-tertiary)] uppercase tracking-wider">Saved so far</span>
                                            <span className="text-xl font-bold text-[var(--color-text-primary)]">{formatCurrency(current)}</span>
                                        </div>
                                        <div className="flex flex-col items-end">
                                            <span className="text-[10px] font-bold text-[var(--color-text-tertiary)] uppercase tracking-wider">Target</span>
                                            <span className="text-sm font-bold text-[var(--color-text-secondary)]">{formatCurrency(target)}</span>
                                        </div>
                                    </div>

                                    <div className="h-3.5 w-full bg-[var(--color-bg-tertiary)] rounded-full overflow-hidden shadow-inner relative">
                                        <motion.div initial={{ width: 0 }} animate={{ width: `${percentage}%` }} transition={{ duration: 1, ease: "easeOut" }} className="h-full rounded-full" style={{ backgroundColor: isCompleted ? '#10b981' : goal.color }} />
                                    </div>
                                </div>

                                {!isCompleted ? (
                                    <button onClick={() => setIsContributeModalOpen(goal.id)} className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold bg-[var(--color-bg-primary)] border border-[var(--color-border-primary)] hover:border-brand-500 hover:text-brand-600 transition-colors">
                                        <TrendingUp className="w-4 h-4" /> Add Funds
                                    </button>
                                ) : (
                                    <div className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold bg-success-50 dark:bg-success-900/20 text-success-600 dark:text-success-400 cursor-default">
                                        <CheckCircle className="w-4 h-4" /> Goal Met!
                                    </div>
                                )}
                            </motion.div>
                        );
                    })}
                </div>
            )}

            {/* Create Goal Modal */}
            <AnimatePresence>
                {isCreateModalOpen && (
                    <>
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 cursor-pointer" onClick={() => setIsCreateModalOpen(false)} />
                        <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-[var(--color-bg-elevated)] rounded-3xl shadow-[0_0_40px_rgba(0,0,0,0.1)] border border-[var(--color-border-primary)] z-50 p-6">
                            <div className="flex items-center justify-between mb-6">
                                <h2 className="text-xl font-bold text-[var(--color-text-primary)]">Create Savings Goal</h2>
                                <button onClick={() => setIsCreateModalOpen(false)} className="p-2 rounded-xl hover:bg-[var(--color-bg-secondary)] text-[var(--color-text-tertiary)] transition-colors">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                            <form onSubmit={handleCreate} className="space-y-3">
                                <div>
                                    <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2">Goal Name</label>
                                    <input required type="text" placeholder="e.g. New Car, Emergency Fund" value={newGoal.name} onChange={(e) => setNewGoal({ ...newGoal, name: e.target.value })} className="input-field" />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                     <div>
                                        <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2">Target Amount</label>
                                        <input required type="number" min="1" placeholder="0.00" value={newGoal.target_amount} onChange={(e) => setNewGoal({ ...newGoal, target_amount: e.target.value })} className="input-field" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2">Saved Already</label>
                                        <input type="number" min="0" placeholder="0.00" value={newGoal.current_amount} onChange={(e) => setNewGoal({ ...newGoal, current_amount: e.target.value })} className="input-field" />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2">Target Date (Optional)</label>
                                    <input type="date" value={newGoal.deadline} onChange={(e) => setNewGoal({ ...newGoal, deadline: e.target.value })} className="input-field" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2">Theme Color</label>
                                    <div className="flex gap-2">
                                        {colors.map(c => (
                                            <button key={c} type="button" onClick={() => setNewGoal({ ...newGoal, color: c })} className={clsx('w-8 h-8 rounded-full border-2 transition-all', newGoal.color === c ? 'border-white ring-2 ring-brand-500 scale-110' : 'border-transparent opacity-70 hover:opacity-100')} style={{ backgroundColor: c }} />
                                        ))}
                                    </div>
                                </div>
                                <button type="submit" disabled={createMutation.isPending} className="w-full btn-primary !bg-success-600 hover:!bg-success-700 py-2.5 rounded-xl mt-2 flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(16,185,129,0.3)]">
                                    {createMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Set Target'}
                                </button>
                            </form>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>

            {/* Contribute Modal */}
            <AnimatePresence>
                {isContributeModalOpen !== null && (
                    <>
                         <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 cursor-pointer" onClick={() => setIsContributeModalOpen(null)} />
                        <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-sm bg-[var(--color-bg-elevated)] rounded-3xl shadow-[0_0_40px_rgba(0,0,0,0.1)] border border-[var(--color-border-primary)] z-50 p-6">
                            <h3 className="text-lg font-bold text-[var(--color-text-primary)] mb-4">Add Funds</h3>
                            <form onSubmit={handleContribute}>
                                <div className="relative mb-6">
                                    <div className="absolute left-4 top-[18px] font-bold text-[var(--color-text-tertiary)] text-xl">₹</div>
                                    <input autoFocus required type="number" min="1" placeholder="0.00" value={contributionAmount} onChange={(e) => setContributionAmount(e.target.value)} className="w-full border-2 border-[var(--color-border-primary)] rounded-2xl py-4 pl-10 pr-4 text-2xl font-bold font-mono tracking-tighter bg-[var(--color-bg-primary)] focus:outline-none focus:border-brand-500 transition-colors" />
                                </div>
                                <div className="flex gap-3">
                                    <button type="button" onClick={() => setIsContributeModalOpen(null)} className="flex-1 btn-ghost py-3">Cancel</button>
                                    <button type="submit" disabled={contributeMutation.isPending} className="flex-1 btn-primary py-3 flex items-center justify-center">
                                        {contributeMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Deposit'}
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </motion.div>
    );
};
