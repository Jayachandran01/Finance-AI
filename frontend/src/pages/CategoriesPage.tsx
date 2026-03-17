import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Plus, Edit2, Trash2, Tag, TrendingUp, TrendingDown, 
    Search, Activity, X, Check, ShoppingCart, Car, 
    Home, Zap, Wifi, Tv, ShoppingBag, Heart, Shield, Book,
    Plane, Gift, Sparkles, FileText, Briefcase
} from 'lucide-react';
import apiClient from '../utils/apiClient';
import { formatCurrency } from '../utils/helpers';
import clsx from 'clsx';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend } from 'recharts';
import toast from 'react-hot-toast';

// Available icons for custom categories
const iconOptions = [
    { name: 'tag', component: Tag },
    { name: 'shopping-cart', component: ShoppingCart },
    { name: 'car', component: Car },
    { name: 'home', component: Home },
    { name: 'zap', component: Zap },
    { name: 'wifi', component: Wifi },
    { name: 'tv', component: Tv },
    { name: 'bag', component: ShoppingBag },
    { name: 'heart', component: Heart },
    { name: 'shield', component: Shield },
    { name: 'book', component: Book },
    { name: 'plane', component: Plane },
    { name: 'gift', component: Gift },
    { name: 'sparkles', component: Sparkles },
    { name: 'file-text', component: FileText },
    { name: 'briefcase', component: Briefcase },
];

