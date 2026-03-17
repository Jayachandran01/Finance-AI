import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
    BarChart3,
    Download,
    Calendar,
    PieChart,
    TrendingUp,
    TrendingDown,
    Loader2,
    Filter
} from 'lucide-react';
import clsx from 'clsx';
import { formatCurrency } from '../utils/helpers';
import apiClient from '../utils/apiClient';
import toast from 'react-hot-toast';

export const ReportsPage: React.FC = () => {
    const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });

    const { data, isLoading } = useQuery({
        queryKey: ['reports_summary', dateRange],
        queryFn: async () => {
            const params = new URLSearchParams();
            if (dateRange.startDate) params.append('startDate', dateRange.startDate);
            if (dateRange.endDate) params.append('endDate', dateRange.endDate);
            const res = await apiClient.get(`/reports/summary?${params.toString()}`);
            return res.data.data;
        }
    });

    const handleExport = async () => {
        try {
            const params = new URLSearchParams();
            if (dateRange.startDate) params.append('startDate', dateRange.startDate);
            if (dateRange.endDate) params.append('endDate', dateRange.endDate);
            
            const res = await apiClient.get(`/reports/export/csv?${params.toString()}`, { responseType: 'blob' });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `finance_report_${new Date().toISOString().split('T')[0]}.csv`);
            document.body.appendChild(link);
            link.click();
            link.parentNode?.removeChild(link);
            toast.success('Report exported successfully');
        } catch (error) {
            toast.error('Failed to export report');
        }
    };

    const summary = data?.summary || { total_income: 0, total_expense: 0, transaction_count: 0 };
    const byCategory = data?.by_category || [];
    const byMonth = data?.by_month || [];

    const incomeCategories = byCategory.filter((c: any) => c.type === 'income');
    const expenseCategories = byCategory.filter((c: any) => c.type === 'expense');

    const maxMonthlyAmount = Math.max(...byMonth.map((m: any) => Math.max(parseFloat(m.income), parseFloat(m.expense))), 1);
    const maxCategoryAmount = Math.max(...expenseCategories.map((c: any) => parseFloat(c.total)), 1);

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6 lg:space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--color-border-primary)] pb-6">
                <div>
                    <h1 className="page-title text-transparent bg-clip-text bg-gradient-to-r from-brand-600 to-indigo-600 dark:from-white dark:to-slate-300">Financial Reports</h1>
                    <p className="page-subtitle">Analyze your spending patterns and financial health.</p>
                </div>
                <div className="flex items-center gap-3">
                    <button onClick={handleExport} className="btn-secondary flex items-center gap-2 text-sm">
                        <Download className="w-4 h-4" /> Export CSV
                    </button>
                </div>
            </div>

            {/* Filters */}
            <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-4 flex flex-col md:flex-row items-center gap-4">
                <div className="flex items-center gap-2 text-[var(--color-text-secondary)] font-bold uppercase tracking-wider text-xs">
                    <Filter className="w-4 h-4" /> Date Range:
                </div>
                <div className="flex items-center gap-2 flex-1 w-full md:w-auto">
                    <input 
                        type="date" 
                        value={dateRange.startDate} 
                        onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
                        className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border-primary)] rounded-lg px-3 py-2 text-sm focus:ring-brand-500 font-medium text-[var(--color-text-primary)]"
                    />
                    <span className="text-[var(--color-text-tertiary)] font-bold">to</span>
                    <input 
                        type="date" 
                        value={dateRange.endDate} 
                        onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
                        className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border-primary)] rounded-lg px-3 py-2 text-sm focus:ring-brand-500 font-medium text-[var(--color-text-primary)]"
                    />
                </div>
                {(dateRange.startDate || dateRange.endDate) && (
                    <button onClick={() => setDateRange({ startDate: '', endDate: '' })} className="text-xs font-bold text-brand-600 hover:text-brand-700">Clear</button>
                )}
            </div>

            {isLoading ? (
                <div className="flex flex-col items-center justify-center py-24 text-[var(--color-text-tertiary)]">
                    <Loader2 className="w-8 h-8 animate-spin mb-4 text-brand-500" />
                    <p className="text-sm font-bold tracking-wide">Generating report data...</p>
                </div>
            ) : (
                <>
                    {/* Summary Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 lg:gap-5">
                        <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-6 relative overflow-hidden group">
                            <div className="flex items-center gap-4 mb-2 relative z-10">
                                <div className="w-10 h-10 rounded-xl bg-success-50 dark:bg-success-900/20 flex items-center justify-center">
                                    <TrendingUp className="w-5 h-5 text-success-600 dark:text-success-400" />
                                </div>
                                <div>
                                    <p className="text-[11px] text-[var(--color-text-tertiary)] uppercase tracking-wider font-bold mb-0.5">Total Income</p>
                                    <p className="text-2xl font-bold text-success-600 dark:text-success-400">{formatCurrency(parseFloat(summary.total_income))}</p>
                                </div>
                            </div>
                             <div className="absolute -bottom-6 -right-6 w-24 h-24 rounded-full bg-success-500/10 blur-2xl group-hover:bg-success-500/20 transition-all" />
                        </div>
                        <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-6 relative overflow-hidden group">
                            <div className="flex items-center gap-4 mb-2 relative z-10">
                                <div className="w-10 h-10 rounded-xl bg-danger-50 dark:bg-danger-900/20 flex items-center justify-center">
                                    <TrendingDown className="w-5 h-5 text-danger-600 dark:text-danger-400" />
                                </div>
                                <div>
                                    <p className="text-[11px] text-[var(--color-text-tertiary)] uppercase tracking-wider font-bold mb-0.5">Total Expenses</p>
                                    <p className="text-2xl font-bold text-danger-600 dark:text-danger-400">{formatCurrency(parseFloat(summary.total_expense))}</p>
                                </div>
                            </div>
                            <div className="absolute -bottom-6 -right-6 w-24 h-24 rounded-full bg-danger-500/10 blur-2xl group-hover:bg-danger-500/20 transition-all" />
                        </div>
                        <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-6 relative overflow-hidden group">
                            <div className="flex items-center gap-4 mb-2 relative z-10">
                                <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-900/20 flex items-center justify-center">
                                    <BarChart3 className="w-5 h-5 text-brand-600 dark:text-brand-400" />
                                </div>
                                <div>
                                    <p className="text-[11px] text-[var(--color-text-tertiary)] uppercase tracking-wider font-bold mb-0.5">Net Flow</p>
                                    <p className={clsx("text-2xl font-bold", parseFloat(summary.total_income) - parseFloat(summary.total_expense) >= 0 ? "text-[var(--color-text-primary)]" : "text-danger-500")}>
                                        {formatCurrency(parseFloat(summary.total_income) - parseFloat(summary.total_expense))}
                                    </p>
                                </div>
                            </div>
                            <div className="absolute -bottom-6 -right-6 w-24 h-24 rounded-full bg-brand-500/10 blur-2xl group-hover:bg-brand-500/20 transition-all" />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 lg:gap-5">
                        {/* Time Series Trend (Monthly) */}
                        <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-6 flex flex-col">
                            <div className="flex items-center gap-2 mb-6 text-[var(--color-text-primary)]">
                                <Calendar className="w-5 h-5 text-brand-500" />
                                <h2 className="text-lg font-bold">Income vs Expenses Over Time</h2>
                            </div>
                            <div className="flex-1 min-h-[300px] flex items-end justify-between gap-3 px-2 pt-8">
                                {byMonth.length === 0 ? (
                                     <div className="w-full h-full flex items-center justify-center pb-12"><p className="text-sm font-medium text-[var(--color-text-tertiary)]">No trend data available for this period.</p></div>
                                ) : (
                                    byMonth.map((monthData: any, i: number) => {
                                        const incPct = maxMonthlyAmount > 0 ? (parseFloat(monthData.income) / maxMonthlyAmount) * 100 : 0;
                                        const expPct = maxMonthlyAmount > 0 ? (parseFloat(monthData.expense) / maxMonthlyAmount) * 100 : 0;
                                        return (
                                            <div key={monthData.month} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                                                <div className="w-full max-w-[48px] flex gap-1 items-end h-[240px]">
                                                    <motion.div initial={{ height: 0 }} animate={{ height: `${Math.max(incPct, 2)}%` }} transition={{ duration: 0.8, delay: i * 0.1 }} className="flex-1 rounded-t-md bg-gradient-to-t from-success-600 to-success-400 relative group cursor-pointer">
                                                         <div className="tooltip -top-10 left-1/2 -translate-x-1/2 shadow-modal bg-[var(--color-bg-primary)] px-2 py-1 rounded-md border border-[var(--color-border-primary)] z-50 whitespace-nowrap text-success-500 font-bold text-xs pointer-events-none">
                                                            +₹{parseFloat(monthData.income).toLocaleString()}
                                                        </div>
                                                    </motion.div>
                                                    <motion.div initial={{ height: 0 }} animate={{ height: `${Math.max(expPct, 2)}%` }} transition={{ duration: 0.8, delay: i * 0.1 }} className="flex-1 rounded-t-md bg-gradient-to-t from-danger-600 to-danger-400 relative group cursor-pointer">
                                                         <div className="tooltip -top-10 left-1/2 -translate-x-1/2 shadow-modal bg-[var(--color-bg-primary)] px-2 py-1 rounded-md border border-[var(--color-border-primary)] z-50 whitespace-nowrap text-danger-500 font-bold text-xs pointer-events-none">
                                                            -₹{parseFloat(monthData.expense).toLocaleString()}
                                                        </div>
                                                    </motion.div>
                                                </div>
                                                <span className="text-[10px] text-[var(--color-text-secondary)] font-bold uppercase tracking-wider">{monthData.month}</span>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </div>

                        {/* Top Expense Categories */}
                        <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-6">
                             <div className="flex items-center gap-2 mb-6 text-[var(--color-text-primary)]">
                                <PieChart className="w-5 h-5 text-indigo-500" />
                                <h2 className="text-lg font-bold">Top Spending Categories</h2>
                            </div>
                            <div className="space-y-5">
                                {expenseCategories.length === 0 ? (
                                     <div className="w-full h-full flex items-center justify-center py-24"><p className="text-sm font-medium text-[var(--color-text-tertiary)]">No expenses recorded for this period.</p></div>
                                ) : (
                                    expenseCategories.slice(0, 6).map((cat: any, i: number) => {
                                        const amount = parseFloat(cat.total);
                                        const percentage = (amount / maxCategoryAmount) * 100;
                                        return (
                                            <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }} key={cat.category}>
                                                <div className="flex justify-between items-center mb-1.5">
                                                    <span className="text-sm font-bold text-[var(--color-text-primary)]">{cat.category} <span className="text-[10px] text-[var(--color-text-tertiary)] ml-1 font-medium bg-[var(--color-bg-secondary)] px-1.5 py-0.5 rounded">{cat.count} txns</span></span>
                                                    <span className="text-sm font-bold text-[var(--color-text-primary)] tabular-nums">{formatCurrency(amount)}</span>
                                                </div>
                                                <div className="h-2.5 w-full bg-[var(--color-bg-tertiary)] rounded-full overflow-hidden shadow-inner">
                                                    <motion.div initial={{ width: 0 }} animate={{ width: `${percentage}%` }} transition={{ duration: 1 }} className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500" />
                                                </div>
                                            </motion.div>
                                        );
                                    })
                                )}
                            </div>
                        </div>
                    </div>
                </>
            )}
        </motion.div>
    );
};
