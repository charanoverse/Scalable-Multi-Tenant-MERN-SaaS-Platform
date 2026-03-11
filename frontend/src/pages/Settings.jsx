import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';

const Settings = () => {
    const { user, logout } = useContext(AuthContext);
    const navigate = useNavigate();

    const [members, setMembers] = useState([]);
    const [invites, setInvites] = useState([]);

    const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
    const [inviteEmail, setInviteEmail] = useState('');
    const [inviteRole, setInviteRole] = useState('Member');
    const [inviteStatus, setInviteStatus] = useState({ type: '', message: '' });
    const [generatedLink, setGeneratedLink] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    // Authorization Check - Settings usually for Admins/Managers
    const userRole = user?.organizations?.[0]?.role;
    const isAuthorized = userRole === 'Admin' || userRole === 'Manager';

    useEffect(() => {
        if (isAuthorized) {
            fetchMembers();
        } else {
            setIsLoading(false);
        }
    }, [isAuthorized]);

    const [usageData, setUsageData] = useState(null);

    const fetchMembers = async () => {
        try {
            const [membersRes, usageRes, invitesRes] = await Promise.all([
                axios.get('http://localhost:5000/api/orgs/members'),
                axios.get('http://localhost:5000/api/orgs/usage'),
                axios.get('http://localhost:5000/api/orgs/invites')
            ]);
            setMembers(membersRes.data);
            setUsageData(usageRes.data);
            setInvites(invitesRes.data);
        } catch (err) {
            console.error('Failed to fetch settings data', err);
        } finally {
            setIsLoading(false);
        }
    };

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const handleInviteUser = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        setInviteStatus({ type: '', message: '' });
        setGeneratedLink('');
        try {
            const res = await axios.post('http://localhost:5000/api/orgs/invite', {
                email: inviteEmail,
                role: inviteRole
            });
            setInviteStatus({ type: 'success', message: res.data.message });
            setGeneratedLink(res.data.inviteLink); // Provide link for direct copy
            setInviteEmail('');
            setInviteRole('Member');
            fetchMembers(); // refresh list
        } catch (err) {
            console.error('Failed to invite user', err);
            setInviteStatus({
                type: 'error',
                message: err.response?.data?.message || 'Failed to invite user'
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleRemoveMember = async (id) => {
        if (window.confirm('Are you certain you want to remove this user from the organization?')) {
            try {
                await axios.delete(`http://localhost:5000/api/orgs/members/${id}`);
                fetchMembers();
            } catch (err) {
                alert(err.response?.data?.message || 'Failed to remove user');
            }
        }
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
                    You must be an Administrator or Manager to view organization settings and member lists.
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
                            {userRole !== 'Member' && (
                                <button
                                    onClick={() => navigate('/activity')}
                                    className="ml-4 p-2 text-gray-500 hover:bg-gray-100 rounded-lg dark:text-gray-400 dark:hover:bg-gray-800 transition-colors"
                                    title="Activity Log"
                                >
                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                    </svg>
                                </button>
                            )}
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
                        <h1 className="text-3xl font-bold tracking-tight">Organization Settings</h1>
                        <p className="mt-2 text-gray-600 dark:text-gray-400">
                            Manage members and preferences for <span className="font-semibold">{user?.organizations?.[0]?.orgId?.name}</span>.
                        </p>
                        {usageData && (
                            <div className="mt-4 flex items-center space-x-2 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 px-3 py-1.5 rounded-lg w-max">
                                <span className="text-gray-500">Seats Used:</span>
                                <span className={`font-semibold ${usageData.usage.members >= usageData.limits.maxMembers ? 'text-red-500' : 'text-indigo-600 dark:text-indigo-400'}`}>
                                    {usageData.usage.members} / {usageData.limits.maxMembers}
                                </span>
                            </div>
                        )}
                    </div>
                    {userRole === 'Admin' && (
                        <button
                            onClick={() => {
                                setInviteStatus({ type: '', message: '' });
                                setIsInviteModalOpen(true);
                            }}
                            className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-lg text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 dark:focus:ring-offset-gray-900 transition-all transform active:scale-95"
                        >
                            <svg className="-ml-1 mr-2 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                            </svg>
                            Invite Member
                        </button>
                    )}
                </div>

                {/* Member List */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                    <div className="px-6 py-5 border-b border-gray-200 dark:border-gray-700">
                        <h3 className="text-lg font-semibold">Active Members ({members.length})</h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                            <thead className="bg-gray-50 dark:bg-gray-900/50">
                                <tr>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Joined</th>
                                    <th scope="col" className="relative px-6 py-3"><span className="sr-only">Actions</span></th>
                                </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                {members.map((member) => (
                                    <tr key={member._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center">
                                                <div className="flex-shrink-0 h-10 w-10 rounded-full bg-gradient-to-r from-cyan-500 to-blue-500 flex items-center justify-center text-white font-bold">
                                                    {member.name.charAt(0).toUpperCase()}
                                                </div>
                                                <div className="ml-4">
                                                    <div className="text-sm font-medium text-gray-900 dark:text-white">{member.name}</div>
                                                    <div className="text-sm text-gray-500">{member.email}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`px-2.5 py-1 inline-flex text-xs leading-5 font-semibold rounded-full 
                                        ${member.role === 'Admin' ? 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300' :
                                                    member.role === 'Manager' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300' :
                                                        'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'}`}>
                                                {member.role}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                                            {new Date(member.joinedAt).toLocaleDateString()}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                            {userRole === 'Admin' && member._id !== user.id && (
                                                <button onClick={() => handleRemoveMember(member._id)} className="text-red-500 hover:text-red-700 transition-colors">Remove</button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Pending Invites */}
                {invites.length > 0 && (
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden mt-8 opacity-75">
                        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center bg-gray-50/50 dark:bg-gray-900/50">
                            <h3 className="text-md font-semibold text-gray-700 dark:text-gray-300">Pending Invitations ({invites.length})</h3>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-100 dark:divide-gray-800">
                                    {invites.map((invite) => (
                                        <tr key={invite._id}>
                                            <td className="px-6 py-3 whitespace-nowrap text-sm text-gray-500 line-through">
                                                {invite.email}
                                            </td>
                                            <td className="px-6 py-3 whitespace-nowrap text-sm text-gray-400">
                                                Pending ({invite.role})
                                            </td>
                                            <td className="px-6 py-3 whitespace-nowrap text-right text-xs text-gray-400">
                                                Expires in {Math.ceil((new Date(invite.expiresAt) - new Date()) / (1000 * 60 * 60 * 24))} days
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </main>

            {/* Invite Modal */}
            {isInviteModalOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => !isSubmitting && setIsInviteModalOpen(false)}></div>
                    <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-md p-6 relative z-10 shadow-2xl border border-gray-200 dark:border-gray-800 animate-[fadeIn_0.2s_ease-out]">
                        <h2 className="text-2xl font-bold mb-2">Invite User</h2>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Enter an existing user's email to add them to your workspace.</p>

                        {inviteStatus.message && (
                            <div className={`px-4 py-3 rounded-xl mb-4 text-sm flex flex-col ${inviteStatus.type === 'error'
                                ? 'bg-red-500/10 border border-red-500/20 text-red-500'
                                : 'bg-green-500/10 border border-green-500/20 text-green-700 dark:text-green-400'
                                }`}>
                                <span>{inviteStatus.message}</span>
                                {generatedLink && (
                                    <div className="mt-2 bg-white/50 dark:bg-black/20 p-2 rounded border border-green-500/20 break-all select-all font-mono text-xs">
                                        {generatedLink}
                                    </div>
                                )}
                            </div>
                        )}

                        <form onSubmit={handleInviteUser}>
                            <div className="mb-4">
                                <label className="block text-sm font-medium mb-1.5 text-gray-700 dark:text-gray-300">Email Address</label>
                                <input
                                    type="email"
                                    required
                                    value={inviteEmail}
                                    onChange={e => setInviteEmail(e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-lg bg-gray-50 dark:bg-gray-800/50 border border-gray-300 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    placeholder="colleague@domain.com"
                                />
                            </div>
                            <div className="mb-6">
                                <label className="block text-sm font-medium mb-1.5 text-gray-700 dark:text-gray-300">Assign Role</label>
                                <select
                                    value={inviteRole}
                                    onChange={e => setInviteRole(e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-lg bg-gray-50 dark:bg-gray-800/50 border border-gray-300 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                >
                                    <option value="Member">Member (View Only)</option>
                                    <option value="Manager">Manager (Can Create/Delete)</option>
                                    <option value="Admin">Admin (Full Access)</option>
                                </select>
                            </div>
                            <div className="flex justify-end space-x-3">
                                <button
                                    type="button"
                                    onClick={() => setIsInviteModalOpen(false)}
                                    disabled={isSubmitting}
                                    className="px-4 py-2 rounded-lg font-medium text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800 transition-colors disabled:opacity-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="px-6 py-2 rounded-lg font-medium text-white bg-indigo-600 hover:bg-indigo-700 transition-colors disabled:opacity-50"
                                >
                                    {isSubmitting ? 'Inviting...' : 'Send Invite'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Settings;
