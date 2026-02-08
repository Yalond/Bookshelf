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
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [newPassword, setNewPassword] = useState('');
    const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);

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

    const updateUserMutation = useMutation({
        mutationFn: async ({ id, ...data }: { id: string; role?: string; password?: string }) =>
            api.patch(`/users/${id}`, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['users'] });
            setIsPasswordModalOpen(false);
            setNewPassword('');
            setSelectedUser(null);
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
                    <ul className="space-y-4">
                        {users?.map((user) => (
                            <li key={user.id} className="flex flex-col gap-3 rounded bg-gray-100 p-4 dark:bg-gray-700">
                                <div className="flex items-center justify-between">
                                    <span className="text-gray-800 dark:text-gray-200">
                                        <span className="font-semibold">{user.username}</span>
                                        <span className={`ml-2 text-xs px-2 py-0.5 rounded-full ${user.role === 'ADMIN' ? 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200' : 'bg-gray-200 text-gray-800 dark:bg-gray-600 dark:text-gray-300'}`}>
                                            {user.role}
                                        </span>
                                    </span>
                                    <div className="flex items-center gap-3">
                                        <button
                                            onClick={() => { setSelectedUser(user); setIsPasswordModalOpen(true); }}
                                            className="text-sm font-medium text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                                        >
                                            Change Password
                                        </button>
                                        {(user.role !== 'ADMIN' || user.username !== currentUser?.username) && (
                                            <button
                                                onClick={() => handleDeleteUser(user.id, user.username)}
                                                className="text-sm font-medium text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                                            >
                                                Delete
                                            </button>
                                        )}
                                    </div>
                                </div>
                                <div className="flex items-center">
                                    <label className="flex items-center gap-2 text-xs text-gray-700 dark:text-gray-300 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={user.role === 'ADMIN'}
                                            disabled={user.username === currentUser?.username}
                                            onChange={(e) => updateUserMutation.mutate({ id: user.id, role: e.target.checked ? 'ADMIN' : 'USER' })}
                                            className="h-4 w-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500 dark:border-gray-600 dark:bg-gray-600"
                                        />
                                        Manage Admin Access
                                    </label>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>

            {/* Change Password Modal */}
            {isPasswordModalOpen && selectedUser && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-2xl dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                        <h3 className="mb-2 text-xl font-bold text-gray-900 dark:text-white">Change Password</h3>
                        <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">Set a new password for <span className="font-semibold text-gray-700 dark:text-gray-300">{selectedUser.username}</span></p>

                        <input
                            type="password"
                            className="mb-6 w-full rounded-lg border border-gray-300 bg-gray-50 px-4 py-2 text-gray-900 transition-focus focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:focus:border-blue-500"
                            placeholder="Enter new password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            autoFocus
                        />

                        <div className="flex justify-end gap-3">
                            <button
                                onClick={() => { setIsPasswordModalOpen(false); setNewPassword(''); setSelectedUser(null); }}
                                className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => updateUserMutation.mutate({ id: selectedUser.id, password: newPassword })}
                                disabled={updateUserMutation.isPending || !newPassword}
                                className="rounded-lg bg-blue-600 px-6 py-2 text-sm font-medium text-white shadow-lg transition-all hover:bg-blue-700 active:transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {updateUserMutation.isPending ? 'Updating...' : 'Update Password'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>

    );
};
