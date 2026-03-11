import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';

const ProjectDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useContext(AuthContext);

    const [project, setProject] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');

    // Edit State
    const [isEditing, setIsEditing] = useState(false);
    const [editName, setEditName] = useState('');
    const [editDesc, setEditDesc] = useState('');
    const [editStatus, setEditStatus] = useState('');

    // Delete Context
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    // Authorization
    const userRole = user?.organizations?.[0]?.role;
    const canEdit = userRole === 'Admin' || userRole === 'Manager';

    useEffect(() => {
        fetchProject();
    }, [id]);

    const fetchProject = async () => {
        try {
            const res = await axios.get(`http://localhost:5000/api/projects/${id}`);
            setProject(res.data);
            setEditName(res.data.name);
            setEditDesc(res.data.description);
            setEditStatus(res.data.status || 'Active');
        } catch (err) {
            console.error(err);
            setError('Project not found or you do not have permission to view it.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleUpdate = async (e) => {
        e.preventDefault();
        try {
            const res = await axios.put(`http://localhost:5000/api/projects/${id}`, {
                name: editName,
                description: editDesc,
                status: editStatus
            });
            setProject(res.data);
            setIsEditing(false);
        } catch (err) {
            console.error('Failed to update project', err);
            alert('Error updating project');
        }
    };

    const handleDelete = async () => {
        try {
            await axios.delete(`http://localhost:5000/api/projects/${id}`);
            navigate('/dashboard');
        } catch (err) {
            console.error('Failed to delete project', err);
            alert('Error deleting project');
        }
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500"></div>
            </div>
        );
    }

    if (error || !project) {
        return (
            <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col items-center justify-center p-4">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Error</h2>
                <p className="text-gray-500 dark:text-gray-400 mb-6">{error}</p>
                <Link to="/dashboard" className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors">
                    Return to Dashboard
                </Link>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 font-sans transition-colors duration-300">
            {/* Navigation */}
            <nav className="border-b border-gray-200 dark:border-gray-800 bg-white/50 dark:bg-gray-950/50 backdrop-blur-xl sticky top-0 z-50">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex h-16 items-center">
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
                </div>
            </nav>

            {/* Main Content */}
            <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

                {isEditing ? (
                    <form onSubmit={handleUpdate} className="bg-white dark:bg-gray-800 rounded-2xl p-8 shadow-sm border border-gray-200 dark:border-gray-700 animate-[fadeIn_0.2s_ease-out]">
                        <h2 className="text-2xl font-bold mb-6">Edit Project</h2>
                        <div className="space-y-6">
                            <div>
                                <label className="block text-sm font-medium mb-1.5 text-gray-700 dark:text-gray-300">Project Name</label>
                                <input
                                    type="text" required value={editName} onChange={e => setEditName(e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-lg bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-700 focus:ring-2 focus:ring-indigo-500"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1.5 text-gray-700 dark:text-gray-300">Description</label>
                                <textarea
                                    value={editDesc} onChange={e => setEditDesc(e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-lg bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-700 focus:ring-2 focus:ring-indigo-500 h-32"
                                ></textarea>
                            </div>
                        </div>
                        <div className="mt-8 flex justify-end space-x-3">
                            <button type="button" onClick={() => setIsEditing(false)} className="px-5 py-2.5 rounded-lg font-medium text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700 transition-colors">
                                Cancel
                            </button>
                            <button type="submit" className="px-5 py-2.5 rounded-lg font-medium text-white bg-indigo-600 hover:bg-indigo-700 transition-colors">
                                Save Changes
                            </button>
                        </div>
                    </form>
                ) : (
                    <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 shadow-sm border border-gray-200 dark:border-gray-700 mb-8">
                        <div className="flex justify-between items-start mb-6">
                            <div>
                                <h1 className="text-4xl font-extrabold tracking-tight mb-2 text-gray-900 dark:text-white">{project.name}</h1>
                                <p className="text-lg text-gray-500 dark:text-gray-400 leading-relaxed max-w-3xl">{project.description}</p>
                            </div>

                            {canEdit && (
                                <div className="flex space-x-2">
                                    <button onClick={() => setIsEditing(true)} className="p-2.5 text-gray-500 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-750 transition-colors" title="Edit Project">
                                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                        </svg>
                                    </button>
                                    <button onClick={() => setShowDeleteConfirm(true)} className="p-2.5 text-red-500 border border-red-200 dark:border-red-900/30 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors" title="Delete Project">
                                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                        </svg>
                                    </button>
                                </div>
                            )}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-10 p-6 bg-gray-50 dark:bg-gray-900/50 rounded-xl border border-gray-100 dark:border-gray-800">
                            <div>
                                <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Created By</h4>
                                <div className="flex items-center text-sm font-medium text-gray-900 dark:text-gray-200">
                                    <div className="w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 flex items-center justify-center mr-2 text-xs">
                                        {project.createdBy?.name?.charAt(0)}
                                    </div>
                                    {project.createdBy?.name} ({project.createdBy?.email})
                                </div>
                            </div>
                            <div>
                                <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Creation Date</h4>
                                <div className="flex items-center text-sm font-medium text-gray-900 dark:text-gray-200">
                                    <svg className="w-4 h-4 mr-2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                    </svg>
                                    {new Date(project.createdAt).toLocaleDateString()} at {new Date(project.createdAt).toLocaleTimeString()}
                                </div>
                            </div>
                            {project.updatedAt !== project.createdAt && (
                                <div className="md:col-span-2 pt-4 border-t border-gray-200 dark:border-gray-700">
                                    <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Last Updated</h4>
                                    <div className="text-sm font-medium text-gray-900 dark:text-gray-200 cursor-help" title={new Date(project.updatedAt).toLocaleString()}>
                                        {new Date(project.updatedAt).toLocaleString()}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </main>

            {/* Delete Confirmation Modal */}
            {showDeleteConfirm && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowDeleteConfirm(false)}></div>
                    <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-md p-6 relative z-10 shadow-2xl border border-gray-200 dark:border-gray-800 animate-[fadeIn_0.15s_ease-out]">
                        <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mb-4">
                            <svg className="w-6 h-6 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Delete Project</h3>
                        <p className="text-gray-500 dark:text-gray-400 mb-6">
                            Are you sure you want to delete <span className="font-semibold">{project.name}</span>? This project will be moved to the trash but can be permanently deleted later.
                        </p>
                        <div className="flex pl-0 space-x-3 w-full">
                            <button onClick={() => setShowDeleteConfirm(false)} className="flex-1 px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 rounded-lg font-medium transition-colors">
                                Cancel
                            </button>
                            <button onClick={handleDelete} className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors">
                                Yes, Delete Project
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ProjectDetail;
