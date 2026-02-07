import { Link } from 'react-router-dom';
import { useState } from 'react';
import { BookTagPopup } from './BookTagPopup';

export interface Book {
    id: string;
    title: string;
    author: string;
    coverPath: string | null;
    format: string;
    tags?: { id: string; name: string }[];
}

interface BookCardProps {
    book: Book;
}

export const BookCard = ({ book }: BookCardProps) => {
    const [isTagPopupOpen, setIsTagPopupOpen] = useState(false);

    // Construct cover URL with auth token
    const token = localStorage.getItem('token');
    const coverUrl = book.coverPath
        ? `http://localhost:3001/api/books/${book.id}/cover?token=${token}`
        : null;

    return (
        <div className="relative group">
            <Link
                to={`/read/${book.id}`}
                className="flex flex-col overflow-hidden rounded-xl bg-white shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:bg-gray-800"
            >
                {/* Aspect Ratio Container for Cover (2:3 aspect ratio common for books) */}
                <div className="relative aspect-[2/3] w-full overflow-hidden bg-gray-200 dark:bg-gray-700">
                    {coverUrl ? (
                        <img
                            src={coverUrl}
                            alt={book.title}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                            loading="lazy"
                        />
                    ) : (
                        // Fallback Placeholder
                        <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-blue-100 to-indigo-100 p-4 text-center dark:from-gray-700 dark:to-gray-600">
                            <span className="text-4xl text-gray-400 dark:text-gray-500">
                                📖
                            </span>
                            <span className="mt-2 line-clamp-3 text-sm font-medium text-gray-500 dark:text-gray-300">
                                {book.title}
                            </span>
                        </div>
                    )}

                    {/* Format Badge Overlay */}
                    <div className="absolute top-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-xs font-medium text-white backdrop-blur-sm">
                        {book.format}
                    </div>
                </div>

                {/* Content Details */}
                <div className="flex flex-1 flex-col p-4">
                    <h3
                        className="mb-1 line-clamp-2 text-lg font-bold leading-tight text-gray-900 dark:text-white"
                        title={book.title}
                    >
                        {book.title}
                    </h3>
                    <p className="line-clamp-1 text-sm text-gray-600 dark:text-gray-400">
                        {book.author || 'Unknown Author'}
                    </p>
                    {/* Display Tags */}
                    {book.tags && book.tags.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                            {book.tags.slice(0, 3).map(tag => (
                                <span key={tag.id} className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                                    {tag.name}
                                </span>
                            ))}
                            {book.tags.length > 3 && (
                                <span className="text-[10px] text-gray-500 dark:text-gray-400">+{book.tags.length - 3}</span>
                            )}
                        </div>
                    )}
                </div>
            </Link>

            {/* Tag Icon Button - Positioned absolutely overlapping the Link but handling its own click */}
            <button
                onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    console.log('Open Tag Popup');
                    setIsTagPopupOpen(!isTagPopupOpen);
                }}
                className={`absolute top-2 left-2 z-10 rounded-full bg-black/60 p-1.5 text-white backdrop-blur-sm transition-opacity hover:bg-black/80 ${isTagPopupOpen ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
                title="Manage Tags"
            >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l5 5a2 2 0 0 0 2.828 0l7.172-7.172a2 2 0 0 0 0-2.828l-5-5z"></path>
                    <line x1="7" y1="7" x2="7.01" y2="7"></line>
                </svg>
            </button>

            <BookTagPopup
                isOpen={isTagPopupOpen}
                onClose={() => setIsTagPopupOpen(false)}
                bookId={book.id}
                existingTags={book.tags || []}
            />
        </div>
    );
};
