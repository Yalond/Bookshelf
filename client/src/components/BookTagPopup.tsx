import { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';

interface Tag {
    id: string;
    name: string;
}

interface BookTagPopupProps {
    bookId: string;
    existingTags: Tag[];
    isOpen: boolean;
    onClose: () => void;
}

export const BookTagPopup = ({ bookId, existingTags, isOpen, onClose }: BookTagPopupProps) => {
    const [input, setInput] = useState('');
    const popupRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const queryClient = useQueryClient();

    const { data: allTags } = useQuery<Tag[]>({
        queryKey: ['tags'],
        queryFn: async () => (await api.get('/tags')).data,
        enabled: isOpen,
    });

    const addTagToBookMutation = useMutation({
        mutationFn: async (tagId: string) => api.post(`/tags/book/${bookId}`, { tagId }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['books'] }); // Refresh books to show new tags
            setInput('');
        },
    });

    const createAndAddTagMutation = useMutation({
        mutationFn: async (name: string) => {
            // First create the tag
            const { data: newTag } = await api.post('/tags', { name });
            // Then add it to the book
            await api.post(`/tags/book/${bookId}`, { tagId: newTag.id });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['tags'] });
            queryClient.invalidateQueries({ queryKey: ['books'] });
            setInput('');
        },
    });

    const removeTagFromBookMutation = useMutation({
        mutationFn: async (tagId: string) => api.delete(`/tags/book/${bookId}/${tagId}`),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['books'] }),
    });

    // Close on click outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (popupRef.current && !popupRef.current.contains(event.target as Node)) {
                onClose();
            }
        };
        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
            inputRef.current?.focus();
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const handleSubmit = () => {
        if (!input.trim()) return;

        const existingTag = allTags?.find(t => t.name.toLowerCase() === input.trim().toLowerCase());
        if (existingTag) {
            // Check if already on book
            if (!existingTags.some(t => t.id === existingTag.id)) {
                addTagToBookMutation.mutate(existingTag.id);
            }
        } else {
            createAndAddTagMutation.mutate(input.trim());
        }
    };

    const suggestions = allTags?.filter(t =>
        t.name.toLowerCase().includes(input.toLowerCase()) &&
        !existingTags.some(et => et.id === t.id)
    ).slice(0, 5);

    return (
        <div className="absolute top-2 right-2 z-20 w-64 rounded-lg bg-white p-4 shadow-xl ring-1 ring-black/5 dark:bg-gray-800 dark:ring-white/10" ref={popupRef}>
            <h4 className="mb-2 text-sm font-semibold text-gray-900 dark:text-white">Edit Tags</h4>

            <div className="mb-3 flex flex-wrap gap-1">
                {existingTags.map(tag => (
                    <span key={tag.id} className="flex items-center gap-1 rounded bg-blue-100 px-1.5 py-0.5 text-xs text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                        {tag.name}
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                removeTagFromBookMutation.mutate(tag.id);
                            }}
                            className="ml-0.5 hover:text-blue-600 dark:hover:text-blue-100"
                        >
                            ×
                        </button>
                    </span>
                ))}
                {existingTags.length === 0 && <span className="text-xs italic text-gray-400">No tags</span>}
            </div>

            <div className="flex gap-1.5">
                <div className="relative flex-1">
                    <input
                        ref={inputRef}
                        type="text"
                        className="w-full rounded border border-gray-300 px-2 py-1 text-xs dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                        placeholder="Add tag..."
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
                    />
                    {input && suggestions && suggestions.length > 0 && (
                        <div className="absolute left-0 top-full mt-1 w-full rounded-md bg-white py-1 shadow-lg ring-1 ring-black/5 dark:bg-gray-700">
                            {suggestions.map(tag => (
                                <button
                                    key={tag.id}
                                    className="block w-full px-2 py-1 text-left text-xs hover:bg-gray-100 dark:text-white dark:hover:bg-gray-600"
                                    onClick={() => {
                                        addTagToBookMutation.mutate(tag.id);
                                        setInput('');
                                    }}
                                >
                                    {tag.name}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
                <button
                    onClick={handleSubmit}
                    className="rounded bg-blue-500 px-2 py-1 text-xs font-medium text-white hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-700"
                >
                    Add
                </button>
            </div>
        </div>
    );
};
