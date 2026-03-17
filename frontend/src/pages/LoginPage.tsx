import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Alert } from '../components/ui/Alert';
import toast from 'react-hot-toast';
import { Mail, Lock, TrendingUp, User as UserIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const LoginPage: React.FC = () => {
    const navigate = useNavigate();
    const { login, register, isAuthenticated } = useAuth();
    const [isLogin, setIsLogin] = useState(true);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    React.useEffect(() => {
        if (isAuthenticated) {
            navigate('/dashboard', { replace: true });
        }
    }, [isAuthenticated, navigate]);

    const [loginData, setLoginData] = useState({
        email: '',
        password: '',
    });

    const [registerData, setRegisterData] = useState({
        email: '',
        password: '',
        full_name: '',
    });

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            await login(loginData);
            toast.success('Login successful');
            navigate('/dashboard', { replace: true });
        } catch (err: any) {
            const errorMsg = err.response?.data?.message || err.message || 'Invalid email or password';
            setError(errorMsg);
            toast.error(errorMsg);
        } finally {
            setLoading(false);
        }
    };

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            await register(registerData);
            toast.success('Registration successful');
            navigate('/dashboard', { replace: true });
        } catch (err: any) {
            const errorMsg = err.response?.data?.message || err.message || 'Registration failed';
            setError(errorMsg);
            toast.error(errorMsg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen relative flex items-center justify-center p-4 overflow-hidden bg-[var(--color-bg-primary)]">
            {/* Immersive Animated Background */}
            <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none">
                <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-brand-500/20 rounded-full blur-[100px] animate-pulse-slow" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-500/20 rounded-full blur-[100px] animate-pulse-slow" style={{ animationDelay: '1s' }} />
                <div className="absolute top-[40%] left-[60%] w-[30%] h-[30%] bg-pink-500/10 rounded-full blur-[80px] animate-pulse-slow" style={{ animationDelay: '2s' }} />
            </div>

            <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="max-w-md w-full relative z-10"
            >
                {/* Logo & Title */}
                <div className="text-center mb-8">
                    <motion.div 
                        whileHover={{ scale: 1.05 }}
                        className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-brand-500 to-brand-700 rounded-2xl shadow-glow-brand mb-4"
                    >
                        <TrendingUp className="text-white w-8 h-8" />
                    </motion.div>
                    <h1 className="text-display text-[var(--color-text-primary)] font-bold mb-2">FinanceAI</h1>
                    <p className="text-[var(--color-text-tertiary)] text-body-lg">The Intelligent Financial Command Center</p>
                </div>

                {/* Auth Card */}
                <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] rounded-3xl shadow-modal backdrop-blur-xl p-8 relative overflow-hidden">
                    
                    {/* Toggle */}
                    <div className="flex p-1 mb-8 bg-[var(--color-bg-secondary)] rounded-xl">
                        <button
                            onClick={() => { setIsLogin(true); setError(''); }}
                            className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition-all duration-200 ${isLogin
                                ? 'bg-[var(--color-bg-elevated)] text-[var(--color-text-primary)] shadow-sm'
                                : 'text-[var(--color-text-tertiary)] hover:text-[var(--color-text-secondary)]'
                                }`}
                        >
                            Log In
                        </button>
                        <button
                            onClick={() => { setIsLogin(false); setError(''); }}
                            className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition-all duration-200 ${!isLogin
                                ? 'bg-[var(--color-bg-elevated)] text-[var(--color-text-primary)] shadow-sm'
                                : 'text-[var(--color-text-tertiary)] hover:text-[var(--color-text-secondary)]'
                                }`}
                        >
                            Sign Up
                        </button>
                    </div>

                    <AnimatePresence mode="wait">
                        {error && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="mb-6"
                            >
                                <Alert type="error" message={error} onClose={() => setError('')} />
                            </motion.div>
                        )}
                    </AnimatePresence>

                    <AnimatePresence mode="wait">
                        {isLogin ? (
                            <motion.form 
                                key="login"
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                transition={{ duration: 0.2 }}
                                onSubmit={handleLogin} 
                                className="space-y-5"
                            >
                                <Input
                                    type="email"
                                    label="Email Address"
                                    placeholder="demo@financeai.com"
                                    value={loginData.email}
                                    onChange={(e) => setLoginData({ ...loginData, email: e.target.value })}
                                    icon={<Mail size={20} />}
                                    required
                                />
                                <Input
                                    type="password"
                                    label="Password"
                                    placeholder="••••••••"
                                    value={loginData.password}
                                    onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                                    icon={<Lock size={20} />}
                                    required
                                />
                                <div className="pt-2">
                                    <Button type="submit" isLoading={loading} className="w-full text-lg py-6" size="lg">
                                        Access Platform
                                    </Button>
                                </div>
                                <p className="text-center text-xs text-[var(--color-text-tertiary)] mt-4">
                                    Demo access: demo / demo123 OR admin / admin123
                                </p>
                            </motion.form>
                        ) : (
                            <motion.form 
                                key="register"
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 20 }}
                                transition={{ duration: 0.2 }}
                                onSubmit={handleRegister} 
                                className="space-y-5"
                            >
                                <Input
                                    type="text"
                                    label="Full Name"
                                    placeholder="John Doe"
                                    value={registerData.full_name}
                                    onChange={(e) => setRegisterData({ ...registerData, full_name: e.target.value })}
                                    icon={<UserIcon size={20} />}
                                    required
                                />
                                <Input
                                    type="email"
                                    label="Email Address"
                                    placeholder="john@example.com"
                                    value={registerData.email}
                                    onChange={(e) => setRegisterData({ ...registerData, email: e.target.value })}
                                    icon={<Mail size={20} />}
                                    required
                                />
                                <Input
                                    type="password"
                                    label="Create Password"
                                    placeholder="••••••••"
                                    value={registerData.password}
                                    onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })}
                                    icon={<Lock size={20} />}
                                    required
                                />
                                <div className="pt-2">
                                    <Button type="submit" isLoading={loading} className="w-full text-lg py-6" size="lg">
                                        Create Account
                                    </Button>
                                </div>
                            </motion.form>
                        )}
                    </AnimatePresence>
                </div>

                {/* Footer */}
                <p className="text-center text-[var(--color-text-tertiary)] text-xs mt-8 font-medium uppercase tracking-wider">
                    Enterprise-Grade • Secure • AI-Powered
                </p>
            </motion.div>
        </div>
    );
};
