import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';

interface Tag {
    id: string;
    name: string;
}

interface ManageTagsModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export const ManageTagsModal = ({ isOpen, onClose }: ManageTagsModalProps) => {
    const [tagName, setTagName] = useState('');
    const queryClient = useQueryClient();

    const { data: tags } = useQuery<Tag[]>({
        queryKey: ['tags'],
        queryFn: async () => (await api.get('/tags')).data,
        enabled: isOpen,
    });

    const createTagMutation = useMutation({
        mutationFn: async () => api.post('/tags', { name: tagName }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['tags'] });
            setTagName('');
        },
    });

    const deleteTagMutation = useMutation({
        mutationFn: async (id: string) => api.delete(`/tags/${id}`),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tags'] }),
    });

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl dark:bg-gray-800">
                <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-xl font-bold dark:text-white">Manage Tags</h2>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
                        ✕
                    </button>
                </div>

                <div className="mb-6 flex gap-2">
                    <input
                        className="flex-1 rounded border px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                        placeholder="New tag name..."
                        value={tagName}
                        onChange={(e) => setTagName(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && createTagMutation.mutate()}
                    />
                    <button
                        onClick={() => createTagMutation.mutate()}
                        className="rounded bg-blue-500 px-4 py-2 text-white hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-700"
                    >
                        Add
                    </button>
                </div>

                <div className="max-h-60 overflow-y-auto">
                    {tags?.length === 0 && <p className="text-center text-gray-500 dark:text-gray-400">No tags found.</p>}
                    <div className="flex flex-wrap gap-2">
                        {tags?.map((tag) => (
                            <div key={tag.id} className="flex items-center gap-2 rounded-full bg-gray-100 px-3 py-1 dark:bg-gray-700">
                                <span className="text-gray-800 dark:text-gray-200">{tag.name}</span>
                                <button
                                    onClick={() => deleteTagMutation.mutate(tag.id)}
                                    className="ml-1 text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                                    title="Delete Tag"
                                >
                                    ×
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};
