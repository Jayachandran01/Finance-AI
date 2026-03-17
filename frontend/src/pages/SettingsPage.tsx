import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
    User,
    Mail,
    Lock,
    Bell,
    Globe,
    Moon,
    Sun,
    Monitor,
    Shield,
    CreditCard,
    Save,
    Loader2
} from 'lucide-react';
import clsx from 'clsx';
import apiClient from '../utils/apiClient';
import toast from 'react-hot-toast';

export const SettingsPage: React.FC = () => {
    const queryClient = useQueryClient();
    const [activeTab, setActiveTab] = useState('profile');

    const [profileData, setProfileData] = useState({ name: '', currency: 'INR', timezone: 'Asia/Kolkata', email_notifications: true });
    const [passwordData, setPasswordData] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });

    // Fetch Profile
    const { data: user, isLoading } = useQuery({
        queryKey: ['me'],
        queryFn: async () => {
            const res = await apiClient.get('/auth/me');
            return res.data.data;
        }
    });

    useEffect(() => {
        if (user) {
            setProfileData({
                name: user.name || '',
                currency: user.currency || 'INR',
                timezone: user.timezone || 'Asia/Kolkata',
                email_notifications: user.email_notifications ?? true
            });
        }
    }, [user]);

    // Update Profile
    const updateProfileMutation = useMutation({
        mutationFn: async (payload: any) => {
            const res = await apiClient.put('/auth/profile', payload);
            return res.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['me'] });
            toast.success('Profile updated successfully');
        },
        onError: () => toast.error('Failed to update profile')
    });

    // Update Password
    const changePasswordMutation = useMutation({
        mutationFn: async (payload: any) => {
            const res = await apiClient.put('/auth/change-password', payload);
            return res.data;
        },
        onSuccess: () => {
            toast.success('Password changed successfully');
            setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.message || 'Failed to change password');
        }
    });

    const handleProfileSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        updateProfileMutation.mutate(profileData);
    };

    const handlePasswordSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (passwordData.newPassword !== passwordData.confirmPassword) {
            return toast.error('New passwords do not match');
        }
        changePasswordMutation.mutate({
            currentPassword: passwordData.currentPassword,
            newPassword: passwordData.newPassword
        });
    };

    const renderTabContent = () => {
        if (isLoading) {
            return (
                <div className="flex flex-col items-center justify-center py-20 text-[var(--color-text-tertiary)] w-full">
                    <Loader2 className="w-8 h-8 animate-spin mb-4 text-brand-500" />
                    <p className="text-sm font-bold tracking-wide">Loading settings...</p>
                </div>
            );
        }

        switch (activeTab) {
            case 'profile':
                return (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                        <div className="flex items-center gap-6 mb-8">
                            <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-brand-500 to-indigo-500 flex items-center justify-center text-3xl font-bold text-white shadow-glow-brand ring-4 ring-[var(--color-bg-primary)]">
                                {user?.name?.charAt(0) || 'U'}
                            </div>
                            <div>
                                <h2 className="text-xl font-bold text-[var(--color-text-primary)]">{user?.name}</h2>
                                <p className="text-sm text-[var(--color-text-secondary)] font-medium mt-1 mb-2">{user?.email}</p>
                                <span className="text-[10px] font-bold uppercase tracking-wider bg-brand-50 dark:bg-brand-900/20 text-brand-600 px-2.5 py-1 rounded-md">
                                    {user?.role === 'admin' ? 'Administrator' : 'Standard User'}
                                </span>
                            </div>
                        </div>

                        <form onSubmit={handleProfileSubmit} className="space-y-6 max-w-2xl">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2">Display Name</label>
                                    <div className="relative">
                                        <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-tertiary)]" />
                                        <input type="text" value={profileData.name} onChange={(e) => setProfileData({ ...profileData, name: e.target.value })} className="input-field pl-11" />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2">Email Address</label>
                                    <div className="relative">
                                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-tertiary)]" />
                                        <input type="email" value={user?.email} disabled className="input-field pl-11 opacity-60 cursor-not-allowed" />
                                    </div>
                                    <p className="text-[10px] text-[var(--color-text-tertiary)] mt-1 ml-1 font-medium">Email cannot be changed directly.</p>
                                </div>
                            </div>
                            
                            <hr className="border-[var(--color-border-primary)]" />
                            
                            <h3 className="text-sm font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                                <Globe className="w-4 h-4 text-brand-500" /> Regional Preferences
                            </h3>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2">Primary Currency</label>
                                    <div className="relative">
                                        <CreditCard className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-tertiary)]" />
                                        <select value={profileData.currency} onChange={(e) => setProfileData({ ...profileData, currency: e.target.value })} className="input-field pl-11 appearance-none">
                                            <option value="INR">INR (₹) - Indian Rupee</option>
                                            <option value="USD">USD ($) - US Dollar</option>
                                            <option value="EUR">EUR (€) - Euro</option>
                                            <option value="GBP">GBP (£) - British Pound</option>
                                        </select>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2">Timezone</label>
                                    <div className="relative">
                                        <Globe className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-tertiary)]" />
                                        <select value={profileData.timezone} onChange={(e) => setProfileData({ ...profileData, timezone: e.target.value })} className="input-field pl-11 appearance-none">
                                            <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                                            <option value="America/New_York">America/New_York (EST)</option>
                                            <option value="Europe/London">Europe/London (GMT)</option>
                                            <option value="UTC">UTC</option>
                                        </select>
                                    </div>
                                </div>
                            </div>

                            <div className="flex justify-end pt-4">
                                <button type="submit" disabled={updateProfileMutation.isPending} className="btn-primary flex items-center gap-2 px-8">
                                    {updateProfileMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                                    Save Changes
                                </button>
                            </div>
                        </form>
                    </motion.div>
                );
            case 'security':
                return (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 max-w-xl">
                         <div className="mb-6 pb-6 border-b border-[var(--color-border-primary)]">
                            <h2 className="text-xl font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                                <Shield className="w-5 h-5 text-brand-500" /> Account Security
                            </h2>
                            <p className="text-sm text-[var(--color-text-secondary)] mt-1">Manage your password and security settings to keep your account safe.</p>
                        </div>

                        <form onSubmit={handlePasswordSubmit} className="space-y-5">
                            <div>
                                <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2">Current Password</label>
                                <div className="relative">
                                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-tertiary)]" />
                                    <input required type="password" value={passwordData.currentPassword} onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })} className="input-field pl-11" placeholder="••••••••" />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2">New Password</label>
                                <div className="relative">
                                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-tertiary)]" />
                                    <input required type="password" value={passwordData.newPassword} onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })} className="input-field pl-11" placeholder="••••••••" minLength={6} />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2">Confirm New Password</label>
                                <div className="relative">
                                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-tertiary)]" />
                                    <input required type="password" value={passwordData.confirmPassword} onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })} className="input-field pl-11" placeholder="••••••••" minLength={6} />
                                </div>
                            </div>

                            <div className="flex justify-end pt-4">
                                <button type="submit" disabled={changePasswordMutation.isPending} className="btn-primary flex items-center gap-2">
                                    {changePasswordMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
                                    Update Password
                                </button>
                            </div>
                        </form>
                    </motion.div>
                );
            case 'notifications':
                return (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 max-w-2xl">
                        <div className="mb-6 pb-6 border-b border-[var(--color-border-primary)]">
                            <h2 className="text-xl font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                                <Bell className="w-5 h-5 text-brand-500" /> Notifications
                            </h2>
                            <p className="text-sm text-[var(--color-text-secondary)] mt-1">Choose what updates you want to receive.</p>
                        </div>
                        
                        <div className="space-y-4">
                            <label className="flex items-start justify-between p-4 rounded-xl border border-[var(--color-border-primary)] bg-[var(--color-bg-secondary)] cursor-pointer hover:border-brand-300 transition-colors">
                                <div className="flex-1 pr-4">
                                    <h4 className="text-sm font-bold text-[var(--color-text-primary)] mb-1">Weekly Digest</h4>
                                    <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">Receive a weekly email summarizing your income, expenses, and AI recommendations.</p>
                                </div>
                                <div className="relative inline-block w-12 mr-2 align-middle select-none transition duration-200 ease-in mt-1">
                                    <input type="checkbox" checked={profileData.email_notifications} onChange={(e) => {
                                        setProfileData({ ...profileData, email_notifications: e.target.checked });
                                        updateProfileMutation.mutate({ ...profileData, email_notifications: e.target.checked });
                                    }} className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer border-[var(--color-border-secondary)] checked:right-0 checked:border-brand-500 transition-all z-10" style={{ right: profileData.email_notifications ? '0' : '24px' }} />
                                    <label className={clsx('toggle-label block overflow-hidden h-6 rounded-full cursor-pointer transition-colors', profileData.email_notifications ? 'bg-brand-500' : 'bg-[var(--color-bg-tertiary)]')}></label>
                                </div>
                            </label>

                            <label className="flex items-start justify-between p-4 rounded-xl border border-[var(--color-border-primary)] bg-[var(--color-bg-secondary)] opacity-60 cursor-not-allowed">
                                <div className="flex-1 pr-4">
                                    <h4 className="text-sm font-bold text-[var(--color-text-primary)] mb-1">Budget Alerts</h4>
                                    <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">Get notified immediately when you exceed 80% of a category budget.</p>
                                </div>
                                <div className="relative inline-block w-12 mr-2 align-middle select-none mt-1">
                                    <input type="checkbox" disabled checked className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 right-0 border-brand-500" />
                                    <label className="toggle-label block overflow-hidden h-6 rounded-full cursor-pointer transition-colors bg-brand-500"></label>
                                </div>
                            </label>
                            <p className="text-[10px] text-[var(--color-text-tertiary)] text-right font-bold tracking-wider uppercase">Coming Soon (App-only for now)</p>
                        </div>
                    </motion.div>
                );
            case 'appearance':
                return (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 max-w-2xl">
                         <div className="mb-6 pb-6 border-b border-[var(--color-border-primary)]">
                            <h2 className="text-xl font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                                <Monitor className="w-5 h-5 text-brand-500" /> Interface Appearance
                            </h2>
                            <p className="text-sm text-[var(--color-text-secondary)] mt-1">Customize the look and feel of your dashboard.</p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <button 
                                onClick={() => {
                                    document.documentElement.classList.remove('dark');
                                    localStorage.setItem('theme', 'light');
                                }}
                                className="p-4 rounded-xl border-2 border-transparent bg-slate-50 hover:border-brand-300 hover:shadow-md transition-all flex flex-col items-center justify-center gap-3 relative focus:border-brand-500"
                            >
                                <Sun className="w-8 h-8 text-amber-500" />
                                <span className="text-sm font-bold text-slate-800">Light Mode</span>
                            </button>

                            <button 
                                onClick={() => {
                                    document.documentElement.classList.add('dark');
                                    localStorage.setItem('theme', 'dark');
                                }}
                                className="p-4 rounded-xl border-2 border-transparent bg-slate-900 border-[var(--color-border-primary)] hover:border-brand-500 hover:shadow-glow-brand transition-all flex flex-col items-center justify-center gap-3 relative"
                            >
                                <Moon className="w-8 h-8 text-indigo-400" />
                                <span className="text-sm font-bold text-white">Dark Mode</span>
                            </button>

                             <button className="p-4 rounded-xl border-2 border-[var(--color-border-primary)] bg-[var(--color-bg-secondary)] flex flex-col items-center justify-center gap-3 opacity-60 cursor-not-allowed">
                                <Monitor className="w-8 h-8 text-slate-400" />
                                <span className="text-sm font-bold text-[var(--color-text-primary)]">System Auto</span>
                            </button>
                        </div>
                    </motion.div>
                )
            default:
                return null;
        }
    };

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6 lg:space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="page-title text-transparent bg-clip-text bg-gradient-to-r from-brand-600 to-indigo-600 dark:from-white dark:to-slate-300">Account Settings</h1>
                    <p className="page-subtitle">Manage your profile, preferences, and security settings.</p>
                </div>
            </div>

            <div className="shadow-card bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-3xl overflow-hidden flex flex-col md:flex-row min-h-[600px]">
                {/* Vertical Tabs Sidebar */}
                <div className="w-full md:w-64 bg-[var(--color-bg-secondary)] border-b md:border-b-0 md:border-r border-[var(--color-border-primary)] p-4 md:p-6 shrink-0 z-10 relative">
                    <nav className="flex md:flex-col gap-2 overflow-x-auto no-scrollbar pb-2 md:pb-0">
                        <button
                            onClick={() => setActiveTab('profile')}
                            className={clsx('flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all whitespace-nowrap', activeTab === 'profile' ? 'bg-[var(--color-bg-primary)] text-brand-600 shadow-sm border border-[var(--color-border-primary)]' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-primary)]/50')}
                        >
                            <User className="w-4 h-4" /> Profile Info
                        </button>
                        <button
                            onClick={() => setActiveTab('security')}
                            className={clsx('flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all whitespace-nowrap', activeTab === 'security' ? 'bg-[var(--color-bg-primary)] text-brand-600 shadow-sm border border-[var(--color-border-primary)]' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-primary)]/50')}
                        >
                            <Shield className="w-4 h-4" /> Security
                        </button>
                        <button
                            onClick={() => setActiveTab('notifications')}
                            className={clsx('flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all whitespace-nowrap', activeTab === 'notifications' ? 'bg-[var(--color-bg-primary)] text-brand-600 shadow-sm border border-[var(--color-border-primary)]' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-primary)]/50')}
                        >
                            <Bell className="w-4 h-4" /> Notifications
                        </button>
                        <button
                            onClick={() => setActiveTab('appearance')}
                            className={clsx('flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all whitespace-nowrap', activeTab === 'appearance' ? 'bg-[var(--color-bg-primary)] text-brand-600 shadow-sm border border-[var(--color-border-primary)]' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-primary)]/50')}
                        >
                            <Monitor className="w-4 h-4" /> Appearance
                        </button>
                    </nav>
                </div>

                {/* Content Area */}
                <div className="flex-1 p-6 md:p-10 relative overflow-hidden">
                     {renderTabContent()}
                </div>
            </div>
        </motion.div>
    );
};
