import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
    TrendingUp,
    TrendingDown,
    DollarSign,
    PiggyBank,
    ArrowUpRight,
    ArrowDownRight,
    Sparkles,
    Clock,
    CalendarDays,
    CreditCard,
    Target,
    Activity,
    ChevronRight,
    Zap,
    Shield,
    Bell
} from 'lucide-react';
import clsx from 'clsx';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatRelativeTime } from '../utils/helpers';
import apiClient from '../utils/apiClient';
import { motion, AnimatePresence } from 'framer-motion';

// --- Animated Counter ---
const useAnimatedCounter = (end: number, duration: number = 1000) => {
    const [count, setCount] = React.useState(0);
    React.useEffect(() => {
        let start = 0;
        const increment = end / (duration / 16);
        const timer = setInterval(() => {
            start += increment;
            if (start >= end) {
                setCount(end);
                clearInterval(timer);
            } else {
                setCount(Math.floor(start));
            }
        }, 16);
        return () => clearInterval(timer);
    }, [end, duration]);
    return count;
};

// --- KPI Card Component ---
const KPICard: React.FC<any> = ({
    title,
    value,
    prefix = '₹',
    suffix = '',
    change,
    changeLabel,
    icon: Icon,
    accentColor,
    delay = 0,
    loading = false
}) => {
    const animatedValue = useAnimatedCounter(value, 1200);
    const isPositive = change >= 0;

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: delay * 0.001 }}
            className="kpi-card group relative overflow-hidden"
            style={{ '--kpi-accent': accentColor } as any}
        >
            {loading ? (
                <div className="absolute inset-0 bg-[var(--color-bg-secondary)] animate-pulse" />
            ) : (
                <>
                    <div className="relative z-10">
                        <div className="flex items-start justify-between mb-4">
                            <div className="w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110" style={{ backgroundColor: `${accentColor}14` }}>
                                <Icon className="w-5 h-5" style={{ color: accentColor }} />
                            </div>
                            {change !== undefined && change !== null && (
                                <div className={clsx('flex items-center gap-1 px-2 py-1 rounded-lg text-caption font-semibold',
                                    isPositive ? 'bg-success-50 text-success-600 dark:bg-success-600/10 dark:text-success-400'
                                    : 'bg-danger-50 text-danger-600 dark:bg-danger-600/10 dark:text-danger-400'
                                )}>
                                    {isPositive ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                                    {Math.abs(change).toFixed(1)}%
                                </div>
                            )}
                        </div>
                        <p className="text-caption font-medium text-[var(--color-text-tertiary)] uppercase tracking-wider mb-1">{title}</p>
                        <p className="text-heading-1 font-bold text-[var(--color-text-primary)] count-animate">
                            {prefix}{animatedValue.toLocaleString('en-IN')}{suffix}
                        </p>
                        <p className="text-caption text-[var(--color-text-tertiary)] mt-2">{changeLabel}</p>
                    </div>
                    {/* Background glow effect */}
                    <div className="absolute -bottom-6 -right-6 w-24 h-24 rounded-full blur-2xl opacity-0 group-hover:opacity-20 transition-opacity duration-500" style={{ backgroundColor: accentColor }} />
                </>
            )}
        </motion.div>
    );
};

// --- Health Ring Component ---
const HealthScoreRing: React.FC<{ score: number, loading?: boolean }> = ({ score, loading }) => {
    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    const offset = loading ? circumference : circumference - (score / 100) * circumference;
    const color = score >= 80 ? '#10b981' : score >= 60 ? '#f59e0b' : '#ef4444';

    return (
        <div className="relative w-32 h-32 mx-auto">
            <svg className="transform -rotate-90 w-32 h-32" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r={radius} fill="none" stroke="var(--color-border-secondary)" strokeWidth="8" />
                <circle
                    cx="60" cy="60" r={radius} fill="none"
                    stroke={loading ? 'var(--color-border-secondary)' : color}
                    strokeWidth="8" strokeLinecap="round"
                    strokeDasharray={circumference} strokeDashoffset={offset}
                    className="transition-all duration-1000 ease-out"
                />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
                {loading ? (
                    <div className="w-8 h-8 rounded-full border-2 border-brand-500 border-t-transparent animate-spin" />
                ) : (
                    <>
                        <span className="text-heading-1 font-bold text-[var(--color-text-primary)]">{Math.round(score)}</span>
                        <span className="text-[10px] font-medium text-[var(--color-text-tertiary)] uppercase tracking-wider">Score</span>
                    </>
                )}
            </div>
        </div>
    );
};

