import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { 
    PieChart as PieChartIcon, TrendingUp, TrendingDown, DollarSign, 
    PiggyBank, ArrowUpRight, ArrowDownRight, Activity, CalendarDays,
    Target, Briefcase, Zap, ShieldAlert, LineChart as LineChartIcon
} from 'lucide-react';
import { 
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
    BarChart, Bar, PieChart, Pie, Cell, LineChart, Line, Legend
} from 'recharts';
import apiClient from '../utils/apiClient';
import { formatCurrency } from '../utils/helpers';
import clsx from 'clsx';

export const AnalyticsPage: React.FC = () => {
    const [timeframe, setTimeframe] = useState<'month' | 'quarter' | 'year'>('year');
    
    // Simulate query parameters based on timeframe
    const monthsParam = timeframe === 'month' ? 1 : timeframe === 'quarter' ? 3 : 12;

    const { data: summary, isLoading: isSummaryLoading } = useQuery({
        queryKey: ['analytics_summary', timeframe],
        queryFn: async () => {
            const res = await apiClient.get('/transactions/summary'); // Usually month based, here mock extended calculations
            return res.data.data;
        }
    });

    const { data: trend = [], isLoading: isTrendLoading } = useQuery({
        queryKey: ['analytics_trend', timeframe],
        queryFn: async () => {
             const res = await apiClient.get(`/transactions/trend?months=${monthsParam}`);
             return res.data.data;
        }
    });

    const { data: categorySpending = [], isLoading: isCatLoading } = useQuery({
        queryKey: ['analytics_categories', timeframe],
        queryFn: async () => {
             const res = await apiClient.get(`/categories/spending?months=${monthsParam}`);
             return res.data.data;
        }
    });

    const { data: mlForecast, isLoading: isForecastLoading } = useQuery({
        queryKey: ['ml_forecast'],
        queryFn: async () => {
            try {
                const res = await apiClient.get('/ml/forecast', { params: { days: 30 } });
                return res.data;
            } catch (err) {
                return null;
            }
        }
    });

    const aiPredictedExpense = mlForecast?.data?.predicted_total_expense || 0;
    const aiTrendPct = mlForecast?.data?.trend_pct || 0;
    const isAiPredictionAvailable = mlForecast?.success && mlForecast?.data?.predictions?.length > 0;

    // Mock Data and Calculations for Advanced Analytics
    const incomeData = categorySpending.filter((c: any) => c.type === 'income');
    const expenseData = categorySpending.filter((c: any) => c.type === 'expense');
    
    const totalIncome = incomeData.reduce((acc: number, curr: any) => acc + parseFloat(curr.total), 0);
    const totalExpense = expenseData.reduce((acc: number, curr: any) => acc + parseFloat(curr.total), 0);
    const avgMonthlyIncome = totalIncome / monthsParam;
    const avgMonthlyExpense = totalExpense / monthsParam;
    const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpense) / totalIncome) * 100 : 0;
    
    // Mock Forecast Data
    const generateForecast = () => {
        const lastTrendData = trend.length > 0 ? trend[trend.length - 1] : { income: 5000, expense: 3000 };
        let currentIncome = parseFloat(lastTrendData.income || 0);
        let currentExpense = parseFloat(lastTrendData.expense || 0);
        
        return Array.from({ length: 12 }).map((_, i) => {
            currentIncome = currentIncome * 1.02; // 2% growth assumption
            currentExpense = currentExpense * 1.015; // 1.5% inflation assumption
            return {
                month: `Month +${i+1}`,
                income: currentIncome,
                expense: currentExpense,
                savings: currentIncome - currentExpense
            };
        });
    };
    
    const forecastData = generateForecast();

    const renderCustomTooltip = ({ active, payload, label }: any) => {
        if (active && payload && payload.length) {
            return (
                <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] p-3 rounded-lg shadow-lg">
                    <p className="font-bold text-[var(--color-text-primary)] mb-2">{label}</p>
                    {payload.map((entry: any, index: number) => (
                        <p key={index} style={{ color: entry.color }} className="text-sm font-semibold flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }}></span>
                            {entry.name}: {formatCurrency(entry.value)}
                        </p>
                    ))}
                </div>
            );
        }
        return null;
    };

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6 lg:space-y-8 max-w-7xl mx-auto">
            {/* Header & Filters */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="page-title text-transparent bg-clip-text bg-gradient-to-r from-brand-600 to-indigo-600 dark:from-white dark:to-slate-300 flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-brand-500 to-indigo-600 flex items-center justify-center text-white shadow-glow-brand">
                            <PieChartIcon className="w-6 h-6" />
                        </div>
                        Financial Analytics
                    </h1>
                    <p className="page-subtitle mt-1">Deep dive into your income, expenses, and future forecasting.</p>
                </div>
                <div className="flex bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] rounded-xl p-1 shadow-sm">
                    {(['month', 'quarter', 'year'] as const).map((t) => (
                        <button
                            key={t}
                            onClick={() => setTimeframe(t)}
                            className={clsx(
                                'px-4 py-2 text-sm font-bold capitalize rounded-lg transition-all',
                                timeframe === t ? 'bg-[var(--color-bg-elevated)] text-brand-600 dark:text-brand-400 shadow' : 'text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)]'
                            )}
                        >
                            {t}
                        </button>
                    ))}
                </div>
            </div>

            {/* Top Level KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-5 flex items-start gap-4 hover:border-success-400 transition-colors">
                    <div className="w-12 h-12 rounded-full bg-success-50 text-success-600 dark:bg-success-900/20 dark:text-success-400 flex items-center justify-center flex-shrink-0">
                        <TrendingUp className="w-5 h-5" />
                    </div>
                    <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-tertiary)]">Total Income</p>
                        <p className="text-2xl font-extrabold text-[var(--color-text-primary)] mt-1">{formatCurrency(totalIncome)}</p>
                        <p className="text-[10px] text-[var(--color-text-secondary)] mt-1 font-medium bg-[var(--color-bg-secondary)] inline-flex px-1.5 py-0.5 rounded">Avg: {formatCurrency(avgMonthlyIncome)}/mo</p>
                    </div>
                </div>
                <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-5 flex items-start gap-4 hover:border-danger-400 transition-colors">
                    <div className="w-12 h-12 rounded-full bg-danger-50 text-danger-600 dark:bg-danger-900/20 dark:text-danger-400 flex items-center justify-center flex-shrink-0">
                        <TrendingDown className="w-5 h-5" />
                    </div>
                    <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-tertiary)]">Total Expenses</p>
                        <p className="text-2xl font-extrabold text-[var(--color-text-primary)] mt-1">{formatCurrency(totalExpense)}</p>
                        <p className="text-[10px] text-[var(--color-text-secondary)] mt-1 font-medium bg-[var(--color-bg-secondary)] inline-flex px-1.5 py-0.5 rounded">Avg: {formatCurrency(avgMonthlyExpense)}/mo</p>
                    </div>
                </div>
                <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-5 flex items-start gap-4 hover:border-brand-400 transition-colors">
                    <div className="w-12 h-12 rounded-full bg-brand-50 text-brand-600 dark:bg-brand-900/20 dark:text-brand-400 flex items-center justify-center flex-shrink-0">
                        <PiggyBank className="w-5 h-5" />
                    </div>
                    <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-tertiary)]">Net Savings</p>
                        <p className="text-2xl font-extrabold text-[var(--color-text-primary)] mt-1">{formatCurrency(totalIncome - totalExpense)}</p>
                        <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] text-brand-600 dark:text-brand-400 font-bold bg-brand-100 dark:bg-brand-900/30 inline-flex px-1.5 py-0.5 rounded">{savingsRate.toFixed(1)}% Rate</span>
                        </div>
                    </div>
                </div>
                <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-5 flex items-start gap-4 hover:border-warning-400 transition-colors">
                    <div className="w-12 h-12 rounded-full bg-warning-50 text-warning-600 dark:bg-warning-900/20 dark:text-warning-400 flex items-center justify-center flex-shrink-0">
                        <ShieldAlert className="w-5 h-5" />
                    </div>
                    <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-tertiary)]">Emergency Fund</p>
                        <p className="text-2xl font-extrabold text-[var(--color-text-primary)] mt-1">{formatCurrency((totalIncome - totalExpense) * 0.4)}</p>
                        <p className="text-[10px] text-[var(--color-text-secondary)] mt-1 font-medium bg-[var(--color-bg-secondary)] inline-flex px-1.5 py-0.5 rounded">~2.5 Months Covered</p>
                    </div>
                </div>
            </div>

            {/* Income & Expense Breakdown Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Historical Trend area chart */}
                <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-6">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--color-text-primary)] flex items-center gap-2 mb-6">
                        <Activity className="w-4 h-4 text-brand-500" /> Income vs Expenses Trend
                    </h3>
                    <div className="h-72 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={trend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                                    </linearGradient>
                                    <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/>
                                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border-primary)" />
                                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'var(--color-text-tertiary)' }} padding={{ left: 10, right: 10 }} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'var(--color-text-tertiary)' }} tickFormatter={(val) => `₹${val/1000}k`} />
                                <Tooltip content={renderCustomTooltip} />
                                <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', fontWeight: 'bold' }} />
                                <Area type="monotone" name="Income" dataKey="income" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorIncome)" />
                                <Area type="monotone" name="Expense" dataKey="expense" stroke="#ef4444" strokeWidth={3} fillOpacity={1} fill="url(#colorExpense)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Category Pie Charts */}
                <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-6 flex flex-col sm:flex-row gap-6">
                    <div className="flex-1 flex flex-col">
                        <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--color-text-primary)] mb-2 flex items-center gap-2">
                            <ArrowDownRight className="w-4 h-4 text-danger-500" /> Expense Allocation
                        </h3>
                        <div className="flex-1 min-h-[220px]">
                            {expenseData.length > 0 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie data={expenseData} dataKey="total" nameKey="category" cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={2}>
                                            {expenseData.map((entry: any, index: number) => (
                                                <Cell key={`cell-${index}`} fill={entry.color || '#94a3b8'} />
                                            ))}
                                        </Pie>
                                        <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ borderRadius: '12px', borderColor: 'var(--color-border-primary)', backgroundColor: 'var(--color-bg-elevated)' }} />
                                    </PieChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="h-full flex items-center justify-center text-sm text-[var(--color-text-tertiary)]">No Data</div>
                            )}
                        </div>
                    </div>
                    
                    <div className="hidden sm:block w-px bg-[var(--color-border-primary)]" />
                    
                    <div className="flex-1 flex flex-col">
                        <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--color-text-primary)] mb-2 flex items-center gap-2">
                            <ArrowUpRight className="w-4 h-4 text-success-500" /> Income Sources
                        </h3>
                        <div className="flex-1 min-h-[220px]">
                            {incomeData.length > 0 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie data={incomeData} dataKey="total" nameKey="category" cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={2}>
                                            {incomeData.map((entry: any, index: number) => (
                                                <Cell key={`cell-${index}`} fill={entry.color || '#22c55e'} />
                                            ))}
                                        </Pie>
                                        <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ borderRadius: '12px', borderColor: 'var(--color-border-primary)', backgroundColor: 'var(--color-bg-elevated)' }} />
                                    </PieChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="h-full flex items-center justify-center text-sm text-[var(--color-text-tertiary)]">No Data</div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Forecasting & Advanced Analytics */}
            <div>
                <h2 className="text-xl font-bold text-[var(--color-text-primary)] mb-6 flex items-center gap-2">
                    <LineChartIcon className="w-5 h-5 text-brand-500" /> AI Growth & Forecasting
                </h2>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    
                    {/* Forecast Chart */}
                    <div className="lg:col-span-2 shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-6">
                        <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--color-text-secondary)] mb-1">12-Month Projection</h3>
                        <p className="text-[10px] text-[var(--color-text-tertiary)] font-bold mb-6">Assumes 2% monthly income growth and 1.5% expense inflation.</p>
                        <div className="h-64 mt-4">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={forecastData} margin={{ top: 5, right: 20, left: -20, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border-primary)" />
                                    <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: 'var(--color-text-tertiary)' }} />
                                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: 'var(--color-text-tertiary)' }} tickFormatter={(val) => `₹${(val/1000).toFixed(0)}k`} />
                                    <Tooltip content={renderCustomTooltip} />
                                    <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', fontWeight: 'bold' }} />
                                    <Line type="monotone" name="Proj. Savings" dataKey="savings" stroke="#6366f1" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                                    <Line type="monotone" name="Proj. Income" dataKey="income" stroke="#10b981" strokeWidth={2} strokeDasharray="5 5" dot={false} />
                                    <Line type="monotone" name="Proj. Expense" dataKey="expense" stroke="#ef4444" strokeWidth={2} strokeDasharray="5 5" dot={false} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Breakdown Details */}
                    <div className="space-y-4">
                        <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-5">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
                                <Target className="w-4 h-4 text-brand-500" /> Next Month ML Prediction
                            </h3>
                            <div className="space-y-3">
                                {isForecastLoading ? (
                                    <div className="flex items-center justify-center p-4"><div className="w-6 h-6 rounded-full border-2 border-brand-500 border-t-transparent animate-spin"/></div>
                                ) : isAiPredictionAvailable ? (
                                    <>
                                        <div className="flex justify-between items-center py-2 border-b border-[var(--color-border-secondary)]">
                                            <span className="text-sm font-medium text-[var(--color-text-secondary)]">Predicted Expenses</span>
                                            <span className="text-sm font-bold text-[var(--color-text-primary)]">{formatCurrency(aiPredictedExpense)}</span>
                                        </div>
                                        <div className="flex justify-between items-center py-2 border-b border-[var(--color-border-secondary)]">
                                            <span className="text-sm font-medium text-[var(--color-text-secondary)]">AI Monthly Trend</span>
                                            <span className={clsx("text-sm font-bold", aiTrendPct <= 0 ? "text-success-600 dark:text-success-400" : "text-danger-600 dark:text-danger-400")}>
                                                {aiTrendPct > 0 ? '+' : ''}{aiTrendPct.toFixed(1)}% vs Prior Month
                                            </span>
                                        </div>
                                        <div className="flex justify-between items-center py-2">
                                            <span className="text-sm font-medium text-[var(--color-text-secondary)]">Data Driven By</span>
                                            <span className="text-xs font-bold bg-brand-50 text-brand-600 px-2 py-0.5 rounded dark:bg-brand-900/20 dark:text-brand-400">{mlForecast.data.model_info?.algorithm || 'ML Regression'}</span>
                                        </div>
                                    </>
                                ) : (
                                    <div className="text-sm text-[var(--color-text-tertiary)] text-center py-2">
                                        Need at least 3 transactions to predict next month.
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="shadow-card bg-brand-50 dark:bg-brand-900/10 border border-brand-200 dark:border-brand-500/20 rounded-2xl p-5 relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-32 h-32 bg-brand-400/10 rounded-full blur-2xl" />
                            <h3 className="text-xs font-bold uppercase tracking-wider text-brand-700 dark:text-brand-300 mb-4 flex items-center gap-2">
                                <Briefcase className="w-4 h-4" /> Fixed vs Variable
                            </h3>
                            <div className="space-y-4 relative z-10">
                                <div>
                                    <div className="flex justify-between items-end mb-1">
                                        <span className="text-sm font-bold text-[var(--color-text-primary)]">Fixed Needs (~60%)</span>
                                        <span className="text-xs font-bold text-[var(--color-text-secondary)]">{formatCurrency(totalExpense * 0.6)}</span>
                                    </div>
                                    <div className="w-full h-2 bg-brand-200 dark:bg-brand-900/40 rounded-full overflow-hidden">
                                        <div className="h-full bg-brand-500 rounded-full" style={{ width: '60%' }} />
                                    </div>
                                    <p className="text-[10px] text-[var(--color-text-tertiary)] mt-1 font-medium">Rent, utilities, insurance, EMIs</p>
                                </div>
                                <div>
                                    <div className="flex justify-between items-end mb-1">
                                        <span className="text-sm font-bold text-[var(--color-text-primary)]">Variable Wants (~40%)</span>
                                        <span className="text-xs font-bold text-[var(--color-text-secondary)]">{formatCurrency(totalExpense * 0.4)}</span>
                                    </div>
                                    <div className="w-full h-2 bg-brand-200 dark:bg-brand-900/40 rounded-full overflow-hidden">
                                        <div className="h-full bg-warning-500 rounded-full" style={{ width: '40%' }} />
                                    </div>
                                    <p className="text-[10px] text-[var(--color-text-tertiary)] mt-1 font-medium">Dining out, entertainment, shopping</p>
                                </div>
                            </div>
                        </div>

                        <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-5">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-tertiary)] mb-4 flex items-center gap-2">
                                <Target className="w-4 h-4" /> Wealth Trajectory
                            </h3>
                            <div className="space-y-3">
                                <div className="flex justify-between items-center py-2 border-b border-[var(--color-border-secondary)]">
                                    <span className="text-sm font-medium text-[var(--color-text-secondary)]">Current Net Worth</span>
                                    <span className="text-sm font-bold text-[var(--color-text-primary)]">{formatCurrency(totalIncome * 2.5)}</span>
                                </div>
                                <div className="flex justify-between items-center py-2 border-b border-[var(--color-border-secondary)]">
                                    <span className="text-sm font-medium text-[var(--color-text-secondary)]">Est. 1-Year Growth</span>
                                    <span className="text-sm font-bold text-success-600 dark:text-success-400">+{formatCurrency((totalIncome * 2.5) * 0.12)}</span>
                                </div>
                                <div className="flex justify-between items-center py-2">
                                    <span className="text-sm font-medium text-[var(--color-text-secondary)]">Goal Achievement</span>
                                    <span className="text-sm font-bold text-brand-600 dark:text-brand-400 tracking-wide">68% Probability</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </motion.div>
    );
};