export const CategoriesPage: React.FC = () => {
    const [searchQuery, setSearchQuery] = useState('');
    const [tagFilter, setTagFilter] = useState<'all' | 'income' | 'expense'>('all');
    
    // Modal state for Add/Edit
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState<any>(null);
    const [formState, setFormState] = useState({ name: '', type: 'expense', color: '#6366f1', icon: 'tag' });
    
    // Using local storage for custom categories to avoid backend migration for now
    const [customCategories, setCustomCategories] = useState<any[]>(() => {
        try {
            return JSON.parse(localStorage.getItem('finance_custom_categories') || '[]');
        } catch {
            return [];
        }
    });

    const saveCustomCategories = (cats: any[]) => {
        setCustomCategories(cats);
        localStorage.setItem('finance_custom_categories', JSON.stringify(cats));
    };

    const { data: serverCategories = [], isLoading: isLoadingCats } = useQuery({
        queryKey: ['categories'],
        queryFn: async () => {
             const res = await apiClient.get('/categories');
             return res.data.data;
        }
    });

    const { data: spending = [], isLoading: isLoadingSpending } = useQuery({
        queryKey: ['category_spending'],
        queryFn: async () => {
             const res = await apiClient.get(`/categories/spending?months=12`); // get 1 yr for richer charts
             return res.data.data;
        }
    });

    // Merge server categories with custom categories
    const allCategories = useMemo(() => {
        const merged = [...serverCategories];
        customCategories.forEach(custom => {
            const index = merged.findIndex(c => c.name === custom.name);
            if (index !== -1) merged[index] = custom; // Override if same name
            else merged.push(custom);
        });
        return merged;
    }, [serverCategories, customCategories]);

    const incomeCategories = allCategories.filter(c => c.type === 'income');
    const expenseCategories = allCategories.filter(c => c.type === 'expense');
    
    const filteredCats = allCategories.filter(c => 
        (tagFilter === 'all' || c.type === tagFilter) &&
        c.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const expenseSpending = spending.filter((s: any) => s.type === 'expense');
    const maxExpense = Math.max(...expenseSpending.map((s: any) => parseFloat(s.total)), 1);

    const handleSaveCategory = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formState.name.trim()) return toast.error('Category name is required');
        
        let newCustoms = [...customCategories];
        if (editingCategory) {
            newCustoms = newCustoms.map(c => c.id === editingCategory.id ? { ...formState, id: c.id, isCustom: true } : c);
            toast.success('Category updated');
        } else {
            if (allCategories.some(c => c.name.toLowerCase() === formState.name.toLowerCase())) {
                return toast.error('Category with this name already exists');
            }
            newCustoms.push({ ...formState, id: Date.now().toString(), isCustom: true });
            toast.success('Category added');
        }
        
        saveCustomCategories(newCustoms);
        setIsModalOpen(false);
    };

    const handleDeleteCategory = (id: string, name: string) => {
        if (!confirm(`Are you sure you want to delete "${name}"?`)) return;
        saveCustomCategories(customCategories.filter(c => c.id !== id));
        toast.success('Category deleted');
    };

    const openEditModal = (cat: any) => {
        setEditingCategory(cat);
        setFormState({ name: cat.name, type: cat.type || 'expense', color: cat.color || '#6366f1', icon: cat.icon || 'tag' });
        setIsModalOpen(true);
    };

    const openCreateModal = (type: 'income' | 'expense') => {
        setEditingCategory(null);
        setFormState({ name: '', type, color: type === 'income' ? '#22c55e' : '#ef4444', icon: 'tag' });
        setIsModalOpen(true);
    };

    const CustomIcon = ({ name, className }: { name: string, className?: string }) => {
        const IconComponent = iconOptions.find(i => i.name === name)?.component || Tag;
        return <IconComponent className={className} />;
    };

    // Chart Data Preparation
    const pieData = expenseSpending.map((s: any) => ({
        name: s.category,
        value: parseFloat(s.total),
        color: allCategories.find(c => c.name === s.category)?.color || '#94a3b8'
    }));

    // Prepare BarChart Data (Top 5 expenses vs average)
    const barData = expenseSpending.slice(0, 5).map((s: any) => ({
        name: s.category.length > 8 ? s.category.substring(0, 8) + '..' : s.category,
        total: parseFloat(s.total),
        color: allCategories.find(c => c.name === s.category)?.color || '#94a3b8'
    }));

    return (
         <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6 lg:space-y-8">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="page-title text-transparent bg-clip-text bg-gradient-to-r from-brand-600 to-indigo-600 dark:from-white dark:to-slate-300">Categories Management</h1>
                    <p className="page-subtitle">Track spending habits, organize your transactions, and customize your tags.</p>
                </div>
            </div>

            {/* Visual Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Expense Distribution (Pie) */}
                <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-6">
                    <h2 className="text-lg font-bold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
                        <Activity className="w-5 h-5 text-brand-500" /> Expense Distribution (Yearly)
                    </h2>
                    <div className="h-64 flex items-center justify-center">
                        {pieData.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={pieData} innerRadius={60} outerRadius={90} paddingAngle={2} dataKey="value">
                                        {pieData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.color} />
                                        ))}
                                    </Pie>
                                    <Tooltip 
                                        formatter={(value: number) => formatCurrency(value)}
                                        contentStyle={{ borderRadius: '12px', borderColor: 'var(--color-border-primary)', backgroundColor: 'var(--color-bg-elevated)' }}
                                    />
                                </PieChart>
                            </ResponsiveContainer>
                        ) : (
                            <p className="text-sm text-[var(--color-text-tertiary)]">No expense data to visualize.</p>
                        )}
                    </div>
                </div>

                {/* Top Categories (Bar) */}
                <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-6">
                    <h2 className="text-lg font-bold text-[var(--color-text-primary)] mb-4 border-b border-[var(--color-border-primary)] pb-4 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <TrendingDown className="w-5 h-5 text-danger-500" /> Top Expenses
                        </div>
                    </h2>
                    <div className="h-[210px]">
                        {barData.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={barData} layout="vertical" margin={{ left: 10, right: 20 }}>
                                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--color-border-primary)" />
                                    <XAxis type="number" hide />
                                    <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} width={80} tick={{ fontSize: 12, fill: 'var(--color-text-secondary)' }} />
                                    <Tooltip 
                                        cursor={{ fill: 'var(--color-bg-tertiary)' }}
                                        formatter={(value: number) => formatCurrency(value)}
                                        contentStyle={{ borderRadius: '12px', borderColor: 'var(--color-border-primary)', backgroundColor: 'var(--color-bg-elevated)' }}
                                    />
                                    <Bar dataKey="total" radius={[0, 4, 4, 0]} barSize={20}>
                                        {barData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.color} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="h-full flex items-center justify-center">
                                <p className="text-sm text-[var(--color-text-tertiary)]">No expense data to visualize.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Categories Management Panel */}
            <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl flex flex-col overflow-hidden">
                <div className="p-6 border-b border-[var(--color-border-primary)]">
                    <div className="flex flex-col sm:flex-row gap-4 justify-between items-center mb-6">
                        <div className="flex items-center gap-2">
                            <Tag className="w-5 h-5 text-brand-500" />
                            <h2 className="text-lg font-bold text-[var(--color-text-primary)]">All Categories</h2>
                        </div>
                        <div className="flex gap-2 w-full sm:w-auto">
                            <button onClick={() => openCreateModal('income')} className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-success-50 text-success-600 dark:bg-success-900/20 dark:text-success-400 font-bold text-sm rounded-xl hover:bg-success-100 dark:hover:bg-success-900/40 transition-colors">
                                <Plus className="w-4 h-4" /> Income
                            </button>
                            <button onClick={() => openCreateModal('expense')} className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-danger-50 text-danger-600 dark:bg-danger-900/20 dark:text-danger-400 font-bold text-sm rounded-xl hover:bg-danger-100 dark:hover:bg-danger-900/40 transition-colors">
                                <Plus className="w-4 h-4" /> Expense
                            </button>
                        </div>
                    </div>

                    {/* Search + filter */}
                    <div className="flex gap-3">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-tertiary)]" />
                            <input
                                type="text" placeholder="Search tags..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] rounded-xl py-2.5 pl-9 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50 font-medium text-[var(--color-text-primary)]"
                            />
                        </div>
                        <div className="flex rounded-xl border border-[var(--color-border-primary)] overflow-hidden">
                            {(['all', 'income', 'expense'] as const).map((f) => (
                                <button
                                    key={f} onClick={() => setTagFilter(f)}
                                    className={clsx(
                                        'px-3 sm:px-4 py-2 text-xs font-bold capitalize transition-colors',
                                        tagFilter === f
                                            ? 'bg-brand-600 text-white'
                                            : 'bg-[var(--color-bg-secondary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-tertiary)]'
                                    )}
                                >
                                    {f}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="p-6">
                    {/* Income Section */}
                    {(tagFilter === 'all' || tagFilter === 'income') && (
                        <div className="mb-8">
                            <p className="text-xs font-bold uppercase tracking-widest text-success-600 dark:text-success-400 mb-4 flex items-center gap-2">
                                <TrendingUp className="w-4 h-4" /> Income Sources ({incomeCategories.length})
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                {filteredCats.filter(c => c.type === 'income').map((cat: any) => (
                                    <div key={cat.id || cat.name} className="group flex items-center justify-between p-3 rounded-xl border border-[var(--color-border-secondary)] bg-[var(--color-bg-secondary)] hover:border-success-300 transition-colors">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white" style={{ backgroundColor: cat.color || '#22c55e' }}>
                                                <CustomIcon name={cat.icon} className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <p className="text-sm font-bold text-[var(--color-text-primary)] tracking-wide">{cat.name}</p>
                                                {cat.isCustom && <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-brand-100 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300 uppercase">Custom</span>}
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                                            {cat.isCustom && (
                                                <>
                                                    <button onClick={() => openEditModal(cat)} className="p-1.5 text-[var(--color-text-tertiary)] hover:text-brand-500 rounded-lg hover:bg-[var(--color-bg-tertiary)]"><Edit2 className="w-4 h-4" /></button>
                                                    <button onClick={() => handleDeleteCategory(cat.id, cat.name)} className="p-1.5 text-[var(--color-text-tertiary)] hover:text-danger-500 rounded-lg hover:bg-[var(--color-bg-tertiary)]"><Trash2 className="w-4 h-4" /></button>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Expense Section */}
                    {(tagFilter === 'all' || tagFilter === 'expense') && (
                        <div>
                            <p className="text-xs font-bold uppercase tracking-widest text-danger-600 dark:text-danger-400 mb-4 flex items-center gap-2">
                                <TrendingDown className="w-4 h-4" /> Expense Categories ({expenseCategories.length})
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                {filteredCats.filter(c => c.type === 'expense').map((cat: any) => (
                                    <div key={cat.id || cat.name} className="group flex items-center justify-between p-3 rounded-xl border border-[var(--color-border-secondary)] bg-[var(--color-bg-secondary)] hover:border-danger-300 transition-colors">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white" style={{ backgroundColor: cat.color || '#ef4444' }}>
                                                <CustomIcon name={cat.icon} className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <p className="text-sm font-bold text-[var(--color-text-primary)] tracking-wide">{cat.name}</p>
                                                {cat.isCustom && <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-brand-100 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300 uppercase">Custom</span>}
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                                            {cat.isCustom && (
                                                <>
                                                    <button onClick={() => openEditModal(cat)} className="p-1.5 text-[var(--color-text-tertiary)] hover:text-brand-500 rounded-lg hover:bg-[var(--color-bg-tertiary)]"><Edit2 className="w-4 h-4" /></button>
                                                    <button onClick={() => handleDeleteCategory(cat.id, cat.name)} className="p-1.5 text-[var(--color-text-tertiary)] hover:text-danger-500 rounded-lg hover:bg-[var(--color-bg-tertiary)]"><Trash2 className="w-4 h-4" /></button>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {filteredCats.length === 0 && (
                        <div className="text-center py-16 text-[var(--color-text-tertiary)] bg-[var(--color-bg-secondary)] rounded-2xl border border-dashed border-[var(--color-border-secondary)]">
                            <Tag className="w-8 h-8 mx-auto mb-3 opacity-50" />
                            <p className="text-sm font-bold tracking-wide">No categories found matching "{searchQuery}"</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Modal for Add/Edit */}
            <AnimatePresence>
                {isModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-[var(--color-bg-primary)] border border-[var(--color-border-primary)] rounded-3xl w-full max-w-md shadow-2xl overflow-hidden"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="flex items-center justify-between p-6 border-b border-[var(--color-border-primary)]">
                                <h2 className="text-xl font-bold text-[var(--color-text-primary)]">
                                    {editingCategory ? 'Edit Category' : 'Create Custom Category'}
                                </h2>
                                <button onClick={() => setIsModalOpen(false)} className="p-2 text-[var(--color-text-tertiary)] hover:bg-[var(--color-bg-tertiary)] rounded-xl">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                            <form onSubmit={handleSaveCategory} className="p-6 space-y-5">
                                <div>
                                    <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2">Category Name</label>
                                    <input
                                        type="text" required value={formState.name} onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                                        className="w-full bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] rounded-xl px-4 py-3 text-[var(--color-text-primary)] focus:ring-2 focus:ring-brand-500 focus:outline-none placeholder:text-[var(--color-text-tertiary)] font-medium"
                                        placeholder="e.g. Sushi, Gym Membership, Crypto"
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2">Type</label>
                                        <div className="flex rounded-xl bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] p-1">
                                            <button type="button" onClick={() => setFormState({ ...formState, type: 'income', color: '#22c55e' })} className={clsx('flex-1 py-2 text-sm font-bold rounded-lg transition-colors', formState.type === 'income' ? 'bg-success-500 text-white shadow-sm' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]')}>Income</button>
                                            <button type="button" onClick={() => setFormState({ ...formState, type: 'expense', color: '#ef4444' })} className={clsx('flex-1 py-2 text-sm font-bold rounded-lg transition-colors', formState.type === 'expense' ? 'bg-danger-500 text-white shadow-sm' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]')}>Expense</button>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2">Color Picker</label>
                                        <div className="h-10 rounded-xl overflow-hidden border border-[var(--color-border-primary)]">
                                            <input
                                                type="color" value={formState.color} onChange={(e) => setFormState({ ...formState, color: e.target.value })}
                                                className="w-full h-full p-0 border-0 cursor-pointer"
                                            />
                                        </div>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2">Select Icon</label>
                                    <div className="grid grid-cols-8 gap-2 max-h-40 overflow-y-auto p-1 custom-scrollbar">
                                        {iconOptions.map((iconOption) => {
                                            const IconComp = iconOption.component;
                                            const isSelected = formState.icon === iconOption.name;
                                            return (
                                                <button
                                                    key={iconOption.name} type="button" onClick={() => setFormState({ ...formState, icon: iconOption.name })}
                                                    className={clsx('w-10 h-10 rounded-lg flex items-center justify-center transition-all', isSelected ? 'bg-brand-500 text-white shadow-md transform scale-110' : 'bg-[var(--color-bg-secondary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-tertiary)] hover:text-[var(--color-text-primary)] hover:scale-105')}
                                                >
                                                    <IconComp className="w-5 h-5" />
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                                <div className="pt-4 border-t border-[var(--color-border-primary)] flex gap-3">
                                    <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 px-4 py-3 rounded-xl border border-[var(--color-border-primary)] text-[var(--color-text-primary)] font-bold hover:bg-[var(--color-bg-secondary)] transition-colors">Cancel</button>
                                    <button type="submit" className="flex-1 px-4 py-3 rounded-xl bg-brand-600 text-white font-bold hover:bg-brand-700 shadow-glow-brand transition-all flex items-center justify-center gap-2">
                                        {editingCategory ? <Check className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
                                        {editingCategory ? 'Save Changes' : 'Add Category'}
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
         </motion.div>
    );
};
