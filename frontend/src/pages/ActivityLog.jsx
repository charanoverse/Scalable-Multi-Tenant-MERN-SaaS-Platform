import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';

const ActivityLog = () => {
    const { user, logout } = useContext(AuthContext);
    const navigate = useNavigate();

    const [logs, setLogs] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    const userRole = user?.organizations?.[0]?.role;
    const isAuthorized = userRole === 'Admin' || userRole === 'Manager';

    useEffect(() => {
        if (isAuthorized) {
            fetchLogs(page);
        } else {
            setIsLoading(false);
        }
    }, [isAuthorized, page]);

    const fetchLogs = async (currentPage) => {
        setIsLoading(true);
        try {
            const res = await axios.get(`http://localhost:5000/api/orgs/activity?page=${currentPage}&limit=10`);
            setLogs(res.data.data || []);
            setTotalPages(res.data.pagination?.pages || 1);
        } catch (err) {
            console.error('Failed to fetch activity logs', err);
        } finally {
            setIsLoading(false);
        }
    };

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const formatAction = (action) => {
        const actionMap = {
            'PROJECT_CREATED': 'created a new project',
            'PROJECT_UPDATED': 'updated the project',
            'PROJECT_DELETED': 'deleted the project',
            'USER_INVITED': 'invited a new user',
            'USER_REMOVED': 'removed a team member',
            'USER_JOINED': 'joined the organization'
        };
        return actionMap[action] || action;
    };

    const formatEntityDetails = (log) => {
        if (!log.details) return '';
        if (log.action === 'USER_INVITED' || log.action === 'USER_JOINED') {
            return log.details.email;
        }
        if (log.action === 'USER_REMOVED' || log.action === 'PROJECT_CREATED' || log.action === 'PROJECT_DELETED') {
            return log.details.name;
        }
        return log.entityId;
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500"></div>
            </div>
        );
    }

    if (!isAuthorized) {
        return (
            <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col items-center justify-center p-4">
                <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-full flex items-center justify-center mb-4">
                    <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                </div>
                <h2 className="text-2xl font-bold dark:text-white mb-2">Access Denied</h2>
                <p className="text-gray-500 text-center max-w-md mb-6">
                    You must be an Administrator or Manager to view organization activity logs.
                </p>
                <Link to="/dashboard" className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors">
                    Return to Dashboard
                </Link>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 font-sans transition-colors duration-300">
            {/* Navigation Bar */}
            <nav className="border-b border-gray-200 dark:border-gray-800 bg-white/50 dark:bg-gray-950/50 backdrop-blur-xl sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between h-16 items-center">
                        <div className="flex-shrink-0 flex items-center">
                            <Link to="/dashboard" className="flex items-center group">
                                <div className="w-8 h-8 rounded-lg bg-gray-200 dark:bg-gray-800 flex items-center justify-center mr-3 group-hover:bg-gray-300 dark:group-hover:bg-gray-700 transition-colors">
                                    <svg className="w-4 h-4 text-gray-600 dark:text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                                    </svg>
                                </div>
                                <span className="font-medium text-gray-600 dark:text-gray-300 group-hover:text-gray-900 dark:group-hover:text-white transition-colors">
                                    Back to Dashboard
                                </span>
                            </Link>
                        </div>

                        <div className="flex items-center space-x-4">
                            <div className="hidden sm:flex items-center space-x-3 text-sm">
                                <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900/30 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center">
                                    <span className="font-medium text-indigo-700 dark:text-indigo-400">
                                        {user?.name?.charAt(0).toUpperCase()}
                                    </span>
                                </div>
                            </div>
                            <button
                                onClick={handleLogout}
                                className="ml-4 px-4 py-2 text-sm font-medium rounded-lg text-gray-700 bg-gray-100 hover:bg-gray-200 dark:text-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 transition-colors"
                            >
                                Sign out
                            </button>
                        </div>
                    </div>
                </div>
            </nav>

            {/* Main Content */}
            <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                <div className="flex justify-between items-end mb-8 border-b border-gray-200 dark:border-gray-800 pb-6">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">Activity Log</h1>
                        <p className="mt-2 text-gray-600 dark:text-gray-400">
                            Track and audit workspace mutations for <span className="font-semibold">{user?.organizations?.[0]?.orgId?.name}</span>.
                        </p>
                    </div>
                </div>

                {logs.length === 0 ? (
                    <div className="bg-white dark:bg-gray-800 border border-dashed border-gray-300 dark:border-gray-700 rounded-2xl p-12 text-center">
                        <div className="mx-auto w-16 h-16 bg-gray-100 dark:bg-gray-900 rounded-full flex items-center justify-center mb-4">
                            <svg className="w-8 h-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                        </div>
                        <h3 className="text-lg font-medium">No activity recorded</h3>
                        <p className="mt-2 text-gray-500 dark:text-gray-400 max-w-sm mx-auto">
                            When users create projects or invite team members, those events will automatically appear here.
                        </p>
                    </div>
                ) : (
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                        <ul className="divide-y divide-gray-200 dark:divide-gray-700">
                            {logs.map((log) => (
                                <li key={log._id} className="p-6 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                                    <div className="flex space-x-4">
                                        <div className="flex-shrink-0 mt-1">
                                            <div className="w-10 h-10 rounded-full bg-indigo-50 dark:bg-indigo-900/40 flex items-center justify-center border border-indigo-100 dark:border-indigo-800">
                                                <span className="font-bold text-indigo-600 dark:text-indigo-400 text-sm">
                                                    {log.performedBy?.name?.charAt(0).toUpperCase()}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-md text-gray-800 dark:text-gray-200">
                                                <span className="font-semibold">{log.performedBy?.name || 'Unknown User'}</span>{' '}
                                                <span className="text-gray-600 dark:text-gray-400">{formatAction(log.action)}</span>
                                            </p>
                                            <div className="mt-1 flex flex-col sm:flex-row sm:items-center text-sm text-gray-500 dark:text-gray-400">
                                                <span className="font-medium mr-2 max-w-lg truncate py-1 text-gray-700 dark:text-gray-300">
                                                    {formatEntityDetails(log)}
                                                </span>
                                                <span className="hidden sm:inline mx-2">&bull;</span>
                                                <time className="whitespace-nowrap mt-1 sm:mt-0 font-mono text-xs text-gray-400">
                                                    {new Date(log.createdAt).toLocaleString()}
                                                </time>
                                            </div>
                                        </div>
                                    </div>
                                </li>
                            ))}
                        </ul>

                        {/* Pagination Controls */}
                        {totalPages > 1 && (
                            <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800 flex items-center justify-between">
                                <span className="text-sm text-gray-500 dark:text-gray-400">
                                    Page <span className="font-semibold text-gray-700 dark:text-gray-300">{page}</span> of <span className="font-semibold text-gray-700 dark:text-gray-300">{totalPages}</span>
                                </span>
                                <div className="flex space-x-2">
                                    <button
                                        onClick={() => setPage(p => Math.max(1, p - 1))}
                                        disabled={page === 1 || isLoading}
                                        className="px-4 py-2 text-sm font-medium rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 transition-colors"
                                    >
                                        Previous
                                    </button>
                                    <button
                                        onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                        disabled={page === totalPages || isLoading}
                                        className="px-4 py-2 text-sm font-medium rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 transition-colors"
                                    >
                                        Next
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </main>
        </div>
    );
};

export default ActivityLog;
