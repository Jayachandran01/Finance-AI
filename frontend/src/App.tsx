import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { Layout } from './components/layout/Layout';

// Pages
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { BudgetsPage } from './pages/BudgetsPage';

import { InsightsPage } from './pages/InsightsPage';
import { SavingsGoalsPage } from './pages/SavingsGoalsPage';
import { ReceiptsPage } from './pages/ReceiptsPage';
import { GoalPlannerPage } from './pages/GoalPlannerPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { SettingsPage } from './pages/SettingsPage';
import { Toaster } from 'react-hot-toast';

const queryClient = new QueryClient();

function App() {
    return (
        <QueryClientProvider client={queryClient}>
            <AuthProvider>
                <BrowserRouter>
                <Routes>
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<Navigate to="/login" replace />} />
                    <Route
                        path="/"
                        element={
                            <ProtectedRoute>
                                <Layout />
                            </ProtectedRoute>
                        }
                    >
                        <Route index element={<Navigate to="/dashboard" replace />} />
                        <Route path="dashboard" element={<DashboardPage />} />
                        <Route path="transactions" element={<TransactionsPage />} />
                        <Route path="budgets" element={<BudgetsPage />} />
                        <Route path="savings" element={<SavingsGoalsPage />} />
                        <Route path="categories" element={<CategoriesPage />} />
                        <Route path="analytics" element={<AnalyticsPage />} />
                        <Route path="planner" element={<GoalPlannerPage />} />
                        <Route path="receipts" element={<ReceiptsPage />} />
                        <Route path="assistant" element={<InsightsPage />} />
                        <Route path="settings" element={<SettingsPage />} />
                    </Route>
                    <Route path="*" element={<Navigate to="/dashboard" replace />} />
                </Routes>
                <Toaster
                    position="bottom-right"
                    toastOptions={{
                        duration: 4000,
                        className: 'toast-enterprise',
                        style: {
                            background: 'var(--color-bg-elevated)',
                            color: 'var(--color-text-primary)',
                            border: '1px solid var(--color-border-primary)',
                            boxShadow: '0 4px 12px -2px rgb(0 0 0 / 0.08)',
                        },
                    }}
                />
            </BrowserRouter>
        </AuthProvider>
    </QueryClientProvider>
    );
}

export default App;
