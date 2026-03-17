import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Upload, Camera, Scan, FileText, CheckCircle, Loader2, AlertTriangle, Image } from 'lucide-react';
import apiClient from '../utils/apiClient';
import toast from 'react-hot-toast';
import { useQueryClient } from '@tanstack/react-query';

export const ReceiptsPage: React.FC = () => {
    const queryClient = useQueryClient();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isScanning, setIsScanning] = useState(false);
    const [scannedData, setScannedData] = useState<any>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setPreviewUrl(URL.createObjectURL(file));
        scanReceipt(file);
    };

    const scanReceipt = async (file: File) => {
        setIsScanning(true);
        setScannedData(null);
        try {
            const formData = new FormData();
            formData.append('receipt', file);
            const res = await apiClient.post('/receipts/scan', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setScannedData(res.data.data);
        } catch (err: any) {
            toast.error(err?.response?.data?.message || 'Failed to scan receipt. Try again.');
        } finally {
            setIsScanning(false);
        }
    };

    const handleSaveTransaction = async () => {
        if (!scannedData) return;
        setIsSaving(true);
        try {
            await apiClient.post('/transactions', {
                type: 'expense',
                amount: scannedData.amount || 0,
                description: scannedData.merchant || scannedData.description || 'Receipt scan',
                category: scannedData.category || 'Other',
                date: scannedData.date || new Date().toISOString().split('T')[0],
                source: 'ocr',
                notes: `Scanned receipt from ${scannedData.merchant || 'unknown'}`
            });
            toast.success('Transaction saved from receipt!');
            queryClient.invalidateQueries({ queryKey: ['transactions'] });
            queryClient.invalidateQueries({ queryKey: ['dashboard_summary'] });
            setScannedData(null);
            setPreviewUrl(null);
        } catch (err) {
            toast.error('Failed to save transaction');
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6 lg:space-y-8">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="page-title text-transparent bg-clip-text bg-gradient-to-r from-brand-600 to-indigo-600 dark:from-white dark:to-slate-300">
                        Receipt Scanner
                    </h1>
                    <p className="page-subtitle">Upload a receipt photo to auto-extract and log your expense.</p>
                </div>
                <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isScanning}
                    className="btn-primary flex items-center gap-2 px-6 py-3 rounded-xl shadow-glow-brand"
                >
                    <Camera className="w-4 h-4" />
                    {isScanning ? 'Scanning...' : 'Scan New Receipt'}
                </button>
            </div>

            <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={handleFileSelect}
                className="hidden"
            />

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                {/* Upload area */}
                <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-6">
                    <div className="flex items-center gap-2 mb-5">
                        <Scan className="w-5 h-5 text-brand-500" />
                        <h2 className="text-lg font-bold text-[var(--color-text-primary)]">Upload Receipt</h2>
                    </div>

                    {previewUrl ? (
                        <div className="relative">
                            <img src={previewUrl} alt="Receipt preview" className="w-full max-h-80 object-contain rounded-xl border border-[var(--color-border-primary)]" />
                            {isScanning && (
                                <div className="absolute inset-0 bg-[var(--color-bg-elevated)]/80 backdrop-blur-sm flex flex-col items-center justify-center rounded-xl">
                                    <div className="relative mb-4">
                                        <div className="w-16 h-16 rounded-full bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center">
                                            <Scan className="w-8 h-8 text-brand-600 animate-pulse" />
                                        </div>
                                        <div className="absolute inset-0 rounded-full border-4 border-brand-500 border-t-transparent animate-spin" />
                                    </div>
                                    <p className="text-sm font-bold text-[var(--color-text-primary)]">AI Scanning Receipt...</p>
                                    <p className="text-xs text-[var(--color-text-tertiary)] mt-1">Extracting amount, date & merchant</p>
                                </div>
                            )}
                            <button
                                onClick={() => { setPreviewUrl(null); setScannedData(null); }}
                                className="mt-4 w-full btn-secondary text-sm py-2 rounded-xl"
                            >
                                Clear & Upload Another
                            </button>
                        </div>
                    ) : (
                        <div
                            onClick={() => fileInputRef.current?.click()}
                            className="border-2 border-dashed border-[var(--color-border-primary)] rounded-2xl p-12 text-center cursor-pointer hover:border-brand-400 hover:bg-brand-50/30 dark:hover:bg-brand-900/10 transition-all duration-300 group"
                        >
                            <div className="w-16 h-16 mx-auto bg-brand-100 dark:bg-brand-900/30 text-brand-600 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                                <Upload className="w-8 h-8" />
                            </div>
                            <h3 className="text-base font-bold text-[var(--color-text-primary)] mb-2">Drop receipt here or click to upload</h3>
                            <p className="text-sm text-[var(--color-text-tertiary)] mb-4">Supports JPG, PNG, WEBP or PDF</p>
                            <div className="inline-flex items-center gap-2 px-4 py-2 bg-brand-600 text-white text-sm font-bold rounded-xl shadow-glow-brand">
                                <Camera className="w-4 h-4" /> Choose File
                            </div>
                        </div>
                    )}
                </div>

                {/* Extracted data panel */}
                <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-6">
                    <div className="flex items-center gap-2 mb-5">
                        <FileText className="w-5 h-5 text-brand-500" />
                        <h2 className="text-lg font-bold text-[var(--color-text-primary)]">Extracted Data</h2>
                    </div>

                    {isScanning ? (
                        <div className="flex flex-col items-center justify-center py-16 text-[var(--color-text-tertiary)]">
                            <Loader2 className="w-10 h-10 animate-spin text-brand-500 mb-4" />
                            <p className="text-sm font-bold">AI is reading your receipt...</p>
                        </div>
                    ) : scannedData ? (
                        <div className="space-y-4">
                            <div className="flex items-center gap-2 p-3 rounded-xl bg-success-50 dark:bg-success-900/20 border border-success-200/60 dark:border-success-500/20 mb-6">
                                <CheckCircle className="w-5 h-5 text-success-500 flex-shrink-0" />
                                <p className="text-sm font-bold text-success-700 dark:text-success-400">Receipt scanned successfully!</p>
                            </div>

                            {[
                                { label: 'Merchant / Description', value: scannedData.merchant || scannedData.description, editable: true, field: 'merchant' },
                                { label: 'Amount (₹)', value: scannedData.amount, editable: true, field: 'amount' },
                                { label: 'Date', value: scannedData.date, editable: true, field: 'date' },
                                { label: 'Category', value: scannedData.category, editable: false, field: 'category' },
                            ].map((item) => (
                                <div key={item.field}>
                                    <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-1.5">{item.label}</label>
                                    <input
                                        type={item.field === 'amount' ? 'number' : item.field === 'date' ? 'date' : 'text'}
                                        value={item.value || ''}
                                        onChange={(e) => setScannedData({ ...scannedData, [item.field]: e.target.value })}
                                        className="w-full bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] rounded-xl px-4 py-2.5 text-sm font-medium focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                                    />
                                </div>
                            ))}

                            <button
                                onClick={handleSaveTransaction}
                                disabled={isSaving}
                                className="w-full btn-primary py-3 rounded-xl mt-4 flex items-center justify-center gap-2 shadow-glow-brand"
                            >
                                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                                {isSaving ? 'Saving...' : 'Save as Transaction'}
                            </button>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center py-16 text-[var(--color-text-tertiary)] text-center">
                            <Image className="w-12 h-12 mb-4 opacity-30" />
                            <p className="text-sm font-bold mb-1">No receipt scanned yet</p>
                            <p className="text-xs max-w-xs">Upload a receipt image on the left and the AI will automatically extract the merchant, amount, date, and category.</p>
                            <div className="mt-6 grid grid-cols-3 gap-3 w-full max-w-xs text-center">
                                {['Merchant', 'Amount', 'Date'].map((hint) => (
                                    <div key={hint} className="flex items-center justify-center gap-1 bg-[var(--color-bg-secondary)] rounded-lg py-2 px-3">
                                        <AlertTriangle className="w-3 h-3 text-warning-500" />
                                        <span className="text-xs font-bold">{hint}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Tips */}
            <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-2xl p-6 shadow-card">
                <h3 className="text-sm font-bold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-warning-500" /> Tips for Better Scanning
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {[
                        { title: 'Good Lighting', desc: 'Ensure the receipt is well-lit without shadows or glare.' },
                        { title: 'Flat & Straight', desc: 'Place the receipt flat on a surface and shoot from directly above.' },
                        { title: 'All Text Visible', desc: 'Make sure the total amount, date, and merchant are fully visible.' },
                    ].map((tip) => (
                        <div key={tip.title} className="flex gap-3">
                            <div className="w-8 h-8 rounded-lg bg-warning-50 dark:bg-warning-900/20 flex items-center justify-center flex-shrink-0">
                                <AlertTriangle className="w-4 h-4 text-warning-500" />
                            </div>
                            <div>
                                <p className="text-xs font-bold text-[var(--color-text-primary)]">{tip.title}</p>
                                <p className="text-xs text-[var(--color-text-tertiary)] mt-0.5">{tip.desc}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </motion.div>
    );
};
