import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';
import { useAuthStore } from '../store/auth';

interface User {
    id: string;
    username: string;
    role: string;
}


export const Admin = () => {
    const [newUserAdmin, setNewUserAdmin] = useState(false);

    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');

    const queryClient = useQueryClient();
    const currentUser = useAuthStore((state) => state.user);

    const { data: users } = useQuery<User[]>({
        queryKey: ['users'],
        queryFn: async () => (await api.get('/users')).data,
    });



    const createUserMutation = useMutation({
        mutationFn: async () => api.post('/users', { username, password, role: newUserAdmin ? 'ADMIN' : 'USER' }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['users'] });
            setUsername('');
            setPassword('');
            setNewUserAdmin(false);
        },
    });

    const deleteUserMutation = useMutation({
        mutationFn: async (id: string) => api.delete(`/users/${id}`),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['users'] }),
    });

    const handleDeleteUser = (id: string, username: string) => {
        if (window.confirm(`Are you sure you want to delete user "${username}"?`)) {
            deleteUserMutation.mutate(id);
        }
    };



    if (currentUser?.role !== 'ADMIN') return <div className="p-8 text-center text-red-500 dark:bg-gray-900 dark:text-red-400">Access Denied</div>;

    return (
        <div className="min-h-screen bg-gray-50 p-8 dark:bg-gray-900">
            <h1 className="mb-8 text-3xl font-bold text-gray-800 dark:text-white">Admin Panel</h1>

            <div className="grid gap-8 md:grid-cols-2">
                <div className="rounded-lg bg-white p-6 shadow-md dark:bg-gray-800">
                    <h2 className="mb-4 text-xl font-bold dark:text-gray-200">Manage Users</h2>
                    <div className="mb-6 flex flex-col gap-3">
                        <div className="flex gap-2">
                            <input
                                className="flex-1 rounded border px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                                placeholder="Username"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                            />
                            <input
                                className="flex-1 rounded border px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                                placeholder="Password"
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                        </div>
                        <div className="flex items-center justify-between">
                            <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                                <input
                                    type="checkbox"
                                    checked={newUserAdmin}
                                    onChange={(e) => setNewUserAdmin(e.target.checked)}
                                    className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-700"
                                />
                                Is Admin?
                            </label>
                            <button
                                onClick={() => createUserMutation.mutate()}
                                className="rounded bg-blue-500 px-4 py-2 text-white hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-700"
                            >
                                Add User
                            </button>
                        </div>
                    </div>
                    <ul className="space-y-2">
                        {users?.map((user) => (
                            <li key={user.id} className="flex items-center justify-between rounded bg-gray-100 p-3 dark:bg-gray-700">
                                <span className="text-gray-800 dark:text-gray-200">
                                    <span className="font-semibold">{user.username}</span>
                                    <span className={`ml-2 text-xs px-2 py-0.5 rounded-full ${user.role === 'ADMIN' ? 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200' : 'bg-gray-200 text-gray-800 dark:bg-gray-600 dark:text-gray-300'}`}>
                                        {user.role}
                                    </span>
                                </span>
                                {user.role !== 'ADMIN' || user.username !== currentUser?.username ? (
                                    <button
                                        onClick={() => handleDeleteUser(user.id, user.username)}
                                        className="text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                                    >
                                        Delete
                                    </button>
                                ) : null}
                            </li>
                        ))}
                    </ul>
                </div>

            </div>
        </div>
    );
};
