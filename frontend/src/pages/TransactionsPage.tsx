import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    Plus, Search, Filter, Download, Upload,
    ChevronDown, ChevronUp, Edit3, Trash2, Eye, X,
    ChevronLeft, ChevronRight, Tag, FileText, Camera, Sparkles, Check
} from 'lucide-react';
import clsx from 'clsx';
import { formatCurrency, formatDate } from '../utils/helpers';
import { VoiceInput } from '../components/global/VoiceInput';
import apiClient from '../utils/apiClient';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { Modal } from '../components/ui/Modal';
import { ImportModal } from '../components/ui/ImportModal';

const sourceTagConfig: Record<string, { label: string; color: string; bg: string }> = {
    manual: { label: 'Manual', color: 'text-surface-600 dark:text-surface-400', bg: 'bg-surface-100 dark:bg-surface-700' },
    csv: { label: 'CSV', color: 'text-brand-600 dark:text-brand-400', bg: 'bg-brand-50 dark:bg-brand-600/10' },
    voice: { label: 'Voice', color: 'text-success-600 dark:text-success-400', bg: 'bg-success-50 dark:bg-success-600/10' },
    receipt: { label: 'Receipt', color: 'text-warning-600 dark:text-warning-400', bg: 'bg-warning-50 dark:bg-warning-600/10' },
    ocr: { label: 'Receipt', color: 'text-warning-600 dark:text-warning-400', bg: 'bg-warning-50 dark:bg-warning-600/10' },
    import: { label: 'CSV', color: 'text-brand-600 dark:text-brand-400', bg: 'bg-brand-50 dark:bg-brand-600/10' },
};

const emptyTx = () => ({
    type: 'expense',
    amount: '',
    category: 'General',
    description: '',
    date: new Date().toISOString().split('T')[0],
    payment_method: 'Cash'
});

