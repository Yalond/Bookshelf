import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';
import { Link } from 'react-router-dom';
import { useThemeStore } from '../store/theme';
import { useAuthStore } from '../store/auth';
import { BookCard, type Book } from '../components/BookCard';
import { ManageTagsModal } from '../components/ManageTagsModal';

export const Dashboard = () => {
    const { toggleTheme, theme } = useThemeStore();
    const logout = useAuthStore((state) => state.logout);
    const [isManageTagsOpen, setIsManageTagsOpen] = useState(false);

    const { data: books, isLoading } = useQuery<Book[]>({
        queryKey: ['books'],
        queryFn: async () => {
            const res = await api.get('/books');
            return res.data;
        },
    });

    if (isLoading) return <div className="flex min-h-screen items-center justify-center p-8 text-xl dark:text-white">Loading library...</div>;

    return (
        <div className="min-h-screen bg-gray-200 p-6 transition-colors duration-300 dark:bg-gray-900 md:p-8">
            <div className="mx-auto max-w-7xl">
                <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-4xl">My Library</h1>
                        <p className="mt-1 text-gray-600 dark:text-gray-400">Manage and read your collection</p>
                    </div>

                    <div className="flex items-center gap-3">
                        <Link
                            to="/admin"
                            className="inline-flex items-center rounded-lg bg-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-300 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                        >
                            Admin
                        </Link>
                        <button
                            onClick={() => setIsManageTagsOpen(true)}
                            className="inline-flex items-center rounded-lg bg-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-300 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                        >
                            Manage Tags
                        </button>
                        <button
                            onClick={toggleTheme}
                            className="inline-flex items-center rounded-lg bg-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-300 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                        >
                            {theme === 'light' ? '🌙 Dark' : '☀️ Light'}
                        </button>
                        <button
                            onClick={logout}
                            className="inline-flex items-center rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900"
                        >
                            Logout
                        </button>
                    </div>
                </header>

                <ManageTagsModal isOpen={isManageTagsOpen} onClose={() => setIsManageTagsOpen(false)} />

                {books && books.length > 0 ? (
                    <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7">
                        {books.map((book) => (
                            <BookCard key={book.id} book={book} />
                        ))}
                    </div>
                ) : (
                    <div className="mt-20 text-center">
                        <h3 className="text-lg font-medium text-gray-900 dark:text-white">No books found</h3>
                        <p className="mt-1 text-gray-500 dark:text-gray-400">Your library is empty. Go to Admin to add books.</p>
                    </div>
                )}
            </div>
        </div>
    );
};
