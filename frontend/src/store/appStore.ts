import { create } from 'zustand';

export interface Notification {
    id: string;
    type: 'info' | 'success' | 'warning' | 'error';
    title: string;
    message: string;
    timestamp: Date;
    read: boolean;
    action?: { label: string; href: string };
}

interface AppState {
    notifications: Notification[];
    commandPaletteOpen: boolean;
    confirmModal: {
        open: boolean;
        title: string;
        message: string;
        confirmLabel: string;
        variant: 'danger' | 'warning' | 'primary';
        onConfirm: () => void;
    } | null;

    addNotification: (notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => void;
    markNotificationRead: (id: string) => void;
    markAllNotificationsRead: () => void;
    clearNotifications: () => void;
    setCommandPaletteOpen: (open: boolean) => void;
    showConfirmModal: (config: {
        title: string;
        message: string;
        confirmLabel?: string;
        variant?: 'danger' | 'warning' | 'primary';
        onConfirm: () => void;
    }) => void;
    closeConfirmModal: () => void;
}

export const useAppStore = create<AppState>()((set) => ({
    notifications: [],
    commandPaletteOpen: false,
    confirmModal: null,

    addNotification: (notification) => {
        const newNotification: Notification = {
            ...notification,
            id: crypto.randomUUID(),
            timestamp: new Date(),
            read: false,
        };
        set((state) => ({
            notifications: [newNotification, ...state.notifications],
        }));
    },

    markNotificationRead: (id) => {
        set((state) => ({
            notifications: state.notifications.map((n) =>
                n.id === id ? { ...n, read: true } : n
            ),
        }));
    },

    markAllNotificationsRead: () => {
        set((state) => ({
            notifications: state.notifications.map((n) => ({ ...n, read: true })),
        }));
    },

    clearNotifications: () => {
        set({ notifications: [] });
    },

    setCommandPaletteOpen: (open) => {
        set({ commandPaletteOpen: open });
    },

    showConfirmModal: (config) => {
        set({
            confirmModal: {
                open: true,
                title: config.title,
                message: config.message,
                confirmLabel: config.confirmLabel || 'Confirm',
                variant: config.variant || 'primary',
                onConfirm: config.onConfirm,
            },
        });
    },

    closeConfirmModal: () => {
        set({ confirmModal: null });
    },
}));