export const TransactionsPage: React.FC = () => {
    const queryClient = useQueryClient();
    const [showFilters, setShowFilters] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [filterType, setFilterType] = useState<string>('');
    const [filterCategory, setFilterCategory] = useState<string>('');
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [currentPage, setCurrentPage] = useState(1);
    const [drawerTx, setDrawerTx] = useState<any | null>(null);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editTx, setEditTx] = useState<any>(null);
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);
    const [newTx, setNewTx] = useState<any>(emptyTx());
    const [isScanning, setIsScanning] = useState(false);
    const [receiptPreview, setReceiptPreview] = useState<any>(null);

    // AI auto-categorization state
    const [aiCategory, setAiCategory] = useState<{ category: string; confidence: number } | null>(null);
    const [isAiCategorizing, setIsAiCategorizing] = useState(false);
    const [editAiCategory, setEditAiCategory] = useState<{ category: string; confidence: number } | null>(null);
    const [isEditAiCategorizing, setIsEditAiCategorizing] = useState(false);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const aiTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const editAiTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const itemsPerPage = 8;

    // Auto-categorize debounce for Add modal
    useEffect(() => {
        if (aiTimerRef.current) clearTimeout(aiTimerRef.current);
        const desc = newTx.description.trim();
        if (desc.length < 3) { setAiCategory(null); return; }
        aiTimerRef.current = setTimeout(async () => {
            setIsAiCategorizing(true);
            try {
                const res = await apiClient.post('/ml/categorize', { description: desc });
                const result = res.data.data;
                if (result?.category) {
                    setAiCategory(result);
                    setNewTx((prev: any) => ({ ...prev, category: result.category }));
                }
            } catch { /* silent fail */ }
            finally { setIsAiCategorizing(false); }
        }, 600);
        return () => { if (aiTimerRef.current) clearTimeout(aiTimerRef.current); };
    }, [newTx.description]);

    // Auto-categorize debounce for Edit modal
    useEffect(() => {
        if (editAiTimerRef.current) clearTimeout(editAiTimerRef.current);
        const desc = editTx?.description?.trim();
        if (!desc || desc.length < 3) { setEditAiCategory(null); return; }
        editAiTimerRef.current = setTimeout(async () => {
            setIsEditAiCategorizing(true);
            try {
                const res = await apiClient.post('/ml/categorize', { description: desc });
                const result = res.data.data;
                if (result?.category) {
                    setEditAiCategory(result);
                    setEditTx((prev: any) => ({ ...prev, category: result.category }));
                }
            } catch { /* silent fail */ }
            finally { setIsEditAiCategorizing(false); }
        }, 600);
        return () => { if (editAiTimerRef.current) clearTimeout(editAiTimerRef.current); };
    }, [editTx?.description]);

    // Fetch transactions
    const { data, isLoading } = useQuery({
        queryKey: ['transactions'],
        queryFn: async () => {
            const res = await apiClient.get('/transactions', { params: { limit: 1000 } });
            return res.data.data || [];
        }
    });

    // Fetch categories
    const { data: categoriesData = [] } = useQuery({
        queryKey: ['categories'],
        queryFn: async () => {
            const res = await apiClient.get('/categories');
            return res.data.data || [];
        }
    });

    const transactions = data || [];

    // Create transaction mutation
    const createTxMutation = useMutation({
        mutationFn: async (tx: any) => {
            const res = await apiClient.post('/transactions', tx);
            return res.data.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['transactions'] });
            queryClient.invalidateQueries({ queryKey: ['dashboard_summary'] });
            setCurrentPage(1);
        }
    });

    // Update transaction mutation
    const updateTxMutation = useMutation({
        mutationFn: async ({ id, ...tx }: any) => {
            const res = await apiClient.put(`/transactions/${id}`, tx);
            return res.data.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['transactions'] });
            queryClient.invalidateQueries({ queryKey: ['dashboard_summary'] });
            toast.success('Transaction updated');
            setIsEditModalOpen(false);
            setEditTx(null);
            setDrawerTx(null);
        },
        onError: () => toast.error('Failed to update transaction')
    });

    // Delete single transaction
    const deleteSingleMutation = useMutation({
        mutationFn: async (id: string) => {
            await apiClient.delete(`/transactions/${id}`);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['transactions'] });
            setDrawerTx(null);
        }
    });

    // Bulk delete by looping single deletes
    const handleDeleteSelected = async () => {
        if (selectedIds.size === 0) return;
        if (!window.confirm(`Delete ${selectedIds.size} transaction(s)?`)) return;
        try {
            await Promise.all(Array.from(selectedIds).map(id => apiClient.delete(`/transactions/${id}`)));
            toast.success(`${selectedIds.size} transaction(s) deleted`);
            setSelectedIds(new Set());
            queryClient.invalidateQueries({ queryKey: ['transactions'] });
        } catch {
            toast.error('Failed to delete some transactions');
        }
    };

    // Delete from drawer
    const handleDeleteSingle = (id: string) => {
        if (window.confirm('Delete this transaction?')) {
            deleteSingleMutation.mutate(id, {
                onSuccess: () => toast.success('Transaction deleted')
            });
        }
    };

    // Receipt Scan Mutation — posts to /receipts/scan, then shows preview
    const receiptMutation = useMutation({
        mutationFn: async (file: File) => {
            const formData = new FormData();
            formData.append('receipt', file);
            const res = await apiClient.post('/receipts/scan', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            return res.data;
        },
        onSuccess: (data) => {
            const d = data?.data;
            setReceiptPreview({
                description: d?.merchant ? `Receipt: ${d.merchant}` : 'Receipt scan',
                amount: d?.amount || '',
                category: d?.category || 'Shopping',
                type: 'expense',
                date: d?.date || new Date().toISOString().split('T')[0],
                confidence: d?.confidence || 0,
                merchant: d?.merchant || '',
            });
            toast.success('Receipt scanned! Review details before saving.');
        },
        onError: () => toast.error('Failed to scan receipt. Please enter manually.'),
        onSettled: () => setIsScanning(false)
    });

    // Filtering
    const filtered = transactions.filter((tx: any) => {
        if (searchQuery && !tx.description?.toLowerCase().includes(searchQuery.toLowerCase())) return false;
        if (filterType && tx.type !== filterType) return false;
        if (filterCategory && tx.category !== filterCategory) return false;
        return true;
    });

    const totalPages = Math.ceil(filtered.length / itemsPerPage) || 1;
    const paginated = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
    const existingCats = Array.from(new Set(transactions.map((t: any) => t.category))).filter(Boolean);
    const allCategories = categoriesData.length > 0
        ? categoriesData.map((c: any) => c.name)
        : ['Food', 'Groceries', 'Transportation', 'Fuel', 'Rent', 'Utilities', 'Internet',
           'Entertainment', 'Shopping', 'Health', 'Insurance', 'Education', 'Investments',
           'Savings', 'Subscriptions', 'Travel', 'Gifts', 'Personal Care', 'Bills', 'Salary', 'Other'];

    const toggleSelectAll = () => {
        if (selectedIds.size === paginated.length && paginated.length > 0) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(paginated.map((t: any) => t.id)));
        }
    };

    const toggleSelect = (id: string) => {
        const next = new Set(selectedIds);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        setSelectedIds(next);
    };

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setIsScanning(true);
            toast.loading('Scanning receipt with AI…', { id: 'receiptScan' });
            receiptMutation.mutate(file, {
                onSettled: () => toast.dismiss('receiptScan')
            });
        }
        // Reset so same file can be re-selected
        e.target.value = '';
    };

    const handleVoiceTransaction = (tx: any) => {
        createTxMutation.mutate({
            amount: tx.amount,
            type: tx.type || 'expense',
            description: tx.description,
            category: tx.category || 'General',
            date: tx.date || new Date().toISOString().split('T')[0],
            payment_method: 'Cash',
            source: 'voice'
        }, {
            onSuccess: () => toast.success('Voice transaction saved!')
        });
    };

    const handleAddManual = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTx.amount || !newTx.description) return;
        createTxMutation.mutate({
            ...newTx,
            amount: parseFloat(newTx.amount),
            source: 'manual'
        }, {
            onSuccess: () => {
                setIsAddModalOpen(false);
                setNewTx(emptyTx());
                setAiCategory(null);
                toast.success('Transaction added');
            }
        });
    };

    const handleEditSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editTx) return;
        updateTxMutation.mutate({
            id: editTx.id,
            type: editTx.type,
            amount: parseFloat(editTx.amount),
            description: editTx.description,
            category: editTx.category,
            date: editTx.date,
        });
    };

    const openEdit = (tx: any) => {
        setEditTx({
            id: tx.id,
            type: tx.type,
            amount: tx.amount,
            description: tx.description,
            category: tx.category,
            date: tx.date?.split('T')[0] || new Date().toISOString().split('T')[0],
        });
        setEditAiCategory(null);
        setIsEditModalOpen(true);
    };

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6 relative">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="page-title text-transparent bg-clip-text bg-gradient-to-r from-brand-600 to-indigo-600 dark:from-white dark:to-slate-300">Transactions</h1>
                    <p className="page-subtitle">Track, analyze, and manage your financial activity.</p>
                </div>
                <div className="flex items-center gap-3">
                    <input
                        type="file"
                        accept="image/jpeg, image/png, application/pdf"
                        ref={fileInputRef}
                        style={{ display: 'none' }}
                        onChange={handleFileUpload}
                    />
                    <motion.button
                        whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                        onClick={() => setIsImportModalOpen(true)}
                        className="btn-secondary !bg-surface-50 !border-surface-200 !text-surface-600 dark:!bg-surface-500/10 dark:!border-surface-500/20 dark:!text-surface-400 flex items-center gap-2 text-sm shadow-sm"
                    >
                        <Upload className="w-4 h-4" /> Import CSV
                    </motion.button>
                    <motion.button
                        whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isScanning}
                        className="btn-secondary !bg-warning-50 !border-warning-200 !text-warning-600 dark:!bg-warning-500/10 dark:!border-warning-500/20 dark:!text-warning-400 flex items-center gap-2 text-sm shadow-sm"
                    >
                        <Camera className="w-4 h-4" /> {isScanning ? 'Scanning...' : 'Scan Receipt'}
                    </motion.button>
                    <motion.button onClick={() => setIsAddModalOpen(true)} whileHover={{ scale: 1.02 }} className="btn-primary flex items-center gap-2 text-sm shadow-glow-brand">
                        <Plus className="w-4 h-4" /> Add Manual
                    </motion.button>
                </div>
            </div>

            {/* Search & Filter Bar */}
            <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-5">
                <div className="flex flex-col md:flex-row items-center gap-4">
                    <div className="relative flex-1 w-full">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-tertiary)]" />
                        <input
                            type="text"
                            placeholder="Search by description..."
                            value={searchQuery}
                            onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                            className="w-full bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] rounded-xl py-3 pl-11 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50 transition-all font-medium"
                        />
                    </div>
                    <button
                        onClick={() => setShowFilters(!showFilters)}
                        className={clsx(
                            'flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold border transition-all duration-200',
                            showFilters
                                ? 'bg-brand-50 border-brand-200 text-brand-600 dark:bg-brand-900/30 dark:border-brand-500/30 dark:text-brand-400'
                                : 'bg-[var(--color-bg-secondary)] border-[var(--color-border-primary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-tertiary)]'
                        )}
                    >
                        <Filter className="w-4 h-4" /> Filters
                        {showFilters ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                </div>

                <AnimatePresence>
                    {showFilters && (
                        <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="mt-5 grid grid-cols-1 md:grid-cols-4 gap-4 overflow-hidden"
                        >
                            <div>
                                <label className="text-xs font-bold text-[var(--color-text-secondary)] mb-1.5 block uppercase tracking-wider">Type</label>
                                <select value={filterType} onChange={(e) => { setFilterType(e.target.value); setCurrentPage(1); }} className="w-full bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] rounded-lg py-2.5 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50">
                                    <option value="">All Types</option>
                                    <option value="income">Income</option>
                                    <option value="expense">Expense</option>
                                </select>
                            </div>
                            <div>
                                <label className="text-xs font-bold text-[var(--color-text-secondary)] mb-1.5 block uppercase tracking-wider">Category</label>
                                <select value={filterCategory} onChange={(e) => { setFilterCategory(e.target.value); setCurrentPage(1); }} className="w-full bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] rounded-lg py-2.5 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50">
                                    <option value="">All Categories</option>
                                    {existingCats.map((c: any) => <option key={c} value={c}>{c}</option>)}
                                </select>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Bulk Actions */}
            <AnimatePresence>
                {selectedIds.size > 0 && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="shadow-card bg-[var(--color-bg-elevated)] border border-brand-500 rounded-xl p-3 flex items-center justify-between"
                    >
                        <p className="text-sm font-bold text-brand-600 px-2">{selectedIds.size} transactions selected</p>
                        <div className="flex items-center gap-2">
                            <button onClick={handleDeleteSelected} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold text-danger-600 hover:bg-danger-50 dark:hover:bg-danger-900/10 transition-colors">
                                <Trash2 className="w-4 h-4" /> Delete
                            </button>
                            <button onClick={() => setSelectedIds(new Set())} className="p-1.5 rounded-lg hover:bg-[var(--color-bg-tertiary)] text-[var(--color-text-tertiary)] mx-2">
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Main Table */}
            <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="border-b border-[var(--color-border-secondary)] bg-[var(--color-bg-secondary)] pb-2 text-xs font-bold text-[var(--color-text-tertiary)] uppercase tracking-wider">
                                <th className="py-4 px-6 w-12">
                                    <input type="checkbox" checked={selectedIds.size === paginated.length && paginated.length > 0} onChange={toggleSelectAll} className="w-4 h-4 rounded border-[var(--color-border-primary)] text-brand-600 focus:ring-brand-500/40" />
                                </th>
                                <th className="py-4 px-6">Transaction</th>
                                <th className="py-4 px-6">Category</th>
                                <th className="py-4 px-6">Date</th>
                                <th className="py-4 px-6">Source</th>
                                <th className="py-4 px-6 text-right">Amount</th>
                                <th className="py-4 px-6 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? (
                                <tr>
                                    <td colSpan={7} className="py-12 text-center">
                                        <div className="w-8 h-8 rounded-full border-2 border-brand-500 border-t-transparent animate-spin mx-auto" />
                                    </td>
                                </tr>
                            ) : paginated.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="py-12 text-center text-[var(--color-text-tertiary)] font-medium">
                                        No transactions found.
                                    </td>
                                </tr>
                            ) : (
                                paginated.map((tx: any, idx: number) => {
                                    const cfg = sourceTagConfig[tx.source] || sourceTagConfig['manual'];
                                    const isIncome = tx.type === 'income';
                                    return (
                                        <motion.tr
                                            initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.03 }}
                                            key={tx.id}
                                            className={clsx('border-b last:border-0 border-[var(--color-border-secondary)] hover:bg-[var(--color-bg-secondary)] transition-colors group', selectedIds.has(tx.id) && 'bg-brand-50/30 dark:bg-brand-600/5')}
                                        >
                                            <td className="py-3.5 px-6">
                                                <input type="checkbox" checked={selectedIds.has(tx.id)} onChange={() => toggleSelect(tx.id)} className="w-4 h-4 rounded border-[var(--color-border-primary)] text-brand-600 focus:ring-brand-500/40" />
                                            </td>
                                            <td className="py-3.5 px-6">
                                                <div className="flex items-center gap-3">
                                                    <div className={clsx('w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 text-sm font-bold shadow-sm',
                                                        isIncome ? 'bg-success-50 text-success-600 dark:bg-success-900/20 dark:text-success-400' : 'bg-[var(--color-bg-primary)] border border-[var(--color-border-primary)] text-[var(--color-text-secondary)]'
                                                    )}>
                                                        {isIncome ? '↙' : '↗'}
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-bold text-[var(--color-text-primary)]">{tx.description}</p>
                                                        <p className="text-xs text-[var(--color-text-tertiary)]">{tx.payment_method || 'Cash'}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-3.5 px-6">
                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[var(--color-bg-tertiary)] text-xs font-semibold text-[var(--color-text-secondary)]">
                                                    📁 {tx.category || 'Other'}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-6 font-medium text-[var(--color-text-secondary)] text-sm">{formatDate(tx.date)}</td>
                                            <td className="py-3.5 px-6">
                                                <span className={clsx('inline-flex px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider', cfg.bg, cfg.color)}>{cfg.label}</span>
                                            </td>
                                            <td className="py-3.5 px-6 text-right">
                                                <span className={clsx('text-sm font-bold tabular-nums', isIncome ? 'text-success-600 dark:text-success-400' : 'text-[var(--color-text-primary)]')}>
                                                    {isIncome ? '+' : '-'}₹{parseFloat(tx.amount).toLocaleString()}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-6 text-center">
                                                <div className="flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <button onClick={() => openEdit(tx)} className="p-1.5 rounded bg-[var(--color-bg-primary)] border border-[var(--color-border-primary)] text-[var(--color-text-secondary)] hover:text-brand-600 hover:border-brand-300 transition-all" title="Edit">
                                                        <Edit3 className="w-3.5 h-3.5" />
                                                    </button>
                                                    <button onClick={() => setDrawerTx(tx)} className="p-1.5 rounded bg-[var(--color-bg-primary)] border border-[var(--color-border-primary)] text-[var(--color-text-secondary)] hover:text-brand-600 hover:border-brand-300 transition-all" title="View">
                                                        <Eye className="w-3.5 h-3.5" />
                                                    </button>
                                                    <button onClick={() => handleDeleteSingle(tx.id)} className="p-1.5 rounded bg-[var(--color-bg-primary)] border border-[var(--color-border-primary)] text-[var(--color-text-secondary)] hover:text-danger-600 hover:border-danger-300 transition-all" title="Delete">
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            </td>
                                        </motion.tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                <div className="flex items-center justify-between px-6 py-4 bg-[var(--color-bg-secondary)] border-t border-[var(--color-border-secondary)]">
                    <p className="text-xs font-semibold text-[var(--color-text-tertiary)] uppercase tracking-wider">
                        Page {currentPage} of {totalPages} · {filtered.length} total
                    </p>
                    <div className="flex items-center gap-2">
                        <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="w-8 h-8 flex items-center justify-center rounded-lg bg-[var(--color-bg-primary)] border border-[var(--color-border-primary)] text-[var(--color-text-secondary)] disabled:opacity-30 hover:bg-[var(--color-bg-tertiary)] transition-colors">
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="w-8 h-8 flex items-center justify-center rounded-lg bg-[var(--color-bg-primary)] border border-[var(--color-border-primary)] text-[var(--color-text-secondary)] disabled:opacity-30 hover:bg-[var(--color-bg-tertiary)] transition-colors">
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Details Drawer */}
            <AnimatePresence>
                {drawerTx && (
                    <>
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 cursor-pointer" onClick={() => setDrawerTx(null)} />
                        <motion.div
                            initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                            className="fixed inset-y-0 right-0 w-full max-w-sm bg-[var(--color-bg-elevated)] shadow-[0_0_40px_rgba(0,0,0,0.1)] border-l border-[var(--color-border-primary)] z-50 flex flex-col"
                        >
                            <div className="flex items-center justify-between px-6 py-5 border-b border-[var(--color-border-primary)] bg-[var(--color-bg-secondary)]/50">
                                <h3 className="text-sm font-bold text-[var(--color-text-primary)] uppercase tracking-wider">Transaction Details</h3>
                                <button onClick={() => setDrawerTx(null)} className="p-1.5 rounded-md hover:bg-[var(--color-bg-tertiary)] text-[var(--color-text-tertiary)]">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                            <div className="flex-1 overflow-y-auto p-6 space-y-6">
                                <div className="text-center py-6 bg-gradient-to-b from-[var(--color-bg-secondary)] to-transparent rounded-2xl border border-[var(--color-border-secondary)]">
                                    <p className={clsx('text-4xl font-bold font-mono tracking-tighter', drawerTx.type === 'income' ? 'text-success-600' : 'text-danger-600')}>
                                        {drawerTx.type === 'income' ? '+' : '-'}₹{parseFloat(drawerTx.amount).toLocaleString()}
                                    </p>
                                    <p className="text-sm font-semibold text-[var(--color-text-primary)] mt-2">{drawerTx.description}</p>
                                </div>

                                <div className="space-y-4">
                                    {[
                                        { label: 'Category', value: drawerTx.category || 'Other' },
                                        { label: 'Date', value: formatDate(drawerTx.date) },
                                        { label: 'Payment Method', value: drawerTx.payment_method || 'Cash' },
                                        { label: 'Source', value: sourceTagConfig[drawerTx.source]?.label || 'Manual' },
                                        ...(drawerTx.ml_confidence ? [{ label: 'AI Confidence', value: `${Math.round(drawerTx.ml_confidence * 100)}%` }] : [])
                                    ].map((item, i) => (
                                        <div key={i} className="flex justify-between items-center py-2 border-b border-[var(--color-border-secondary)]">
                                            <span className="text-sm font-medium text-[var(--color-text-secondary)]">{item.label}</span>
                                            <span className="text-sm font-bold text-[var(--color-text-primary)]">{item.value}</span>
                                        </div>
                                    ))}
                                </div>

                                <div className="flex gap-3 pt-4">
                                    <button
                                        onClick={() => { setDrawerTx(null); openEdit(drawerTx); }}
                                        className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold text-brand-600 bg-brand-50 hover:bg-brand-100 dark:bg-brand-500/10 dark:hover:bg-brand-500/20 transition-all"
                                    >
                                        <Edit3 className="w-4 h-4" /> Edit
                                    </button>
                                    <button
                                        onClick={() => handleDeleteSingle(drawerTx.id)}
                                        className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold text-danger-600 bg-danger-50 hover:bg-danger-100 dark:bg-danger-500/10 dark:hover:bg-danger-500/20 transition-all"
                                    >
                                        <Trash2 className="w-4 h-4" /> Delete
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>

            {/* Add Manual Modal */}
            <Modal isOpen={isAddModalOpen} onClose={() => { setIsAddModalOpen(false); setNewTx(emptyTx()); setAiCategory(null); }} title="Add Transaction">
                <form onSubmit={handleAddManual} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2">Type</label>
                            <select value={newTx.type} onChange={(e) => setNewTx({ ...newTx, type: e.target.value })} className="input-field py-2.5">
                                <option value="expense">Expense</option>
                                <option value="income">Income</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2">Amount (₹)</label>
                            <input required type="number" min="0" step="0.01" placeholder="0.00" value={newTx.amount} onChange={(e) => setNewTx({ ...newTx, amount: e.target.value })} className="input-field" />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2">Description</label>
                        <input required type="text" placeholder="e.g., Groceries, Salary, Bill" value={newTx.description} onChange={(e) => setNewTx({ ...newTx, description: e.target.value })} className="input-field" />
                        {(isAiCategorizing || aiCategory) && (
                            <div className="mt-1.5 flex items-center gap-2">
                                {isAiCategorizing ? (
                                    <span className="text-xs text-brand-500 flex items-center gap-1.5">
                                        <Sparkles className="w-3 h-3 animate-pulse" /> AI categorizing…
                                    </span>
                                ) : aiCategory ? (
                                    <span className="text-xs text-success-600 dark:text-success-400 flex items-center gap-1.5 bg-success-50 dark:bg-success-900/20 px-2 py-0.5 rounded-full">
                                        <Sparkles className="w-3 h-3" /> AI: {aiCategory.category} ({Math.round(aiCategory.confidence * 100)}% confidence)
                                    </span>
                                ) : null}
                            </div>
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2">Category</label>
                            <select value={newTx.category} onChange={(e) => setNewTx({ ...newTx, category: e.target.value })} className="input-field py-2.5">
                                {allCategories.map((c: string) => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2">Date</label>
                            <input required type="date" value={newTx.date} onChange={(e) => setNewTx({ ...newTx, date: e.target.value })} className="input-field" />
                        </div>
                    </div>

                    <button type="submit" disabled={createTxMutation.isPending} className="w-full btn-primary py-3 rounded-xl mt-4 flex items-center justify-center gap-2 shadow-glow-brand">
                        {createTxMutation.isPending ? 'Saving...' : 'Save Transaction'}
                    </button>
                </form>
            </Modal>

            {/* Edit Modal */}
            <Modal isOpen={isEditModalOpen} onClose={() => { setIsEditModalOpen(false); setEditTx(null); setEditAiCategory(null); }} title="Edit Transaction">
                {editTx && (
                    <form onSubmit={handleEditSubmit} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2">Type</label>
                                <select value={editTx.type} onChange={(e) => setEditTx({ ...editTx, type: e.target.value })} className="input-field py-2.5">
                                    <option value="expense">Expense</option>
                                    <option value="income">Income</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2">Amount (₹)</label>
                                <input required type="number" min="0" step="0.01" value={editTx.amount} onChange={(e) => setEditTx({ ...editTx, amount: e.target.value })} className="input-field" />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2">Description</label>
                            <input required type="text" value={editTx.description} onChange={(e) => setEditTx({ ...editTx, description: e.target.value })} className="input-field" />
                            {(isEditAiCategorizing || editAiCategory) && (
                                <div className="mt-1.5 flex items-center gap-2">
                                    {isEditAiCategorizing ? (
                                        <span className="text-xs text-brand-500 flex items-center gap-1.5">
                                            <Sparkles className="w-3 h-3 animate-pulse" /> AI categorizing…
                                        </span>
                                    ) : editAiCategory ? (
                                        <span className="text-xs text-success-600 dark:text-success-400 flex items-center gap-1.5 bg-success-50 dark:bg-success-900/20 px-2 py-0.5 rounded-full">
                                            <Sparkles className="w-3 h-3" /> AI: {editAiCategory.category} ({Math.round(editAiCategory.confidence * 100)}% confidence)
                                        </span>
                                    ) : null}
                                </div>
                            )}
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2">Category</label>
                                <select value={editTx.category} onChange={(e) => setEditTx({ ...editTx, category: e.target.value })} className="input-field py-2.5">
                                    {allCategories.map((c: string) => <option key={c} value={c}>{c}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2">Date</label>
                                <input required type="date" value={editTx.date} onChange={(e) => setEditTx({ ...editTx, date: e.target.value })} className="input-field" />
                            </div>
                        </div>

                        <button type="submit" disabled={updateTxMutation.isPending} className="w-full btn-primary py-3 rounded-xl mt-4 flex items-center justify-center gap-2 shadow-glow-brand">
                            {updateTxMutation.isPending ? 'Saving...' : <><Check className="w-4 h-4" /> Save Changes</>}
                        </button>
                    </form>
                )}
            </Modal>

            <VoiceInput onTransactionCreated={handleVoiceTransaction} />
            <ImportModal isOpen={isImportModalOpen} onClose={() => setIsImportModalOpen(false)} />

            {/* Receipt Preview Modal */}
            <Modal isOpen={!!receiptPreview} onClose={() => setReceiptPreview(null)} title="📷 Receipt Scan — Review">
                {receiptPreview && (
                    <div className="space-y-4">
                        <div className="flex items-center gap-3 p-4 rounded-2xl bg-warning-50 dark:bg-warning-900/20 border border-warning-200/60 dark:border-warning-500/20">
                            <Camera className="w-5 h-5 text-warning-600 flex-shrink-0" />
                            <div>
                                <p className="font-bold text-[var(--color-text-primary)] text-sm">Receipt Scanned</p>
                                <p className="text-xs text-warning-600 dark:text-warning-400">
                                    {receiptPreview.confidence > 0
                                        ? `AI confidence: ${Math.round(receiptPreview.confidence * 100)}% · Edit before saving`
                                        : 'AI could not read all fields — please fill in manually'}
                                </p>
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-1.5">Description / Merchant</label>
                            <input type="text" value={receiptPreview.description} onChange={(e) => setReceiptPreview({ ...receiptPreview, description: e.target.value })}
                                className="input-field" />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-1.5">Amount (₹)</label>
                                <input type="number" min="0" step="0.01" value={receiptPreview.amount} onChange={(e) => setReceiptPreview({ ...receiptPreview, amount: e.target.value })}
                                    className="input-field" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-1.5">Date</label>
                                <input type="date" value={receiptPreview.date} onChange={(e) => setReceiptPreview({ ...receiptPreview, date: e.target.value })}
                                    className="input-field" />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-1.5">Category <span className="text-brand-500 normal-case font-normal">(AI suggested)</span></label>
                            <select value={receiptPreview.category} onChange={(e) => setReceiptPreview({ ...receiptPreview, category: e.target.value })} className="input-field py-2.5">
                                {['Food','Groceries','Transportation','Fuel','Rent','Utilities','Internet','Entertainment',
                                  'Shopping','Health','Insurance','Education','Investments','Savings','Subscriptions',
                                  'Travel','Gifts','Personal Care','Bills','Salary','Other'].map(c => (
                                    <option key={c} value={c}>{c}</option>
                                ))}
                            </select>
                        </div>

                        <div className="flex gap-3 pt-2">
                            <button onClick={() => setReceiptPreview(null)} className="btn-secondary flex-1 rounded-xl py-3">
                                Cancel
                            </button>
                            <button
                                disabled={!receiptPreview.amount || createTxMutation.isPending}
                                onClick={() => {
                                    if (!receiptPreview.amount) { toast.error('Please enter an amount'); return; }
                                    createTxMutation.mutate({
                                        amount: parseFloat(receiptPreview.amount),
                                        category: receiptPreview.category,
                                        type: 'expense',
                                        description: receiptPreview.description,
                                        date: receiptPreview.date,
                                        payment_method: 'Card',
                                        source: 'receipt'
                                    }, {
                                        onSuccess: () => {
                                            toast.success('Receipt transaction saved!');
                                            setReceiptPreview(null);
                                        }
                                    });
                                }}
                                className="btn-primary flex-1 rounded-xl py-3 flex items-center justify-center gap-2 shadow-glow-brand disabled:opacity-50"
                            >
                                <Check className="w-4 h-4" /> Save Transaction
                            </button>
                        </div>
                    </div>
                )}
            </Modal>
        </motion.div>
    );
};
