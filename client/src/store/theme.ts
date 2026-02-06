import { create } from 'zustand';

interface ThemeState {
    theme: 'light' | 'dark';
    toggleTheme: () => void;
}

export const useThemeStore = create<ThemeState>((set) => {
    const applyTheme = (theme: 'light' | 'dark') => {
        console.log("apply theme", theme);
        const root = document.documentElement;
        if (theme === 'dark') {
            root.classList.add('dark');
        } else {
            root.classList.remove('dark');
        }
    };

    const getInitialTheme = (): 'light' | 'dark' => {
        const stored = localStorage.getItem('theme') as 'light' | 'dark';
        const theme =
            stored ??
            (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

        applyTheme(theme);
        return theme;
    };

    return {
        theme: getInitialTheme(),
        toggleTheme: () =>
            set((state) => {
                const newTheme = state.theme === 'light' ? 'dark' : 'light';
                localStorage.setItem('theme', newTheme);
                applyTheme(newTheme);
                return { theme: newTheme };
            }),
    };
});