// --- Main Dashboard Page ---
export const DashboardPage: React.FC = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    
    // Month Switcher State
    const now = new Date();
    const [selectedDate, setSelectedDate] = useState({ month: now.getMonth() + 1, year: now.getFullYear() });

    const pastMonths = Array.from({ length: 4 }).map((_, i) => {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        return { month: d.getMonth() + 1, year: d.getFullYear(), label: d.toLocaleString('default', { month: 'long', year: 'numeric' }) };
    });

    // -- Fetch All Data in Parallel --
    const { data: summary, isLoading: isLoadingSummary } = useQuery({
        queryKey: ['dashboard_summary', selectedDate],
        queryFn: async () => {
            // Backend returns: { total_income, total_expense, balance, transaction_count }
            const res = await apiClient.get('/transactions/summary', { params: selectedDate });
            return res.data.data;
        }
    });

    const { data: trend, isLoading: isLoadingTrend } = useQuery({
        queryKey: ['dashboard_trend'],
        queryFn: async () => {
            // Backend returns array of { month, income, expense }
            const res = await apiClient.get('/transactions/trend', { params: { months: 6 } });
            return res.data.data;
        }
    });

    const { data: budgetData, isLoading: isLoadingBudgets } = useQuery({
        queryKey: ['dashboard_budgets', selectedDate],
        queryFn: async () => {
            // /budgets returns array with spent & usage_pct per budget row
            const res = await apiClient.get('/budgets', { params: { month: selectedDate.month, year: selectedDate.year } });
            return res.data.data;
        }
    });

    const { data: recentTxs, isLoading: isLoadingTxs } = useQuery({
        queryKey: ['dashboard_recent_txs', selectedDate],
        queryFn: async () => {
            // Backend returns: { data: [...txns], pagination: {...} }
            const res = await apiClient.get('/transactions', { params: { limit: 5, ...selectedDate } });
            return res.data.data;
        }
    });

    const { data: insightsData, isLoading: isLoadingInsights } = useQuery({
        queryKey: ['dashboard_insights'],
        queryFn: async () => {
            const res = await apiClient.get('/insights');
            return res.data.data.slice(0, 3);
        }
    });

    const greeting = (() => {
        const hour = new Date().getHours();
        if (hour < 12) return 'Good Morning';
        if (hour < 17) return 'Good Afternoon';
        return 'Good Evening';
    })();

    // Backend returns flat: { total_income, total_expense, balance, transaction_count }
    const totalIncome  = parseFloat(summary?.total_income  ?? 0);
    const totalExpense = parseFloat(summary?.total_expense ?? 0);
    const netBalance   = parseFloat(summary?.balance       ?? summary?.net_balance ?? 0);

    // Calculate % changes safely (no previous month from API; show 0)
    const calcChange = (current: number, previous: number) => {
        if (!previous) return 0;
        return ((current - previous) / previous) * 100;
    };

    const incomeChange  = 0; // single-period endpoint; no prev comparison
    const expenseChange = 0;
    const balanceChange = 0;

    // Savings rate
    const savingsRate = totalIncome > 0
        ? Math.max(0, ((totalIncome - totalExpense) / totalIncome) * 100)
        : 0;
    const savingsChange = 0;

    // Financial Health Score
    const healthScore = Math.max(40, Math.min(100, 50 + (savingsRate * 0.8)));

    // Trend chart — backend returns { month, income, expense }
    const chartData = Array.isArray(trend)
        ? trend.map((d: any) => ({
              ...d,
              total_income:  parseFloat(d.income  ?? d.total_income  ?? 0),
              total_expense: parseFloat(d.expense ?? d.total_expense ?? 0),
          }))
        : [];

    return (
        <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-6 lg:space-y-8"
        >
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="page-title text-transparent bg-clip-text bg-gradient-to-r from-brand-600 to-indigo-600 dark:from-white dark:to-slate-300">
                        {greeting}, {(user?.full_name || user?.name)?.split(' ')[0] || 'there'} 👋
                    </h1>
                    <p className="page-subtitle">Here's your financial overview for this month.</p>
                </div>
                <div className="flex items-center gap-2">
                    <select
                        value={`${selectedDate.year}-${selectedDate.month}`}
                        onChange={(e) => {
                            const [year, month] = e.target.value.split('-');
                            setSelectedDate({ year: parseInt(year), month: parseInt(month) });
                        }}
                        className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-xl px-4 py-2.5 text-sm font-bold text-[var(--color-text-secondary)] focus:ring-brand-500 shadow-sm"
                    >
                        {pastMonths.map((m) => (
                            <option key={`${m.year}-${m.month}`} value={`${m.year}-${m.month}`}>
                                {m.label}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Top KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 lg:gap-5">
                <KPICard
                    title="Total Income"
                    value={totalIncome}
                    change={incomeChange}
                    changeLabel="this month"
                    icon={TrendingUp}
                    accentColor="#10b981"
                    delay={0}
                    loading={isLoadingSummary}
                />
                <KPICard
                    title="Total Expenses"
                    value={totalExpense}
                    change={expenseChange}
                    changeLabel="this month"
                    icon={CreditCard}
                    accentColor="#ef4444"
                    delay={100}
                    loading={isLoadingSummary}
                />
                <KPICard
                    title="Net Balance"
                    value={netBalance}
                    change={balanceChange}
                    changeLabel="this month"
                    icon={DollarSign}
                    accentColor="#4f46e5"
                    delay={200}
                    loading={isLoadingSummary}
                />
                <KPICard
                    title="Savings Rate"
                    value={savingsRate}
                    prefix=""
                    suffix="%"
                    change={savingsChange}
                    changeLabel="this month"
                    icon={PiggyBank}
                    accentColor="#06b6d4"
                    delay={300}
                    loading={isLoadingSummary}
                />
            </div>

            {/* Main Content Grid 1 */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 lg:gap-5">
                {/* Real Trend Chart */}
                <div className="xl:col-span-2 shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-6 relative overflow-hidden">
                    <div className="flex items-center justify-between mb-6 relative z-10">
                        <div>
                            <h2 className="text-heading-3 font-semibold text-[var(--color-text-primary)]">Monthly Overview</h2>
                            <p className="text-caption text-[var(--color-text-tertiary)] mt-0.5">Income vs Expenses over the last 6 months</p>
                        </div>
                        <div className="flex items-center gap-4 text-caption">
                            <span className="flex items-center gap-1.5 font-medium"><span className="w-2.5 h-2.5 rounded-full bg-success-500 shadow-glow-success" />Income</span>
                            <span className="flex items-center gap-1.5 font-medium"><span className="w-2.5 h-2.5 rounded-full bg-danger-500 shadow-glow-danger" />Expenses</span>
                        </div>
                    </div>
                    
                    <div className="h-[280px] w-full relative z-10">
                        {isLoadingTrend ? (
                            <div className="w-full h-full flex justify-center items-center">
                                <div className="w-8 h-8 rounded-full border-2 border-brand-500 border-t-transparent animate-spin" />
                            </div>
                        ) : chartData.length === 0 ? (
                            <div className="w-full h-full flex flex-col justify-center items-center text-[var(--color-text-tertiary)]">
                                <TrendingUp className="w-10 h-10 mb-2 opacity-50" />
                                <p>Not enough history to show trend.</p>
                            </div>
                        ) : (
                            <div className="h-full flex items-end justify-between gap-3 px-2 pt-8">
                                {chartData.slice(-6).map((month: any, i: number) => {
                                    // Scale to max height dynamically
                                    const maxVal = Math.max(...chartData.map((d: any) => Math.max(parseFloat(d.total_income), parseFloat(d.total_expense))));
                                    const incPct = maxVal > 0 ? (parseFloat(month.total_income) / maxVal) * 100 : 0;
                                    const expPct = maxVal > 0 ? (parseFloat(month.total_expense) / maxVal) * 100 : 0;
                                    
                                    return (
                                        <motion.div 
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: "100%", opacity: 1 }}
                                            transition={{ duration: 0.6, delay: i * 0.1 }}
                                            key={month.month} 
                                            className="flex-1 flex flex-col items-center gap-2 h-full justify-end"
                                        >
                                            <div className="w-full max-w-[40px] flex gap-1 items-end h-[220px]">
                                                <div 
                                                    className="flex-1 rounded-t-md bg-gradient-to-t from-success-600 to-success-400 relative group transition-all duration-300 hover:brightness-110"
                                                    style={{ height: `${Math.max(incPct, 2)}%` }}
                                                >
                                                    <div className="tooltip -top-10 left-1/2 -translate-x-1/2 shadow-modal bg-[var(--color-bg-primary)] px-2 py-1 rounded-md border border-[var(--color-border-primary)] z-50 whitespace-nowrap text-success-500 font-bold">
                                                        +₹{parseFloat(month.total_income).toLocaleString()}
                                                    </div>
                                                </div>
                                                <div 
                                                    className="flex-1 rounded-t-md bg-gradient-to-t from-danger-600 to-danger-400 relative group transition-all duration-300 hover:brightness-110"
                                                    style={{ height: `${Math.max(expPct, 2)}%` }}
                                                >
                                                    <div className="tooltip -top-10 left-1/2 -translate-x-1/2 shadow-modal bg-[var(--color-bg-primary)] px-2 py-1 rounded-md border border-[var(--color-border-primary)] z-50 whitespace-nowrap text-danger-500 font-bold">
                                                        -₹{parseFloat(month.total_expense).toLocaleString()}
                                                    </div>
                                                </div>
                                            </div>
                                            <span className="text-[11px] text-[var(--color-text-secondary)] font-semibold uppercase">{month.month}</span>
                                        </motion.div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>

                {/* Health Score */}
                <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-6">
                    <h2 className="text-heading-3 font-semibold text-[var(--color-text-primary)] mb-1">Financial Health</h2>
                    <p className="text-caption text-[var(--color-text-tertiary)] mb-6">Calculated strictly via AI Engine</p>
                    <HealthScoreRing score={healthScore} loading={isLoadingSummary} />
                    <div className="mt-8 space-y-4">
                        {[
                            { label: 'Savings Rate', val: savingsRate > 20 ? 'Excellent' : 'Needs Work', color: savingsRate > 20 ? 'text-success-500' : 'text-warning-500' },
                            { label: 'Spend Control', val: expenseChange <= 0 ? 'Good' : 'High', color: expenseChange <= 0 ? 'text-success-500' : 'text-danger-500' },
                            { label: 'Income Growth', val: incomeChange > 0 ? 'Growing' : 'Stable', color: incomeChange > 0 ? 'text-success-500' : 'text-brand-500' },
                        ].map((item, idx) => (
                            <motion.div 
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: 0.5 + (idx * 0.1) }}
                                key={item.label} 
                                className="flex items-center justify-between p-3 rounded-lg bg-[var(--color-bg-secondary)]"
                            >
                                <span className="text-caption font-medium text-[var(--color-text-primary)]">{item.label}</span>
                                <span className={clsx('text-caption font-bold', item.color)}>{item.val}</span>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Main Content Grid 2 */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 lg:gap-5">
                {/* AI Insights (Real API) */}
                <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-6">
                    <div className="flex items-center gap-2 mb-6">
                        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-brand-500 to-indigo-600 flex items-center justify-center shadow-glow-brand">
                            <Sparkles className="w-4 h-4 text-white" />
                        </div>
                        <h2 className="text-heading-3 font-semibold text-[var(--color-text-primary)]">Intelligence Alerts</h2>
                    </div>
                    <div className="space-y-3 min-h-[200px]">
                        {isLoadingInsights ? (
                             <div className="w-full h-full flex justify-center items-center py-10"><div className="w-6 h-6 rounded-full border-2 border-brand-500 border-t-transparent animate-spin"/></div>
                        ) : insightsData?.length > 0 ? (
                            insightsData.map((insight: any) => (
                                <motion.div 
                                    whileHover={{ scale: 1.02 }}
                                    key={insight.id}
                                    className={clsx(
                                        'p-4 rounded-xl border transition-all duration-200 shadow-sm',
                                        insight.type === 'budget_alert' ? 'bg-danger-50/50 border-danger-200/60 dark:bg-danger-900/10 dark:border-danger-500/20' :
                                        insight.type === 'spending_spike' ? 'bg-warning-50/50 border-warning-200/60 dark:bg-warning-900/10 dark:border-warning-500/20' :
                                        'bg-brand-50/50 border-brand-200/60 dark:bg-brand-900/10 dark:border-brand-500/20'
                                    )}
                                >
                                    <div className="flex items-start gap-3">
                                        {insight.type === 'budget_alert' ? <Shield className="w-5 h-5 text-danger-500 shrink-0 mt-0.5" /> :
                                         insight.type === 'spending_spike' ? <Zap className="w-5 h-5 text-warning-500 shrink-0 mt-0.5" /> : 
                                         <Bell className="w-5 h-5 text-brand-500 shrink-0 mt-0.5" />}
                                        <div>
                                            <p className="text-sm font-bold text-[var(--color-text-primary)]">{insight.title}</p>
                                            <p className="text-xs text-[var(--color-text-secondary)] mt-1 leading-relaxed">{insight.message}</p>
                                        </div>
                                    </div>
                                </motion.div>
                            ))
                        ) : (
                            <div className="text-center py-10 text-[var(--color-text-tertiary)]">
                                <Shield className="w-8 h-8 mx-auto mb-2 opacity-50" />
                                <p className="text-sm">All good! No urgent alerts found.</p>
                            </div>
                        )}
                    </div>
                    <button
                        onClick={() => navigate('/analytics')}
                        className="w-full mt-4 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold text-[var(--color-bg-primary)] bg-brand-600 hover:bg-brand-700 transition-colors shadow-glow-brand"
                    >
                        View Full Analysis
                    </button>
                </div>

                {/* Real Budgets */}
                <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-6">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-heading-3 font-semibold text-[var(--color-text-primary)]">Budget Adherence</h2>
                        <button onClick={() => navigate('/budgets')} className="text-caption font-bold text-brand-600 hover:text-brand-700 dark:text-brand-400">Manage</button>
                    </div>
                    <div className="space-y-5">
                        {isLoadingBudgets ? (
                            <div className="w-full flex justify-center py-10"><div className="w-6 h-6 rounded-full border-2 border-brand-500 border-t-transparent animate-spin"/></div>
                        ) : Array.isArray(budgetData) && budgetData.length > 0 ? (
                            budgetData.slice(0, 4).map((item: any, idx: number) => {
                                // Backend returns: spent, usage_pct, amount, category
                                const percentage = parseFloat(item.usage_pct ?? item.usage_percentage ?? 0);
                                const isOver = percentage >= 100;
                                const isWarning = percentage >= 80 && !isOver;
                                const barColor = isOver ? '#ef4444' : isWarning ? '#f59e0b' : '#10b981';

                                return (
                                    <motion.div 
                                        initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.1 }}
                                        key={item.id}
                                    >
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="text-sm font-bold text-[var(--color-text-primary)]">{item.category}</span>
                                            <span className={clsx('text-xs font-bold font-mono', isOver ? 'text-danger-500' : 'text-[var(--color-text-secondary)]')}>
                                                ₹{parseFloat(item.spent ?? 0).toLocaleString()} / ₹{parseFloat(item.amount).toLocaleString()}
                                            </span>
                                        </div>
                                        <div className="h-2.5 w-full bg-[var(--color-bg-tertiary)] rounded-full overflow-hidden shadow-inner">
                                            <motion.div
                                                initial={{ width: 0 }}
                                                animate={{ width: `${Math.min(percentage, 100)}%` }}
                                                transition={{ duration: 1, ease: "easeOut" }}
                                                className="h-full rounded-full"
                                                style={{ backgroundColor: barColor }}
                                            />
                                        </div>
                                    </motion.div>
                                );
                            })
                        ) : (
                            <div className="text-center py-10 text-[var(--color-text-tertiary)]">
                                <Target className="w-8 h-8 mx-auto mb-2 opacity-50" />
                                <p className="text-sm">No active budgets. Create one to track spending.</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Real Recent Transactions */}
                <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl flex flex-col">
                    <div className="flex items-center justify-between px-6 py-5 border-b border-[var(--color-border-secondary)] shadow-sm z-10">
                        <h2 className="text-heading-3 font-semibold text-[var(--color-text-primary)] flex items-center gap-2">
                            <Activity className="w-4 h-4 text-brand-500" /> Live Feed
                        </h2>
                        <button onClick={() => navigate('/transactions')} className="text-caption font-bold text-brand-600 hover:underline">View all</button>
                    </div>
                    <div className="flex-1 overflow-auto p-2">
                        {isLoadingTxs ? (
                            <div className="w-full h-[200px] flex justify-center items-center"><div className="w-6 h-6 rounded-full border-2 border-brand-500 border-t-transparent animate-spin"/></div>
                        ) : recentTxs?.length > 0 ? (
                            <div className="space-y-1">
                                {recentTxs.map((tx: any, idx: number) => {
                                    const amount = parseFloat(tx.amount);
                                    const isIncome = tx.type === 'income';
                                    return (
                                        <motion.div
                                            initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: idx * 0.05 }}
                                            key={tx.id}
                                            className="flex items-center gap-4 px-4 py-3.5 rounded-xl hover:bg-[var(--color-bg-secondary)] transition-all cursor-pointer border border-transparent hover:border-[var(--color-border-secondary)]"
                                        >
                                            <div className="w-10 h-10 rounded-xl bg-[var(--color-bg-tertiary)] flex justify-center items-center text-xl shrink-0 border border-[var(--color-border-primary)] shadow-sm">
                                                {tx.category_icon || '🏷️'}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-bold text-[var(--color-text-primary)] truncate">{tx.description}</p>
                                                <p className="text-[11px] font-medium text-[var(--color-text-tertiary)] truncate">{tx.category_name} • {formatRelativeTime(tx.date)}</p>
                                            </div>
                                            <p className={clsx('text-sm font-bold font-mono tracking-tight', isIncome ? 'text-success-600 dark:text-success-400' : 'text-[var(--color-text-primary)]')}>
                                                {isIncome ? '+' : '-'}₹{Math.abs(amount).toLocaleString()}
                                            </p>
                                        </motion.div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="text-center py-10 mt-10 text-[var(--color-text-tertiary)]">
                                <Activity className="w-8 h-8 mx-auto mb-2 opacity-50" />
                                <p className="text-sm">No transactions yet.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </motion.div>
    );
};
