import React, { useState } from 'react';
import { Modal } from './Modal';
import { Upload, FileText, AlertTriangle, Check } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '../../utils/apiClient';
import toast from 'react-hot-toast';

interface ImportModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export const ImportModal: React.FC<ImportModalProps> = ({ isOpen, onClose }) => {
    const queryClient = useQueryClient();
    const [file, setFile] = useState<File | null>(null);
    const [previewData, setPreviewData] = useState<any[]>([]);
    const [step, setStep] = useState<'upload' | 'preview'>('upload');

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0];
        if (!selectedFile) return;
        setFile(selectedFile);
        
        const reader = new FileReader();
        reader.onload = (event) => {
            const text = event.target?.result as string;
            if (selectedFile.name.endsWith('.csv')) {
                const rows = text.split('\n');
                const parsed = [];
                // Simple CSV parser assuming: Date, Description, Amount, Category, Type
                for (let i = 1; i < rows.length; i++) {
                    const row = rows[i].split(',');
                    if (row.length >= 5) {
                        parsed.push({
                            date: row[0].trim(),
                            description: row[1].trim(),
                            amount: row[2].trim(),
                            category: row[3].trim(),
                            type: row[4].trim().toLowerCase() === 'income' ? 'income' : 'expense'
                        });
                    }
                }
                setPreviewData(parsed.slice(0, 10)); // preview first 10
                setStep('preview');
            } else {
                toast.error('Only CSV files are supported for now');
                setFile(null);
            }
        };
        reader.readAsText(selectedFile);
    };

    const importMutation = useMutation({
        mutationFn: async (transactions: any[]) => {
            const res = await apiClient.post('/transactions/bulk', { transactions });
            return res.data;
        },
        onSuccess: (data) => {
            toast.success(data.message || 'Transactions imported successfully');
            queryClient.invalidateQueries({ queryKey: ['transactions'] });
            queryClient.invalidateQueries({ queryKey: ['dashboard_summary'] });
            setFile(null);
            setPreviewData([]);
            setStep('upload');
            onClose();
        },
        onError: () => toast.error('Failed to import transactions')
    });

    const handleImport = () => {
        if (!file || previewData.length === 0) return;
        // In reality, we'd parse the whole file again or keep it in memory
        // For simplicity, we just use the previewData if it's small, but we should parse all
        const reader = new FileReader();
        reader.onload = (event) => {
            const text = event.target?.result as string;
            const rows = text.split('\n');
            const allParsed = [];
            for (let i = 1; i < rows.length; i++) {
                const row = rows[i].split(',');
                if (row.length >= 5) {
                    allParsed.push({
                        date: row[0].trim(),
                        description: row[1].trim(),
                        amount: parseFloat(row[2].trim()),
                        category: row[3].trim(),
                        type: row[4].trim().toLowerCase() === 'income' ? 'income' : 'expense'
                    });
                }
            }
            if (allParsed.length > 0) {
                importMutation.mutate(allParsed);
            } else {
                toast.error('No valid transactions found');
            }
        };
        reader.readAsText(file);
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Import Bulk Transactions">
            {step === 'upload' ? (
                <div className="flex flex-col items-center py-6">
                    <div className="w-full relative py-12 px-6 border-2 border-dashed border-[var(--color-border-primary)] rounded-3xl hover:border-brand-500 hover:bg-brand-50/50 dark:hover:bg-brand-900/10 transition-colors flex flex-col items-center text-center cursor-pointer">
                        <input 
                            type="file" 
                            accept=".csv"
                            onChange={handleFileChange}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                        <div className="w-16 h-16 bg-brand-100 text-brand-600 rounded-full flex items-center justify-center mb-4">
                            <Upload className="w-8 h-8" />
                        </div>
                        <h3 className="text-lg font-bold text-[var(--color-text-primary)] mb-2">Click or drag CSV file here</h3>
                        <p className="text-sm font-medium text-[var(--color-text-tertiary)] max-w-xs">
                            Format: Date, Description, Amount, Category, Type
                        </p>
                    </div>
                    <div className="w-full mt-6 bg-[var(--color-bg-secondary)] p-4 rounded-xl border border-[var(--color-border-primary)] flex gap-3 text-left">
                        <AlertTriangle className="w-5 h-5 text-warning-500 flex-shrink-0" />
                        <div>
                            <p className="text-sm border-b border-warning-200/20 pb-1 mb-1 font-bold text-[var(--color-text-primary)]">Supported Format</p>
                            <p className="text-xs text-[var(--color-text-secondary)]">Please ensure your CSV has headers in this exact order: <br/><code>Date, Description, Amount, Category, Type</code><br/><span className="text-success-600 dark:text-success-400 font-medium">Leave Category blank — AI will auto-categorize missing rows.</span></p>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="py-2">
                    <div className="flex items-center justify-between mb-4 p-3 bg-brand-50 dark:bg-brand-900/20 text-brand-700 dark:text-brand-300 rounded-xl border border-brand-100 dark:border-brand-500/20">
                        <div className="flex items-center gap-2">
                            <FileText className="w-5 h-5" />
                            <span className="text-sm font-bold">{file?.name}</span>
                        </div>
                        <button onClick={() => setStep('upload')} className="text-xs font-bold px-3 py-1 bg-white dark:bg-[var(--color-bg-elevated)] rounded-full hover:shadow-sm">
                            Change File
                        </button>
                    </div>

                    <p className="text-sm font-bold text-[var(--color-text-primary)] mb-3">Preview (First 10 Rows)</p>
                    <div className="overflow-x-auto border border-[var(--color-border-primary)] rounded-xl max-h-64 mb-6 relative custom-scrollbar">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-[var(--color-bg-secondary)] sticky top-0 z-10 shadow-sm">
                                <tr>
                                    <th className="px-4 py-2 font-bold text-[var(--color-text-tertiary)] uppercase whitespace-nowrap">Date</th>
                                    <th className="px-4 py-2 font-bold text-[var(--color-text-tertiary)] uppercase whitespace-nowrap">Description</th>
                                    <th className="px-4 py-2 font-bold text-[var(--color-text-tertiary)] uppercase whitespace-nowrap">Amount</th>
                                    <th className="px-4 py-2 font-bold text-[var(--color-text-tertiary)] uppercase whitespace-nowrap">Category</th>
                                    <th className="px-4 py-2 font-bold text-[var(--color-text-tertiary)] uppercase whitespace-nowrap">Type</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--color-border-secondary)] bg-[var(--color-bg-elevated)]">
                                {previewData.map((row, i) => (
                                    <tr key={i} className="hover:bg-[var(--color-bg-secondary)]">
                                        <td className="px-4 py-2 font-medium">{row.date}</td>
                                        <td className="px-4 py-2 font-medium truncate max-w-[150px]" title={row.description}>{row.description}</td>
                                        <td className="px-4 py-2 font-bold tabular-nums">₹{row.amount}</td>
                                        <td className="px-4 py-2 text-[var(--color-text-secondary)]">{row.category}</td>
                                        <td className="px-4 py-2">
                                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${row.type === 'income' ? 'bg-success-50 text-success-600' : 'bg-surface-100 text-surface-600'}`}>
                                                {row.type}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <button 
                        onClick={handleImport}
                        disabled={importMutation.isPending} 
                        className="w-full btn-primary py-3 rounded-xl flex items-center justify-center gap-2 shadow-glow-brand"
                    >
                        {importMutation.isPending ? 'Importing...' : <><Check className="w-5 h-5"/> Confirm Import</>}
                    </button>
                </div>
            )}
        </Modal>
    );
};
