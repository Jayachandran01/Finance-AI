import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Target, TrendingUp, Sparkles, Activity, Plus, Edit2, CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react';
import { formatCurrency } from '../utils/helpers';
import clsx from 'clsx';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import toast from 'react-hot-toast';

interface FinancialGoal {
    id: string;
    name: string;
    targetAmount: number;
    timelineYears: number;
    priority: 'High' | 'Medium' | 'Low';
    icon: string;
}

export const GoalPlannerPage: React.FC = () => {
    // Stage Management
    const [step, setStep] = useState<1 | 2 | 3>(1);

    // Profile Data
    const [monthlyIncome, setMonthlyIncome] = useState<number>(80000);
    const [monthlyExpense, setMonthlyExpense] = useState<number>(45000);
    const [currentSavings, setCurrentSavings] = useState<number>(100000);
    const [riskAppetite, setRiskAppetite] = useState<'Low' | 'Medium' | 'High'>('Medium');
    const [hasEmergencyFund, setHasEmergencyFund] = useState(false);

    // Target Goals
    const [goals, setGoals] = useState<FinancialGoal[]>([
        { id: '1', name: 'Buy a Car', targetAmount: 800000, timelineYears: 3, priority: 'High', icon: '🚙' }
    ]);
    
    // Derived values
    const safeSavingCapacity = monthlyIncome - monthlyExpense;
    
    const handleAddGoal = () => {
        setGoals([...goals, { id: Date.now().toString(), name: 'New Goal', targetAmount: 100000, timelineYears: 5, priority: 'Medium', icon: '🎯' }]);
    };

    const handleUpdateGoal = (id: string, field: keyof FinancialGoal, value: any) => {
        setGoals(goals.map(g => g.id === id ? { ...g, [field]: value } : g));
    };

    const handleRemoveGoal = (id: string) => {
        setGoals(goals.filter(g => g.id !== id));
    };

    const generateAIRecommendations = () => {
        if (safeSavingCapacity <= 0) {
            toast.error("Your expenses exceed your income. You need to budget first!");
            return;
        }
        setStep(3); // Move to AI Recommendations
    };

    // Calculate requirements mathematically for step 3
    const computeGoalRequirements = (goal: FinancialGoal) => {
        const expectedReturn = riskAppetite === 'High' ? 15 : riskAppetite === 'Medium' ? 12 : 8;
        const monthlyRate = expectedReturn / 100 / 12;
        const months = goal.timelineYears * 12;
        
        // SIP calculation formula
        const requiredMonthlySip = (goal.targetAmount * monthlyRate) / (Math.pow(1 + monthlyRate, months) - 1);
        return {
            sipAmount: requiredMonthlySip,
            expectedReturn
        };
    };

    const totalRequiredSip = goals.reduce((acc, goal) => acc + computeGoalRequirements(goal).sipAmount, 0);
    const feasibilityPercentage = Math.min((safeSavingCapacity / totalRequiredSip) * 100, 100);

    const chartData = [
        { name: 'Required SIP', value: totalRequiredSip, color: '#6366f1' },
        { name: 'Remaining Buffer', value: Math.max(0, safeSavingCapacity - totalRequiredSip), color: '#10b981' }
    ];

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6 lg:space-y-8 max-w-5xl mx-auto">
            
            {/* Header */}
            <div>
                <h1 className="page-title text-transparent bg-clip-text bg-gradient-to-r from-brand-600 to-indigo-600 dark:from-white dark:to-slate-300 flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-brand-500 to-indigo-600 flex items-center justify-center text-white shadow-glow-brand">
                        <Target className="w-6 h-6" />
                    </div>
                    Financial Goal Planner
                </h1>
                <p className="page-subtitle mt-1">Design your life milestones and get smart investment recommendations.</p>
            </div>

            {/* Progress Bar */}
            <div className="flex items-center justify-between mb-8 relative">
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1 bg-[var(--color-bg-tertiary)] rounded-full -z-10" />
                <div className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-brand-500 rounded-full -z-10 transition-all duration-500" style={{ width: step === 1 ? '0%' : step === 2 ? '50%' : '100%' }} />
                
                {[
                    { num: 1, title: 'Financial Profile' },
                    { num: 2, title: 'Your Goals' },
                    { num: 3, title: 'AI Masterplan' }
                ].map((s) => (
                    <div key={s.num} className="flex flex-col items-center gap-2 bg-[var(--color-bg-primary)] px-2">
                        <div className={clsx(
                            "w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors delay-100",
                            step >= s.num ? "bg-brand-500 text-white shadow-glow-brand" : "bg-[var(--color-bg-secondary)] text-[var(--color-text-tertiary)] border border-[var(--color-border-primary)]"
                        )}>
                            {step > s.num ? <CheckCircle2 className="w-5 h-5" /> : s.num}
                        </div>
                        <span className={clsx("text-[10px] font-bold uppercase tracking-wider", step >= s.num ? "text-brand-600 dark:text-brand-400" : "text-[var(--color-text-tertiary)]")}>
                            {s.title}
                        </span>
                    </div>
                ))}
            </div>

            {/* View Switching */}
            <AnimatePresence mode="wait">
                
                {/* STEP 1: FINANCIAL PROFILE */}
                {step === 1 && (
                    <motion.div key="step1" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-6">
                        <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-6 lg:p-8">
                            <h2 className="text-xl font-bold text-[var(--color-text-primary)] mb-6 flex items-center gap-2">
                                <Activity className="w-5 h-5 text-brand-500" /> Let's establish your baseline
                            </h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
                                <div className="space-y-5">
                                    <div>
                                        <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2">Monthly Income (₹)</label>
                                        <input type="number" value={monthlyIncome} onChange={e => setMonthlyIncome(Number(e.target.value))} className="w-full bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] rounded-xl px-4 py-3 text-[var(--color-text-primary)] font-bold focus:ring-2 focus:ring-brand-500" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2">Monthly Expenses (₹)</label>
                                        <input type="number" value={monthlyExpense} onChange={e => setMonthlyExpense(Number(e.target.value))} className="w-full bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] rounded-xl px-4 py-3 text-[var(--color-text-primary)] font-bold focus:ring-2 focus:ring-brand-500" />
                                    </div>
                                </div>
                                <div className="space-y-5">
                                    <div>
                                        <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2">Current Total Savings (₹)</label>
                                        <input type="number" value={currentSavings} onChange={e => setCurrentSavings(Number(e.target.value))} className="w-full bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] rounded-xl px-4 py-3 text-[var(--color-text-primary)] font-bold focus:ring-2 focus:ring-brand-500" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2">Investment Risk Appetite</label>
                                        <div className="flex gap-2">
                                            {(['Low', 'Medium', 'High'] as const).map(risk => (
                                                <button
                                                    key={risk} onClick={() => setRiskAppetite(risk)} type="button"
                                                    className={clsx(
                                                        "flex-1 py-3 rounded-xl font-bold text-sm transition-all border",
                                                        riskAppetite === risk ? 'bg-brand-500 text-white border-brand-500 shadow-md' : 'bg-[var(--color-bg-secondary)] text-[var(--color-text-secondary)] border-[var(--color-border-primary)] hover:bg-[var(--color-bg-tertiary)]'
                                                    )}
                                                >
                                                    {risk}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="mt-8 pt-6 border-t border-[var(--color-border-primary)] flex items-center justify-between">
                                <label className="flex items-center gap-3 cursor-pointer">
                                    <input type="checkbox" checked={hasEmergencyFund} onChange={e => setHasEmergencyFund(e.target.checked)} className="w-5 h-5 rounded border-gray-300 text-brand-600 focus:ring-brand-500" />
                                    <span className="text-sm font-bold text-[var(--color-text-primary)]">I have an Emergency Fund (3-6x monthly expenses)</span>
                                </label>
                                <button onClick={() => setStep(2)} className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white px-6 py-3 rounded-xl font-bold transition-colors shadow-glow-brand">
                                    Next Step <ArrowRight className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    </motion.div>
                )}

                {/* STEP 2: YOUR GOALS */}
                {step === 2 && (
                    <motion.div key="step2" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-6">
                        <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                            <div className="bg-brand-50 dark:bg-brand-900/20 text-brand-700 dark:text-brand-300 px-4 py-2 rounded-lg font-bold text-sm border border-brand-200 dark:border-brand-500/20">
                                Saving Capacity: {formatCurrency(safeSavingCapacity)}/mo
                            </div>
                            <button onClick={handleAddGoal} className="flex flex-1 sm:flex-none items-center justify-center gap-2 bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] hover:border-brand-500 text-[var(--color-text-primary)] px-4 py-2 rounded-xl font-bold text-sm transition-colors shadow-sm">
                                <Plus className="w-4 h-4 text-brand-500" /> Add New Goal
                            </button>
                        </div>

                        <div className="space-y-4">
                            {goals.map((goal, index) => (
                                <div key={goal.id} className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-5 relative overflow-hidden group">
                                    
                                    <button onClick={() => handleRemoveGoal(goal.id)} className="absolute top-4 right-4 p-2 text-danger-500 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-danger-50 rounded-lg">
                                        <AlertCircle className="w-5 h-5" />
                                    </button>

                                    <div className="flex flex-col lg:flex-row gap-6">
                                        {/* Goal Identity Snapshot */}
                                        <div className="flex items-center gap-4 lg:w-1/3">
                                            <div className="w-16 h-16 bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] rounded-2xl flex items-center justify-center text-3xl">
                                                {goal.icon}
                                            </div>
                                            <div className="flex-1">
                                                <input 
                                                    type="text" value={goal.name} onChange={e => handleUpdateGoal(goal.id, 'name', e.target.value)}
                                                    className="w-full bg-transparent border-b border-transparent focus:border-brand-500 focus:outline-none text-lg font-bold text-[var(--color-text-primary)] px-0 py-1"
                                                    placeholder="Goal Name"
                                                />
                                                <select value={goal.priority} onChange={e => handleUpdateGoal(goal.id, 'priority', e.target.value)} className="mt-1 bg-[var(--color-bg-secondary)] text-[10px] font-bold uppercase tracking-wider rounded px-2 py-1 border border-[var(--color-border-primary)] text-[var(--color-text-secondary)] focus:outline-none focus:border-brand-500">
                                                    <option value="High">High Priority</option>
                                                    <option value="Medium">Medium Priority</option>
                                                    <option value="Low">Low Priority</option>
                                                </select>
                                            </div>
                                        </div>

                                        <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div className="bg-[var(--color-bg-secondary)] rounded-xl p-3 border border-[var(--color-border-primary)]">
                                                <label className="block text-[10px] font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-1">Target Amount (₹)</label>
                                                <input type="number" value={goal.targetAmount} onChange={e => handleUpdateGoal(goal.id, 'targetAmount', Number(e.target.value))} className="w-full bg-transparent border-none text-[var(--color-text-primary)] font-bold focus:outline-none text-lg" />
                                            </div>
                                            <div className="bg-[var(--color-bg-secondary)] rounded-xl p-3 border border-[var(--color-border-primary)]">
                                                <label className="block text-[10px] font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-1">Timeline (Years)</label>
                                                <input type="number" min="1" value={goal.timelineYears} onChange={e => handleUpdateGoal(goal.id, 'timelineYears', Number(e.target.value))} className="w-full bg-transparent border-none text-[var(--color-text-primary)] font-bold focus:outline-none text-lg" />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="flex justify-between items-center pt-4">
                            <button onClick={() => setStep(1)} className="text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] font-bold text-sm">Back</button>
                            <button onClick={generateAIRecommendations} className="flex items-center gap-2 bg-gradient-to-r from-brand-600 to-indigo-600 text-white px-6 py-3 rounded-xl font-bold transition-all shadow-glow-brand hover:scale-[1.02]">
                                <Sparkles className="w-4 h-4" /> Generate Masterplan
                            </button>
                        </div>
                    </motion.div>
                )}

                {/* STEP 3: AI MASTERPLAN */}
                {step === 3 && (
                    <motion.div key="step3" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="space-y-6">
                        
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            
                            {/* Feasibility Overview */}
                            <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-6 lg:col-span-1 text-center relative overflow-hidden">
                                <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--color-text-secondary)] mb-6">Masterplan Feasibility</h3>
                                <div className="h-40 relative flex flex-col items-center justify-center">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie data={chartData} cx="50%" cy="50%" innerRadius={50} outerRadius={70} dataKey="value" startAngle={180} endAngle={0} paddingAngle={2}>
                                                {chartData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                                            </Pie>
                                        </PieChart>
                                    </ResponsiveContainer>
                                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-2 text-center text-2xl font-extrabold text-[var(--color-text-primary)]">{feasibilityPercentage.toFixed(0)}%</div>
                                </div>
                                <div className="mt-2 space-y-2">
                                    <div className="bg-[var(--color-bg-secondary)] py-2 rounded-lg border border-[var(--color-border-primary)]">
                                        <p className="text-[10px] uppercase font-bold text-[var(--color-text-tertiary)] tracking-wider">Required SIP</p>
                                        <p className="font-bold text-brand-600 dark:text-brand-400">{formatCurrency(totalRequiredSip)}/mo</p>
                                    </div>
                                    <div className="bg-[var(--color-bg-secondary)] py-2 rounded-lg border border-[var(--color-border-primary)]">
                                        <p className="text-[10px] uppercase font-bold text-[var(--color-text-tertiary)] tracking-wider">Your Capacity</p>
                                        <p className="font-bold text-success-600 dark:text-success-400">{formatCurrency(safeSavingCapacity)}/mo</p>
                                    </div>
                                </div>
                                {feasibilityPercentage > 100 && (
                                    <div className="mt-4 p-3 bg-danger-50 dark:bg-danger-900/20 border border-danger-200 dark:border-danger-500/30 rounded-lg text-xs font-semibold text-danger-700 dark:text-danger-400 flex items-start gap-2 text-left">
                                        <AlertCircle className="w-5 h-5 flex-shrink-0" />
                                        Your goals are overly aggressive for your current income map. Consider extending timelines or removing low priority goals.
                                    </div>
                                )}
                            </div>

                            {/* Smart Recommendations */}
                            <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-6 lg:col-span-2 relative overflow-hidden">
                                <div className="absolute top-0 right-0 w-64 h-64 bg-brand-400/5 rounded-full blur-[80px]" />
                                <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--color-text-primary)] flex items-center gap-2 mb-6">
                                    <Sparkles className="w-5 h-5 text-brand-500" /> AI Wealth Directives
                                </h3>

                                <div className="space-y-4 relative z-10">
                                    {!hasEmergencyFund && (
                                        <div className="p-4 rounded-xl border border-warning-200 bg-warning-50/50 dark:bg-warning-900/10 dark:border-warning-500/20">
                                            <h4 className="font-bold text-warning-700 dark:text-warning-400 text-sm mb-1">Priority Zero: Emergency Fund</h4>
                                            <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">Before attacking your goals, deploy {formatCurrency(safeSavingCapacity * 0.5)} monthly into a high-yield liquid asset until you accumulate {formatCurrency(monthlyExpense * 3)}. True wealth starts with a defensive moat.</p>
                                        </div>
                                    )}

                                    <div className="p-4 rounded-xl border border-[var(--color-border-primary)] bg-[var(--color-bg-secondary)]">
                                        <h4 className="font-bold text-[var(--color-text-primary)] text-sm mb-2 flex justify-between">
                                            Asset Allocation Matrix 
                                            <span className="text-[10px] font-bold uppercase bg-brand-100 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300 px-2 py-0.5 rounded">{riskAppetite} Risk Profile</span>
                                        </h4>
                                        <div className="grid grid-cols-3 gap-2 mt-4 text-center">
                                            {riskAppetite === 'High' ? (
                                                <>
                                                    <div className="bg-white dark:bg-[#1e293b] p-3 rounded border border-gray-100 dark:border-gray-700 shadow-sm"><p className="text-xl font-black text-brand-600">75%</p><p className="text-[10px] font-bold text-gray-500 uppercase mt-1">Equity MF</p></div>
                                                    <div className="bg-white dark:bg-[#1e293b] p-3 rounded border border-gray-100 dark:border-gray-700 shadow-sm"><p className="text-xl font-black text-success-600">15%</p><p className="text-[10px] font-bold text-gray-500 uppercase mt-1">Direct Stocks</p></div>
                                                    <div className="bg-white dark:bg-[#1e293b] p-3 rounded border border-gray-100 dark:border-gray-700 shadow-sm"><p className="text-xl font-black text-gray-600">10%</p><p className="text-[10px] font-bold text-gray-500 uppercase mt-1">Debt/Gold</p></div>
                                                </>
                                            ) : riskAppetite === 'Medium' ? (
                                                <>
                                                    <div className="bg-white dark:bg-[#1e293b] p-3 rounded border border-gray-100 dark:border-gray-700 shadow-sm"><p className="text-xl font-black text-brand-600">60%</p><p className="text-[10px] font-bold text-gray-500 uppercase mt-1">Index Funds</p></div>
                                                    <div className="bg-white dark:bg-[#1e293b] p-3 rounded border border-gray-100 dark:border-gray-700 shadow-sm"><p className="text-xl font-black text-success-600">30%</p><p className="text-[10px] font-bold text-gray-500 uppercase mt-1">Hybrid/Debt</p></div>
                                                    <div className="bg-white dark:bg-[#1e293b] p-3 rounded border border-gray-100 dark:border-gray-700 shadow-sm"><p className="text-xl font-black text-gray-600">10%</p><p className="text-[10px] font-bold text-gray-500 uppercase mt-1">Gold</p></div>
                                                </>
                                            ) : (
                                                <>
                                                    <div className="bg-white dark:bg-[#1e293b] p-3 rounded border border-gray-100 dark:border-gray-700 shadow-sm"><p className="text-xl font-black text-gray-600">60%</p><p className="text-[10px] font-bold text-gray-500 uppercase mt-1">FDs / PPF</p></div>
                                                    <div className="bg-white dark:bg-[#1e293b] p-3 rounded border border-gray-100 dark:border-gray-700 shadow-sm"><p className="text-xl font-black text-brand-600">30%</p><p className="text-[10px] font-bold text-gray-500 uppercase mt-1">Large Cap MF</p></div>
                                                    <div className="bg-white dark:bg-[#1e293b] p-3 rounded border border-gray-100 dark:border-gray-700 shadow-sm"><p className="text-xl font-black text-success-600">10%</p><p className="text-[10px] font-bold text-gray-500 uppercase mt-1">Gold</p></div>
                                                </>
                                            )}
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <h4 className="font-bold text-[var(--color-text-primary)] text-sm">Actionable Plan:</h4>
                                        <ul className="text-xs text-[var(--color-text-secondary)] space-y-2 list-disc list-inside bg-[var(--color-bg-secondary)] p-4 rounded-xl border border-[var(--color-border-primary)]">
                                            {goals.map(g => (
                                                <li key={g.id}>Set up an automated SIP of <strong className="text-brand-600 dark:text-brand-400">{formatCurrency(computeGoalRequirements(g).sipAmount)}</strong> strictly tagged to "{g.name}"</li>
                                            ))}
                                            <li>Expect an average portfolio return of <strong className="text-[var(--color-text-primary)]">{computeGoalRequirements(goals[0]).expectedReturn}% p.a.</strong></li>
                                            <li>Conduct an annual portfolio rebalance to retain this ratio.</li>
                                        </ul>
                                    </div>
                                    
                                </div>
                            </div>
                        </div>
                        
                        <div className="text-center pt-8 border-t border-[var(--color-border-primary)]">
                            <button onClick={() => { setStep(1); }} className="text-sm font-bold text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)]">Start Over / Adjust Inputs</button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
};
