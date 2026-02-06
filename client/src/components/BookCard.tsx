
import { Link } from 'react-router-dom';

export interface Book {
    id: string;
    title: string;
    author: string;
    coverPath: string | null;
    format: string;
}

interface BookCardProps {
    book: Book;
}

export const BookCard = ({ book }: BookCardProps) => {
    // Construct cover URL with auth token
    const token = localStorage.getItem('token');
    const coverUrl = book.coverPath
        ? `http://localhost:3001/api/books/${book.id}/cover?token=${token}`
        : null;

    return (
        <Link
            to={`/read/${book.id}`}
            className="group relative flex flex-col overflow-hidden rounded-xl bg-white shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:bg-gray-800"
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
            </div>
        </Link>
    );
};
