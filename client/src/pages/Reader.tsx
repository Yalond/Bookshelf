import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import ePub from 'epubjs';
import { Document, Page, pdfjs } from 'react-pdf';
import api from '../lib/api';
import { useQuery } from '@tanstack/react-query';
import { useThemeStore } from '../store/theme';

// Configure PDF worker
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url,
).toString();

interface Book {
    id: string;
    title: string;
    format: string;
}

export const Reader = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { theme, toggleTheme } = useThemeStore();
    const [numPages, setNumPages] = useState<number>(0);
    const [pageNumber, setPageNumber] = useState(1);
    const [epubData, setEpubData] = useState<ArrayBuffer | null>(null);
    const viewerRef = useRef<HTMLDivElement>(null);
    const renditionRef = useRef<any>(null);
    const bookRef = useRef<any>(null);

    const { data: book } = useQuery<Book>({
        queryKey: ['book', id],
        queryFn: async () => {
            const res = await api.get(`/books/${id}`);
            return res.data;
        },
    });

    // Fetch EPUB content manually
    useEffect(() => {
        if (book?.format === 'EPUB' && id) {
            api.get(`/books/${id}/content`, { responseType: 'arraybuffer' })
                .then((res) => setEpubData(res.data))
                .catch((err) => console.error('Failed to load EPUB:', err));
        }
    }, [book, id]);

    // Apply theme to EPUB rendition
    const applyTheme = (rendition: any, isDark: boolean) => {
        if (!rendition) return;

        const textColor = isDark ? '#e5e7eb' : '#1f2937';
        const bgColor = isDark ? '#1f2937' : '#ffffff';

        rendition.themes.override('color', textColor);
        rendition.themes.override('background', bgColor);

        // Register a theme with explicit hover rules to prevent color changes
        rendition.themes.register('custom', {
            'body': {
                'color': `${textColor} !important`,
                'background': `${bgColor} !important`
            },
            '*': {
                'color': `${textColor} !important`
            },
            '*:hover': {
                'background-color': `${bgColor} !important`,
                'color': `${textColor} !important`
            },
            'p, span, div, a, h1, h2, h3, h4, h5, h6, li, td, th': {
                'color': `${textColor} !important`
            },
            'p:hover, span:hover, div:hover, a:hover': {
                'background-color': 'transparent !important',
                'color': `${textColor} !important`
            }
        });
        rendition.themes.select('custom');
    };

    // Initialize EPUB reader
    useEffect(() => {
        if (!epubData || !viewerRef.current || book?.format !== 'EPUB') return;

        console.log('Initializing EPUB reader with data size:', epubData.byteLength);

        const bookInstance = ePub(epubData);
        bookRef.current = bookInstance;

        bookInstance.ready.then(() => {
            console.log('Book ready');
            if (!viewerRef.current) return;

            const rendition = bookInstance.renderTo(viewerRef.current, {
                width: '100%',
                height: 'calc(100vh - 100px)',
                allowScriptedContent: true,
            });
            renditionRef.current = rendition;

            // Apply initial theme
            applyTheme(rendition, theme === 'dark');

            // Load initial location
            api.get(`/books/${id}/progress`).then((res) => {
                const savedProgress = res.data?.progress ? JSON.parse(res.data.progress) : undefined;
                console.log('Displaying at:', savedProgress);
                rendition.display(savedProgress).then(() => {
                    console.log('Displayed');
                }).catch(err => console.error('Display error:', err));
            });

            rendition.on('relocated', (location: any) => {
                console.log('Relocated:', location.start.cfi);
                api.post(`/books/${id}/progress`, { progress: location.start.cfi });
            });
        }).catch(err => console.error('Book initialization error:', err));

        return () => {
            if (bookInstance) {
                bookInstance.destroy();
            }
        };
    }, [epubData, book?.format, id]);

    // Update theme when it changes
    useEffect(() => {
        if (renditionRef.current) {
            applyTheme(renditionRef.current, theme === 'dark');
        }
    }, [theme]);

    // Fetch PDF progress
    useEffect(() => {
        if (id && book?.format === 'PDF') {
            api.get(`/books/${id}/progress`).then((res) => {
                if (res.data?.progress) {
                    setPageNumber(JSON.parse(res.data.progress));
                }
            });
        }
    }, [id, book?.format]);

    const onDocumentLoadSuccess = ({ numPages }: { numPages: number }) => {
        setNumPages(numPages);
    };

    const changePage = (offset: number) => {
        setPageNumber((prevPageNumber) => {
            const newPage = prevPageNumber + offset;
            api.post(`/books/${id}/progress`, { progress: newPage });
            return newPage;
        });
    };

    const prevPage = () => {
        if (renditionRef.current) {
            renditionRef.current.prev();
        }
    };

    const nextPage = () => {
        if (renditionRef.current) {
            renditionRef.current.next();
        }
    };

    if (!book) return <div>Loading...</div>;

    const url = `/api/books/${id}/content?token=${localStorage.getItem('token')}`;

    return (
        <div className="h-screen w-screen flex flex-col">
            <div className="bg-gray-800 text-white p-2 flex justify-between items-center z-10">
                <button onClick={() => navigate('/')} className="px-4 py-2 bg-gray-700 rounded hover:bg-gray-600">
                    Back
                </button>
                <span className="font-bold">{book.title}</span>
                <button
                    onClick={toggleTheme}
                    className="px-4 py-2 bg-gray-700 rounded hover:bg-gray-600"
                    title="Toggle theme"
                >
                    {theme === 'light' ? '🌙' : '☀️'}
                </button>
            </div>

            <div className={`flex-1 relative overflow-hidden ${theme === 'dark' ? 'bg-gray-800' : 'bg-gray-100'}`}>
                {book.format === 'EPUB' ? (
                    <div className="h-full relative">
                        <div ref={viewerRef} className="h-full w-full" />
                        {epubData && (
                            <div className="fixed bottom-4 left-1/2 transform -translate-x-1/2 bg-gray-800 text-white px-4 py-2 rounded-full shadow-lg flex gap-4 items-center z-20">
                                <button onClick={prevPage}>Prev</button>
                                <button onClick={nextPage}>Next</button>
                            </div>
                        )}
                        {!epubData && <div className="flex items-center justify-center h-full">Loading EPUB...</div>}
                    </div>
                ) : (
                    <div className="h-full overflow-auto flex justify-center p-4">
                        <Document file={url} onLoadSuccess={onDocumentLoadSuccess} className="shadow-lg">
                            <Page pageNumber={pageNumber} renderTextLayer={false} renderAnnotationLayer={false} />
                        </Document>

                        <div className="fixed bottom-4 left-1/2 transform -translate-x-1/2 bg-gray-800 text-white px-4 py-2 rounded-full shadow-lg flex gap-4 items-center">
                            <button
                                disabled={pageNumber <= 1}
                                onClick={() => changePage(-1)}
                                className="disabled:opacity-50"
                            >
                                Prev
                            </button>
                            <span>
                                {pageNumber} of {numPages}
                            </span>
                            <button
                                disabled={pageNumber >= numPages}
                                onClick={() => changePage(1)}
                                className="disabled:opacity-50"
                            >
                                Next
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

