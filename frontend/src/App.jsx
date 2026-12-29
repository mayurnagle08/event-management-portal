
import React, { useEffect, useState } from 'react';
import { io } from 'socket.io-client';

import {
    CalendarDays,
    Tags,
    LogOut,
    Plus,
    Search,
    Trash2,
    Image,
    Clock,
} from 'lucide-react';

import { api, BASE, getToken } from './services/api.js';

// Format date according to browser's local timezone
const localDate = (value) => new Date(value).toLocaleString();

export default function App() {
    // Authentication
    const [token, setToken] = useState(getToken());
    const [user, setUser] = useState(null);
    const [username, setUsername] = useState('admin');
    const [password, setPassword] = useState('');

    // Navigation and data
    const [page, setPage] = useState('events');
    const [events, setEvents] = useState([]);
    const [categories, setCategories] = useState([]);
    const [filter, setFilter] = useState('all');
    const [search, setSearch] = useState('');

    // Notifications
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    // Event form
    const [form, setForm] = useState(false);
    const [editing, setEditing] = useState(null);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [categoryId, setCategoryId] = useState('');
    const [publishAt, setPublishAt] = useState('');
    const [photos, setPhotos] = useState([]);

    // Show notification
    const flash = (message) => {
        setNotice(message);
        setTimeout(() => setNotice(''), 2800);
    };

    // Load events and categories
    async function load() {
        try {
            const [eventData, categoryData] = await Promise.all([
                api(`/admin/events?status=${filter === 'all' ? 'all' : filter}`),
                api('/categories'),
            ]);

            setEvents(eventData);
            setCategories(categoryData);
        } catch (e) {
            setError(e.message);
        }
    }

    // Verify logged-in user
    useEffect(() => {
        if (!token) return;

        api('/auth/me')
            .then((response) => setUser(response.user))
            .catch(() => {
                localStorage.removeItem('token');
                setToken('');
            });
    }, [token]);

    // Load dashboard data
    useEffect(() => {
        if (token) load();
    }, [token, filter]);

    // Real-time single-session logout
    useEffect(() => {
        if (!token) return;

        const socket = io(BASE.replace('/api', ''), {
            auth: { token },
        });

        socket.on('session:replaced', () => {
            localStorage.removeItem('token');
            setToken('');
            setUser(null);

            setError(
                'You logged in from another browser. This session has been logged out.'
            );
        });

        return () => socket.disconnect();
    }, [token]);

    // Login
    async function signIn(e) {
        e.preventDefault();
        setError('');

        try {
            const response = await api('/auth/login', {
                method: 'POST',
                body: JSON.stringify({ username, password }),
            });

            localStorage.setItem('token', response.token);
            setToken(response.token);
            setUser(response.user);
        } catch (e) {
            setError(e.message);
        }
    }

    // Logout
    async function signOut() {
        try {
            await api('/auth/logout', { method: 'POST' });
        } catch {
            // Continue local logout even if API request fails
        }

        localStorage.removeItem('token');
        setToken('');
        setUser(null);
    }

    // Reset event form
    function clearForm() {
        setTitle('');
        setDescription('');
        setCategoryId('');
        setPublishAt('');
        setPhotos([]);
        setEditing(null);
    }

    // Open event for editing
    function openEdit(event) {
        setEditing(event);
        setTitle(event.title);
        setDescription(event.description || '');
        setCategoryId(event.categoryId);
        setPublishAt(
            new Date(event.publishAt).toISOString().slice(0, 16)
        );

        setForm(true);
    }

    // Create or update event
    async function save(e) {
        e.preventDefault();

        try {
            const data = new FormData();

            data.append('title', title);
            data.append('description', description);
            data.append('categoryId', categoryId);
            data.append(
                'publishAt',
                new Date(publishAt).toISOString()
            );

            photos.forEach((photo) => {
                data.append('photos', photo);
            });

            if (editing) {
                await api(`/events/${editing.id}`, {
                    method: 'PATCH',
                    body: JSON.stringify({
                        title,
                        description,
                        categoryId,
                        publishAt: new Date(publishAt).toISOString(),
                    }),
                });
            } else {
                await api('/events', {
                    method: 'POST',
                    body: data,
                });
            }

            setForm(false);
            clearForm();
            load();
            flash('Event saved successfully');
        } catch (e) {
            setError(e.message);
        }
    }

    // Delete event
    async function deleteEvent(id) {
        const permanent = confirm(
            'Permanently delete? Click Cancel to move to trash.'
        );

        const confirmed = confirm(
            permanent
                ? 'Confirm permanent deletion?'
                : 'Confirm move to trash?'
        );

        if (!confirmed) return;

        try {
            await api(`/events/${id}?permanent=${permanent}`, {
                method: 'DELETE',
            });

            load();
            flash('Event deleted');
        } catch (e) {
            setError(e.message);
        }
    }

    // Add category
    async function addCategory() {
        const name = prompt('Category name');

        if (!name) return;

        const parentId =
            prompt('Parent category ID (leave blank for root)') || null;

        try {
            await api('/categories', {
                method: 'POST',
                body: JSON.stringify({ name, parentId }),
            });

            const categoryData = await api('/categories');

            setCategories(categoryData);
            flash('Category added');
        } catch (e) {
            setError(e.message);
        }
    }

    // Login screen
    if (!token) {
        return (
            <div className="login">
                <form className="loginbox" onSubmit={signIn}>
                    <div className="logo">EP</div>

                    <h1>Welcome back</h1>
                    <p>Sign in to your event workspace.</p>

                    <label>Username</label>
                    <input
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        required
                    />

                    <label>Password</label>
                    <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />

                    <button className="primary wide">
                        Sign in
                    </button>

                    {error && <p className="error">{error}</p>}

                    <small>Demo admin: admin / Admin@12345</small>
                </form>
            </div>
        );
    }

    // Flatten nested categories for event dropdown
    const flat = [];

    const flatten = (items) => {
        items.forEach((category) => {
            flat.push(category);
            flatten(category.children || []);
        });
    };

    flatten(categories);

    // Search events
    const filtered = events.filter((event) =>
        event.title.toLowerCase().includes(search.toLowerCase())
    );

    // Dashboard statistics
    const countPublished = events.filter(
        (event) => event.status === 'PUBLISHED'
    ).length;

    return (
        <div className="layout">

            {/* Sidebar */}
            <aside>
                <div className="brand">
                    <span className="logo">EP</span>
                    <b>Event Portal</b>
                </div>

                <p className="muted navtitle">WORKSPACE</p>

                <button
                    className={page === 'events' ? 'nav active' : 'nav'}
                    onClick={() => setPage('events')}
                >
                    <CalendarDays />
                    Events
                </button>

                <button
                    className={page === 'categories' ? 'nav active' : 'nav'}
                    onClick={() => setPage('categories')}
                >
                    <Tags />
                    Categories
                </button>

                <button className="nav logout" onClick={signOut}>
                    <LogOut />
                    Sign out
                </button>
            </aside>

            {/* Main content */}
            <main>
                <header>
                    <div>
                        <small>ADMIN / {page.toUpperCase()}</small>

                        <h1>
                            {page === 'events' ? 'Events' : 'Categories'}
                        </h1>

                        <p>
                            Manage your event content and publishing schedule.
                        </p>
                    </div>

                    <div className="user">
                        {user?.username || 'Admin'}
                    </div>
                </header>

                {/* Events page */}
                {page === 'events' ? (
                    <>
                        {/* Statistics */}
                        <section className="stats">
                            <div>
                                <small>Total events</small>
                                <strong>{events.length}</strong>
                            </div>

                            <div>
                                <small>Published</small>
                                <strong>{countPublished}</strong>
                            </div>

                            <div>
                                <small>Waiting</small>
                                <strong>
                                    {events.length - countPublished}
                                </strong>
                            </div>
                        </section>

                        {/* Events panel */}
                        <section className="panel">
                            <div className="panelhead">
                                <div>
                                    <h2>All events</h2>
                                    <p>Review and manage your events.</p>
                                </div>

                                <button
                                    className="primary"
                                    onClick={() => {
                                        clearForm();
                                        setForm(true);
                                    }}
                                >
                                    <Plus size={16} />
                                    Add event
                                </button>
                            </div>

                            {/* Search and filters */}
                            <div className="toolbar">
                                <div className="search">
                                    <Search size={16} />

                                    <input
                                        placeholder="Search events..."
                                        value={search}
                                        onChange={(e) =>
                                            setSearch(e.target.value)
                                        }
                                    />
                                </div>

                                <div className="tabs">
                                    {['all', 'published', 'waiting'].map(
                                        (item) => (
                                            <button
                                                key={item}
                                                className={
                                                    filter === item
                                                        ? 'selected'
                                                        : ''
                                                }
                                                onClick={() => setFilter(item)}
                                            >
                                                {item === 'all'
                                                    ? 'All'
                                                    : item === 'published'
                                                        ? 'Published'
                                                        : 'Not published'}
                                            </button>
                                        )
                                    )}
                                </div>
                            </div>

                            {/* Events table */}
                            <div className="tablewrap">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>EVENT</th>
                                            <th>CATEGORY</th>
                                            <th>MEDIA</th>
                                            <th>PUBLISH TIME</th>
                                            <th>STATUS</th>
                                            <th>ACTIONS</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {filtered.map((event) => (
                                            <tr key={event.id}>
                                                <td>
                                                    <b>{event.title}</b>
                                                    <small>
                                                        {event.description}
                                                    </small>
                                                </td>

                                                <td>
                                                    {event.category?.name}
                                                </td>

                                                {/* <td>
                                                    <Image size={14} />
                                                    {' '}
                                                    {event.media?.length || 0}
                                                    {' '}photos
                                                </td> */}
                                                <td>
                                                    <div className="event-media">
                                                        {event.media?.length > 0 ? (
                                                            event.media.map((media) => (
                                                                <img
                                                                    key={media.id}
                                                                    src={`http://localhost:5000${media.url}`}
                                                                    alt={event.title}
                                                                    className="event-thumbnail"
                                                                />
                                                            ))
                                                        ) : (
                                                            <span>No images</span>
                                                        )}
                                                    </div>
                                                </td>

                                                <td>
                                                    <Clock size={14} />
                                                    {' '}
                                                    {localDate(event.publishAt)}
                                                </td>

                                                <td>
                                                    <span
                                                        className={
                                                            event.status === 'PUBLISHED'
                                                                ? 'published'
                                                                : 'waiting'
                                                        }
                                                    >
                                                        {event.status}
                                                    </span>
                                                </td>

                                                <td>
                                                    <button
                                                        onClick={() =>
                                                            openEdit(event)
                                                        }
                                                    >
                                                        Edit
                                                    </button>

                                                    <button
                                                        className="danger"
                                                        onClick={() =>
                                                            deleteEvent(event.id)
                                                        }
                                                    >
                                                        <Trash2 size={15} />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>

                                {!filtered.length && (
                                    <div className="empty">
                                        No events found.
                                    </div>
                                )}
                            </div>
                        </section>
                    </>
                ) : (

                    /* Categories page */
                    <section className="panel">
                        <div className="panelhead">
                            <div>
                                <h2>Category hierarchy</h2>
                                <p>
                                    Categories can contain nested subcategories.
                                </p>
                            </div>

                            <button
                                className="primary"
                                onClick={addCategory}
                            >
                                <Plus size={16} />
                                Add category
                            </button>
                        </div>

                        <CategoryTree items={categories} />
                    </section>
                )}

                {/* Footer */}
                <footer>
                    Event Portal Admin
                    <span>
                        Times are displayed in your browser's local timezone.
                    </span>
                </footer>
            </main>

            {/* Event modal */}
            {form && (
                <div className="overlay">
                    <form className="modal" onSubmit={save}>
                        <div className="panelhead">
                            <h2>
                                {editing ? 'Edit event' : 'Create event'}
                            </h2>

                            <button
                                type="button"
                                onClick={() => setForm(false)}
                            >
                                ×
                            </button>
                        </div>

                        <label>Title *</label>
                        <input
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            required
                            minLength="3"
                        />

                        <label>Description</label>
                        <textarea
                            value={description}
                            onChange={(e) =>
                                setDescription(e.target.value)
                            }
                        />

                        <label>Category *</label>
                        <select
                            value={categoryId}
                            onChange={(e) =>
                                setCategoryId(e.target.value)
                            }
                            required
                        >
                            <option value="">Select category</option>

                            {flat.map((category) => (
                                <option
                                    key={category.id}
                                    value={category.id}
                                >
                                    {category.name}
                                </option>
                            ))}
                        </select>

                        <label>Publish date and time *</label>
                        <input
                            type="datetime-local"
                            value={publishAt}
                            onChange={(e) =>
                                setPublishAt(e.target.value)
                            }
                            required
                        />

                        <label>Photos (up to 10, 5MB each)</label>
                        <input
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={(e) =>
                                setPhotos([...e.target.files])
                            }
                        />

                        <div className="modalactions">
                            <button
                                type="button"
                                onClick={() => setForm(false)}
                            >
                                Cancel
                            </button>

                            <button className="primary">
                                Save event
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Notifications */}
            {error && (
                <div
                    className="toast"
                    onClick={() => setError('')}
                >
                    {error} ×
                </div>
            )}

            {notice && (
                <div className="toast success">
                    {notice}
                </div>
            )}
        </div>
    );
}

// Nested category tree component
function CategoryTree({ items, depth = 0 }) {
    return (
        <div>
            {items.map((category) => (
                <div key={category.id}>
                    <div
                        className="catrow"
                        style={{ marginLeft: depth * 24 }}
                    >
                        ↳ {category.name}

                        <small>
                            {category.children?.length || 0} subcategories
                        </small>
                    </div>

                    {category.children?.length > 0 && (
                        <CategoryTree
                            items={category.children}
                            depth={depth + 1}
                        />
                    )}
                </div>
            ))}
        </div>
    );
}
