import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from "react-router-dom";
import api from '../services/api';
import AdminTopBar from './AdminTopBar';
import Sidebar from './Sidebar';
import InlineFieldError from "./InlineFieldError";
import { sanitizeNameInput, sanitizePhoneInput, isValidName, isValidEmail, isValidPhone } from "../utils/formValidation";
import '../styles/Dashboard.css'; 

const Coaches = () => {
  const [theme, setTheme] = useState(localStorage.getItem('gymTheme') || 'light');
  const [trainers, setTrainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [localSearchTerm, setLocalSearchTerm] = useState('');
  const [filter, setFilter] = useState('All');
  const navigate = useNavigate();

  //  COMMAND PALETTE & NOTIFICATIONS STATE (FIXED)
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  
  const searchInputRef = useRef(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({ name: '', specialty: '', phone: '', email: '', status: 'Active', photo: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [coachToDelete, setCoachToDelete] = useState(null);

  const rawEmail = localStorage.getItem('userEmail') || 'admin@gymnexus.com';
  const userName = rawEmail.split('@')[0];
  const userRole = localStorage.getItem('userRole') || 'ADMIN';
  const isDark = theme === 'dark';

  useEffect(() => {
    document.title = "Coaches Management — NEXUS";
    const handleThemeUpdate = () => setTheme(localStorage.getItem('gymTheme') || 'light');
    window.addEventListener('themeChanged', handleThemeUpdate);
    return () => window.removeEventListener('themeChanged', handleThemeUpdate);
  }, []);

  //  COMMAND PALETTE KEYBOARD SHORTCUT
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); setIsSearchOpen(true); }
      if (e.key === 'Escape') { setIsSearchOpen(false); }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => { if (isSearchOpen) setTimeout(() => searchInputRef.current?.focus(), 50); }, [isSearchOpen]);

  const fetchTrainers = async () => {
    try {
      setLoading(true);
      const response = await api.get('/trainers'); 
      setTrainers(response.data || []);
    } catch (error) { console.error("Error fetching trainers:", error); } finally { setLoading(false); }
  };

  useEffect(() => { fetchTrainers(); }, []);

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => { setFormData({ ...formData, photo: reader.result }); };
      reader.readAsDataURL(file);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    if (name === 'name') {
      setFormData({ ...formData, name: sanitizeNameInput(value) });
      setFieldErrors((prev) => ({ ...prev, name: "" }));
      return;
    }
    if (name === 'phone') {
      setFormData({ ...formData, phone: sanitizePhoneInput(value) });
      setFieldErrors((prev) => ({ ...prev, phone: "" }));
      return;
    }
    setFormData({ ...formData, [name]: value });
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  };
  const handleOpenNew = () => { setFormData({ name: '', specialty: '', phone: '', email: '', status: 'Active', photo: '' }); setIsEditing(false); setIsModalOpen(true); };
  const handleEdit = (coach) => { setFormData(coach); setIsEditing(true); setIsModalOpen(true); };
  const handleDeleteClick = (coach) => { setCoachToDelete(coach); setIsDeleteModalOpen(true); };

  const confirmDelete = async () => {
    if (!coachToDelete) return;
    try {
      await api.delete(`/trainers/${coachToDelete.id}`);
      setTrainers(trainers.filter(t => t.id !== coachToDelete.id));
      setIsDeleteModalOpen(false); setCoachToDelete(null);
    } catch (error) { alert("Failed to delete coach."); }
  };

  const handleSubmitCoach = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!isValidName(formData.name)) {
      nextErrors.name = "Coach name must contain letters only.";
    }
    if (!isValidPhone(formData.phone)) {
      nextErrors.phone = "Coach phone number must be exactly 10 digits.";
    }
    if (!isValidEmail(formData.email)) {
      nextErrors.email = "Coach email must be a valid email address.";
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }
    setFieldErrors({});
    try {
      setIsSubmitting(true);
      if (isEditing) {
        const response = await api.put(`/trainers/${formData.id}`, formData);
        setTrainers(trainers.map(t => t.id === formData.id ? response.data : t));
      } else {
        const response = await api.post('/trainers', formData);
        setTrainers([response.data, ...trainers]);
      }
      setIsModalOpen(false);
    } catch (error) { alert("Failed to save coach."); } finally { setIsSubmitting(false); }
  };

  const filteredTrainers = trainers.filter(trainer => {
    const currentStatus = trainer.status || 'Active'; 
    const matchesFilter = filter === 'All' || currentStatus === filter;
    const searchLower = localSearchTerm.toLowerCase();
    const matchesSearch = (trainer.name || '').toLowerCase().includes(searchLower) || (trainer.specialty || '').toLowerCase().includes(searchLower);
    return matchesFilter && matchesSearch;
  });

  const SVGs = {
    Plus: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
    EditTable: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>,
    Trash: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>,
    Close: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>,
    Search: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>,
    Bell: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>,
    ChevronDown: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>,
    Settings: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>,
    EditProfile: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>,
    LogOut: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>,
    UserPlus: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>,
    CreditCard: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>,
    Users: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>,
    Activity: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>,
    TrendingUp: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"></polyline><polyline points="16 7 22 7 22 13"></polyline></svg>,
    Camera: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>,
    AlertTriangleBig: <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
  };

  const inputBg = isDark ? 'rgba(0,0,0,0.2)' : '#ffffff';
  const inputBorder = isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #cbd5e1';

  //  BRAND NEW SMART FUZZY SEARCH ALGORITHM (FIXED)
  const searchLinks = [
    { name: 'Dashboard Overview', path: '/dashboard', category: 'Overview', icon: SVGs.TrendingUp, keywords: 'home main stats' },
    { name: 'Add New Member', path: '/members', category: 'Members', icon: SVGs.UserPlus, keywords: 'create client new person' },
    { name: 'Member Directory', path: '/members', category: 'Members', icon: SVGs.Users, keywords: 'list clients people everyone' },
    { name: 'Membership Plans', path: '/plans', category: 'Members', icon: SVGs.Plus, keywords: 'pricing packages tiers' },
    { name: 'Front Desk QR Scanner', path: '/scanner', category: 'Members', icon: SVGs.QrCode, keywords: 'check-in checkin scan camera' },
    { name: 'Record Payment', path: '/finance', category: 'Finance', icon: SVGs.CreditCard, keywords: 'collect fee cash dues' },
    { name: 'Revenue Analytics', path: '/revenue', category: 'Finance', icon: SVGs.TrendingUp, keywords: 'money chart graphs profit' },
    { name: 'Attendance Logs', path: '/attendance-logs', category: 'Automation', icon: SVGs.TrendingUp, keywords: 'history past checkins' },
    { name: 'System Alerts', path: '/alerts', category: 'Automation', icon: SVGs.Bell, notifications: 'logs errors issues' },
    { name: 'Coaches Management', path: '/coaches', category: 'Operations', icon: SVGs.Users, keywords: 'staff trainers employees' },
    { name: 'Inventory Hub', path: '/inventory', category: 'Operations', icon: SVGs.AlertCircle, keywords: 'stock assets equipment whey' },
    { name: 'System Settings', path: '/settings', category: 'Admin', icon: SVGs.Settings, keywords: 'preferences configure' },
  ];

  const isFuzzyMatch = (query, target) => {
    const q = query.toLowerCase().replace(/\s+/g, '');
    const t = target.toLowerCase();
    let qIdx = 0;
    for (let i = 0; i < t.length; i++) {
      if (t[i] === q[qIdx]) qIdx++;
      if (qIdx === q.length) return true;
    }
    return false;
  };

  const filteredLinks = globalSearchQuery.trim() === '' 
    ? [] 
    : searchLinks.filter(link => {
        const query = globalSearchQuery.toLowerCase();
        const fullString = `${link.name} ${link.category} ${link.keywords}`.toLowerCase();
        return fullString.includes(query) || isFuzzyMatch(query, link.name);
      });

  return (
    <div className={`admin-layout ${theme === 'light' ? 'light' : ''}`}>
      <Sidebar />
      <style>{`
        @keyframes slideDownFaded { 0% { opacity: 0; transform: translateY(-10px) scale(0.98); } 100% { opacity: 1; transform: translateY(0) scale(1); } }
      `}</style>

      <div className="dashboard-container">
        
        <AdminTopBar
          isDark={isDark}
          userName={userName}
          rawEmail={rawEmail}
          userRole={userRole}
          icons={SVGs}
          onOpenSearch={() => setIsSearchOpen(true)}
          onLogout={() => { localStorage.clear(); navigate('/login'); }}
          onSettings={() => navigate('/settings')}
          onEditProfile={() => navigate('/admin-profile')}
          notificationMessage="No coach alerts right now."
        />

        <div className="dashboard-header">
          <div>
            <h2 style={{ textTransform: 'capitalize' }}>Coaches <span>Management</span></h2>
            <p>Manage your gym's professional trainers and instructors.</p>
          </div>
          <button className="btn-primary" onClick={handleOpenNew} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {SVGs.Plus} Add New Coach
          </button>
        </div>

        <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: '30px' }}>
          <div className="kpi-card glass-panel">
            <div className="kpi-header">
              <div className="kpi-text"><span className="kpi-title">Total Trainers</span><span className="kpi-value">{trainers.length}</span></div>
              <div className="kpi-icon blue-glow" style={{ padding: '10px', display: 'flex' }}>{SVGs.Users}</div>
            </div>
          </div>
          <div className="kpi-card glass-panel">
            <div className="kpi-header">
              <div className="kpi-text"><span className="kpi-title">Active Today</span><span className="kpi-value">{trainers.filter(t => (t.status || 'Active') === 'Active').length}</span></div>
              <div className="kpi-icon emerald-glow" style={{ padding: '10px', display: 'flex' }}>{SVGs.Activity}</div>
            </div>
          </div>
          <div className="kpi-card glass-panel">
            <div className="kpi-header">
              <div className="kpi-text"><span className="kpi-title">Total Active Clients</span><span className="kpi-value">{trainers.reduce((acc, curr) => acc + (curr.clients || 0), 0)}</span></div>
              <div className="kpi-icon green-glow" style={{ padding: '10px', display: 'flex' }}>{SVGs.TrendingUp}</div>
            </div>
          </div>
        </div>

        <div className="content-card glass-panel" style={{ minHeight: '50vh' }}>
          <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px' }}>
            <h3>Staff </h3>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <div className="search-shell compact" style={{ width: '260px' }}>
                <span className="search-shell-icon">{SVGs.Search}</span>
                <input type="text" placeholder="Search staff..." value={localSearchTerm} onChange={(e) => setLocalSearchTerm(e.target.value)} />
                <span className="search-shell-meta">CTRL K</span>
              </div>
              <select value={filter} onChange={(e) => setFilter(e.target.value)} style={{ padding: '8px 15px', borderRadius: '8px', border: inputBorder, background: isDark ? 'rgba(0,0,0,0.1)' : '#fff', color: 'var(--text-primary)', outline: 'none', cursor: 'pointer' }}>
                <option value="All" style={{color: 'black'}}>All Statuses</option>
                <option value="Active" style={{color: 'black'}}>Active</option>
                <option value="On Leave" style={{color: 'black'}}>On Leave</option>
              </select>
              <button className="btn-secondary" onClick={fetchTrainers} disabled={loading} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '8px 15px' }}>
                Refresh List
              </button>
            </div>
          </div>

          <div className="table-responsive" style={{ marginTop: '20px' }}>
            {loading ? (
              <div style={{ padding: '80px 20px', textAlign: 'center' }}>
                <h3 style={{ margin: '0 0 5px 0', color: 'var(--text-primary)' }}>Loading...</h3>
              </div>
            ) : (
              <table className="saas-table">
                <thead>
                  <tr>
                    <th>Coach Profile</th>
                    <th>Specialty</th>
                    <th>Contact Info</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTrainers.length > 0 ? (
                    filteredTrainers.map((trainer) => (
                      <tr key={trainer.id}>
                        <td className="user-cell">
                          {trainer.photo ? (
                            <img src={trainer.photo} alt="Coach" style={{ width: '38px', height: '38px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #f1c40f' }} />
                          ) : (
                            <div className="avatar-placeholder" style={{ width: '38px', height: '38px', fontSize: '0.9rem', background: isDark ? 'rgba(241,196,15,0.1)' : '#fef08a', color: isDark ? '#f1c40f' : '#b45309', border: '1px solid rgba(241,196,15,0.3)' }}>
                              {trainer.name ? trainer.name.charAt(0).toUpperCase() : 'C'}
                            </div>
                          )}
                          <div>
                             <strong className="bold-cell" style={{ display: 'block' }}>{trainer.name || 'Unknown'}</strong>
                             <span className="muted-cell" style={{ fontSize: '0.75rem' }}>ID: TRN-00{trainer.id}</span>
                          </div>
                        </td>
                        <td>
                          <span className={`plan-badge ${(trainer.specialty || '').includes('CrossFit') ? 'premium' : 'basic'}`}>
                            {trainer.specialty || 'General Trainer'}
                          </span>
                        </td>
                        <td>
                          <div style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>{trainer.email || 'No Email'}</div>
                          <div className="muted-cell">{trainer.phone || 'No Contact'}</div>
                        </td>
                        <td>
                          <span className={`status-badge ${(trainer.status || 'Active') === 'Active' ? 'paid' : 'pending'}`}>
                            ● {trainer.status || 'Active'}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                            <button className="icon-btn-small" onClick={() => handleEdit(trainer)} style={{ color: '#3498db', background: 'transparent', border: 'none', cursor: 'pointer' }}>{SVGs.EditTable}</button>
                            <button className="icon-btn-small" onClick={() => handleDeleteClick(trainer)} style={{ color: '#e74c3c', background: 'transparent', border: 'none', cursor: 'pointer' }}>{SVGs.Trash}</button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" style={{ textAlign: 'center', padding: '60px 20px' }}>
                        <h3 style={{ margin: '0 0 5px 0', color: 'var(--text-primary)' }}>No Trainers Found</h3>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {isDeleteModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundColor: isDark ? 'rgba(0,0,0,0.7)' : 'rgba(15, 23, 42, 0.4)', backdropFilter: 'blur(8px)', zIndex: 999999, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <div className="fade-in" style={{ width: '100%', maxWidth: '400px', padding: '30px', position: 'relative', borderRadius: '24px', background: isDark ? '#1a1a40' : '#ffffff', boxShadow: isDark ? '0 25px 50px -12px rgba(0, 0, 0, 0.5)' : '0 20px 40px -10px rgba(0,0,0,0.15)', border: inputBorder, textAlign: 'center' }}>
            <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: isDark ? 'rgba(231,76,60,0.1)' : '#fdf2f2', border: '1px solid rgba(231,76,60,0.3)', color: '#e74c3c', display: 'flex', justifyContent: 'center', alignItems: 'center', margin: '0 auto 20px auto' }}>{SVGs.AlertTriangleBig}</div>
            <h3 style={{ margin: '0 0 10px 0', color: 'var(--text-primary)', fontSize: '1.4rem', fontWeight: '800' }}>Remove Coach?</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginBottom: '25px', lineHeight: '1.5' }}>Are you sure you want to permanently delete <strong>{coachToDelete?.name}</strong> from the gym ?</p>
            <div style={{ display: 'flex', gap: '15px' }}>
              <button onClick={() => setIsDeleteModalOpen(false)} style={{ flex: 1, padding: '12px', background: 'transparent', border: `2px solid ${isDark ? 'rgba(255,255,255,0.2)' : '#cbd5e1'}`, color: 'var(--text-primary)', borderRadius: '12px', fontWeight: 'bold', cursor: 'pointer', transition: '0.2s' }}>Cancel</button>
              <button onClick={confirmDelete} style={{ flex: 1, padding: '12px', background: '#e74c3c', border: 'none', color: '#fff', borderRadius: '12px', fontWeight: 'bold', cursor: 'pointer', transition: '0.2s', boxShadow: '0 4px 10px rgba(231,76,60,0.3)' }}>Yes, Delete</button>
            </div>
          </div>
        </div>
      )}

      {isModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundColor: isDark ? 'rgba(0,0,0,0.7)' : 'rgba(15, 23, 42, 0.4)', backdropFilter: 'blur(8px)', zIndex: 999998, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <div style={{ width: '100%', maxWidth: '480px', padding: '35px', position: 'relative', borderRadius: '24px', background: isDark ? '#1a1a40' : '#ffffff', boxShadow: isDark ? '0 25px 50px -12px rgba(0, 0, 0, 0.5)' : '0 20px 40px -10px rgba(0,0,0,0.15)', border: inputBorder }}>
            <button onClick={() => setIsModalOpen(false)} style={{ position: 'absolute', top: '25px', right: '25px', background: isDark ? 'rgba(255,255,255,0.05)' : '#f1f5f9', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', justifyContent: 'center', alignItems: 'center', transition: '0.2s' }}>{SVGs.Close}</button>
            <h3 style={{ margin: '0 0 25px 0', color: 'var(--text-primary)', fontSize: '1.5rem', fontWeight: '800' }}>{isEditing ? 'Edit Coach Profile' : 'Add New Coach'}</h3>
            <form onSubmit={handleSubmitCoach} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', alignItems: 'center', padding: '20px', background: isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc', borderRadius: '16px', border: `2px dashed ${isDark ? 'rgba(255,255,255,0.1)' : '#cbd5e1'}`, transition: '0.3s' }}>
                {formData.photo ? (
                  <div style={{ position: 'relative' }}>
                    <img src={formData.photo} alt="Preview" style={{ width: '80px', height: '80px', borderRadius: '50%', objectFit: 'cover', border: '3px solid #f1c40f', boxShadow: '0 4px 10px rgba(0,0,0,0.1)' }} />
                    <button type="button" onClick={() => setFormData({...formData, photo: ''})} style={{ position: 'absolute', top: '-5px', right: '-5px', background: '#e74c3c', color: 'white', border: 'none', borderRadius: '50%', width: '24px', height: '24px', cursor: 'pointer', fontSize: '12px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>✕</button>
                  </div>
                ) : (
                  <>
                    <div style={{ color: 'var(--text-secondary)', marginBottom: '5px' }}>{SVGs.Camera}</div>
                    <label style={{ cursor: 'pointer', color: '#3498db', fontWeight: 'bold', fontSize: '0.9rem', display: 'inline-block' }}>
                      Click to upload photo
                      <input type="file" accept="image/*" onChange={handleImageUpload} style={{ display: 'none' }} />
                    </label>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>JPG, PNG up to 2MB</span>
                  </>
                )}
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: '600' }}>Full Name *</label>
                <input type="text" name="name" required value={formData.name} onChange={handleInputChange} placeholder="e.g. Arjun Singh" inputMode="text" autoComplete="name" style={{ width: '100%', padding: '12px 15px', borderRadius: '12px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none', fontSize: '0.95rem' }} />
                <InlineFieldError message={fieldErrors.name} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: '600' }}>Email Address *</label>
                <input type="email" name="email" required value={formData.email} onChange={handleInputChange} placeholder="arjun@gmail.com" inputMode="email" autoComplete="email" style={{ width: '100%', padding: '12px 15px', borderRadius: '12px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none', fontSize: '0.95rem' }} />
                <InlineFieldError message={fieldErrors.email} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: '600' }}>Specialty</label>
                <input type="text" name="specialty" value={formData.specialty} onChange={handleInputChange} placeholder="e.g. Yoga, CrossFit" style={{ width: '100%', padding: '12px 15px', borderRadius: '12px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none', fontSize: '0.95rem' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: '600' }}>Phone Number</label>
                  <input type="text" name="phone" value={formData.phone} onChange={handleInputChange} placeholder="10-digit phone" maxLength="10" inputMode="numeric" style={{ width: '100%', padding: '12px 15px', borderRadius: '12px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none', fontSize: '0.95rem' }} />
                  <InlineFieldError message={fieldErrors.phone} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: '600' }}>Status</label>
                  <select name="status" value={formData.status} onChange={handleInputChange} style={{ width: '100%', padding: '12px 15px', borderRadius: '12px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none', cursor: 'pointer', fontSize: '0.95rem' }}>
                    <option value="Active" style={{color: 'black'}}>Active</option>
                    <option value="On Leave" style={{color: 'black'}}>On Leave</option>
                  </select>
                </div>
              </div>
              <button type="submit" className="btn-primary" disabled={isSubmitting} style={{ marginTop: '10px', padding: '15px', width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', borderRadius: '12px', fontSize: '1rem', letterSpacing: '0.5px' }}>
                {isSubmitting ? 'Saving...' : (isEditing ? 'Update Coach' : 'Save Coach Profile')}
              </button>
            </form>
          </div>
        </div>
      )}

      {isSearchOpen && (
        <div 
          style={{ position: 'fixed', inset: 0, zIndex: 99999, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(5px)', display: 'flex', justifyContent: 'center', paddingTop: '10vh' }}
          onClick={() => setIsSearchOpen(false)}
        >
          <div 
            style={{ width: '100%', maxWidth: '650px', maxHeight: '70vh', background: isDark ? '#1e293b' : '#ffffff', borderRadius: '20px', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)', border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #e2e8f0', overflow: 'hidden', animation: 'slideDownFaded 0.2s ease-out', display: 'flex', flexDirection: 'column' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', padding: '20px 25px', borderBottom: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #f1f5f9' }}>
              <span style={{ color: '#3498db', marginRight: '15px', display: 'flex' }}>{SVGs.Search}</span>
              <input 
                ref={searchInputRef}
                type="text" 
                placeholder="Search functions, pages, or settings..." 
                value={globalSearchQuery}
                onChange={(e) => setGlobalSearchQuery(e.target.value)}
                style={{ width: '100%', background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: '1.15rem' }}
              />
              <button onClick={() => setIsSearchOpen(false)} style={{ background: isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0', border: 'none', borderRadius: '6px', padding: '4px 8px', fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 'bold', cursor: 'pointer' }}>ESC</button>
            </div>
            
            <div style={{ padding: '15px', overflowY: 'auto', flex: 1 }}>
              {globalSearchQuery.trim() === '' ? (
                <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                  <div style={{ fontSize: '2.5rem', marginBottom: '15px', opacity: 0.5 }}>✨</div>
                  <h4 style={{ margin: '0 0 5px 0', color: 'var(--text-primary)' }}>What are you looking for?</h4>
                  <p style={{ margin: 0, fontSize: '0.9rem' }}>Search for features, settings, or any gym operation.</p>
                </div>
              ) : filteredLinks.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '1px', padding: '0 10px 10px 10px' }}>
                    Search Results
                  </div>
                  
                  {filteredLinks.map((link, index) => (
                    <button 
                      key={index}
                      onClick={() => { setIsSearchOpen(false); navigate(link.path); }} 
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 15px', background: 'transparent', border: 'none', width: '100%', textAlign: 'left', borderRadius: '12px', cursor: 'pointer', color: 'var(--text-primary)', transition: '0.15s' }} 
                      onMouseOver={(e)=>e.currentTarget.style.background=isDark?'rgba(255,255,255,0.05)':'#f8fafc'} 
                      onMouseOut={(e)=>e.currentTarget.style.background='transparent'}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                        <div style={{ color: 'var(--text-secondary)', display: 'flex', opacity: 0.8 }}>
                          {link.icon}
                        </div>
                        <span style={{ fontWeight: '600', fontSize: '0.95rem' }}>{link.name}</span>
                      </div>
                      <span style={{ fontSize: '0.7rem', background: isDark ? 'rgba(255,255,255,0.05)' : '#e2e8f0', color: 'var(--text-secondary)', padding: '4px 10px', borderRadius: '20px', fontWeight: 'bold', letterSpacing: '0.5px' }}>
                        {link.category}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <div style={{ padding: '50px 20px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                  <div style={{ fontSize: '2.5rem', marginBottom: '15px', opacity: 0.5 }}>🔍</div>
                  <h4 style={{ margin: '0 0 5px 0', color: 'var(--text-primary)' }}>No results found</h4>
                  <p style={{ margin: 0, fontSize: '0.9rem' }}>We couldn't find anything matching "{globalSearchQuery}"</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Coaches;
