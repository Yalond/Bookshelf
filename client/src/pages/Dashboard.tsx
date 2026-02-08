import { useState, useMemo, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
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
    const [searchQuery, setSearchQuery] = useState('');
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState('');
    const fileInputRef = useRef<HTMLInputElement>(null);
    const queryClient = useQueryClient();

    const { data: books, isLoading } = useQuery<Book[]>({
        queryKey: ['books'],
        queryFn: async () => {
            const res = await api.get('/books');
            return res.data;
        },
    });

    const filteredBooks = useMemo(() => {
        if (!books) return [];
        if (!searchQuery.trim()) return books;

        const terms = searchQuery.trim().split(/\s+/);
        const tagTerms = terms.filter(t => t.startsWith('@')).map(t => t.slice(1).toLowerCase());
        const textTerms = terms.filter(t => !t.startsWith('@')).map(t => t.toLowerCase());

        return books.filter(book => {
            // Check Tags
            const bookTags = book.tags?.map(t => t.name.toLowerCase()) || [];
            const hasAllTags = tagTerms.every(term => bookTags.includes(term));
            if (!hasAllTags) return false;

            // Check Text
            const searchString = `${book.title} ${book.author}`.toLowerCase();
            const hasAllText = textTerms.every(term => searchString.includes(term));
            return hasAllText;
        });
    }, [books, searchQuery]);

    const handleUploadClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;

        setIsUploading(true);
        const totalFiles = files.length;
        let successCount = 0;
        let errorCount = 0;

        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            setUploadProgress(`Uploading ${i + 1}/${totalFiles}: ${file.name}`);

            try {
                const formData = new FormData();
                formData.append('file', file);

                await api.post('/agent/books', formData, {
                    headers: {
                        'Content-Type': 'multipart/form-data',
                    },
                });
                successCount++;
            } catch (error: any) {
                console.error(`Failed to upload ${file.name}:`, error);
                errorCount++;
            }
        }

        // Clear file input
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }

        setIsUploading(false);
        setUploadProgress('');

        // Refresh book list
        queryClient.invalidateQueries({ queryKey: ['books'] });

        // Show summary
        if (errorCount === 0) {
            alert(`Successfully uploaded ${successCount} book(s)!`);
        } else {
            alert(`Uploaded ${successCount} book(s), ${errorCount} failed.`);
        }
    };

    if (isLoading) return <div className="flex min-h-screen items-center justify-center p-8 text-xl dark:text-white">Loading library...</div>;

    return (
        <div className="min-h-screen bg-gray-200 p-6 transition-colors duration-300 dark:bg-gray-900 md:p-8">
            <div className="mx-auto max-w-7xl">
                <header className="sticky top-0 z-50 mb-8 flex flex-col gap-4 bg-gray-200 py-4 transition-colors duration-300 dark:bg-gray-900 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex-shrink-0">
                        <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-4xl">My Library</h1>
                        <p className="mt-1 text-gray-600 dark:text-gray-400">Manage and read your collection</p>
                    </div>

                    {/* Search Bar - Centered */}
                    <div className="relative mt-4 w-full flex-1 sm:mt-0 sm:mx-8">
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                            <svg className="h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                                <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
                            </svg>
                        </div>
                        <input
                            type="text"
                            name="search"
                            className="block w-full rounded-md border border-gray-300 bg-white py-2 pl-10 pr-3 leading-5 placeholder-gray-500 focus:border-blue-500 focus:placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:focus:border-blue-500 sm:text-sm"
                            placeholder="Search books... (@tag)"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>

                    <div className="flex flex-shrink-0 items-center gap-3">
                        {/* Hidden file input */}
                        <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleFileChange}
                            accept=".epub,.pdf"
                            multiple
                            className="hidden"
                        />
                        <button
                            onClick={handleUploadClick}
                            disabled={isUploading}
                            className="inline-flex items-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isUploading ? '📤 Uploading...' : '📤 Upload'}
                        </button>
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
                            Tags
                        </button>
                        <button
                            onClick={toggleTheme}
                            className="inline-flex items-center rounded-lg bg-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-300 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                        >
                            {theme === 'light' ? '🌙' : '☀️'}
                        </button>
                        <button
                            onClick={logout}
                            className="inline-flex items-center rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900"
                        >
                            Logout
                        </button>
                    </div>
                </header>

                {/* Upload Progress Bar */}
                {isUploading && (
                    <div className="mb-4 p-4 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800">
                        <p className="text-sm text-blue-700 dark:text-blue-300">{uploadProgress}</p>
                    </div>
                )}

                <ManageTagsModal isOpen={isManageTagsOpen} onClose={() => setIsManageTagsOpen(false)} />

                {filteredBooks.length > 0 ? (
                    <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7">
                        {filteredBooks.map((book) => (
                            <BookCard key={book.id} book={book} />
                        ))}
                    </div>
                ) : (
                    <div className="mt-20 text-center">
                        <h3 className="text-lg font-medium text-gray-900 dark:text-white">No books found</h3>
                        <p className="mt-1 text-gray-500 dark:text-gray-400">Your library is empty. Click Upload to add books.</p>
                    </div>
                )}
            </div>
        </div>
    );
};
