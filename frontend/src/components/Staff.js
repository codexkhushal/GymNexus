import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from "react-router-dom";
import api from '../services/api';
import Sidebar from './Sidebar';
import InlineFieldError from "./InlineFieldError";
import { sanitizeNameInput, isValidName, isValidEmail } from "../utils/formValidation";
import '../styles/Dashboard.css'; 

const Staff = () => {
  const [theme, setTheme] = useState(localStorage.getItem('gymTheme') || 'light');
  const isDark = theme === 'dark';
  const navigate = useNavigate();

  //  COMMAND PALETTE & NOTIFICATIONS STATE
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  
  const searchInputRef = useRef(null);
  const profileRef = useRef(null);
  const notifRef = useRef(null);

  const rawEmail = localStorage.getItem('userEmail') || 'admin@gymnexus.com';
  const userName = rawEmail.split('@')[0];
  const userRole = localStorage.getItem('userRole') || 'ADMIN';

  // --- DATA STATE ---
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // --- MODAL STATE ---
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [staffToDelete, setStaffToDelete] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  const [formData, setFormData] = useState({ name: '', role: 'Front Desk', email: '', password: '', status: 'Active' });
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState('All');

  // Theme & Click Outside Sync
  useEffect(() => {
    document.title = "System Access & Staff — NEXUS";
    const handleThemeUpdate = () => setTheme(localStorage.getItem('gymTheme') || 'light');
    window.addEventListener('themeChanged', handleThemeUpdate);
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) setIsProfileOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setIsNotifOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('themeChanged', handleThemeUpdate);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // COMMAND PALETTE KEYBOARD SHORTCUT
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); setIsSearchOpen(true); }
      if (e.key === 'Escape') { setIsSearchOpen(false); setIsNotifOpen(false); }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => { if (isSearchOpen) setTimeout(() => searchInputRef.current?.focus(), 50); }, [isSearchOpen]);

  const fetchStaff = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get('/staff'); 
      setStaff(response.data || []);
    } catch (error) {
      console.error("Error fetching staff data:", error);
      setStaff([]); 
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchStaff(); }, [fetchStaff]);

  const generatePassword = () => {
    const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*";
    let pwd = "";
    for (let i = 0; i < 12; i++) pwd += chars.charAt(Math.floor(Math.random() * chars.length));
    setFormData({ ...formData, password: pwd });
    setShowPassword(true); 
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    if (name === "name") {
      setFormData({ ...formData, name: sanitizeNameInput(value) });
      setFieldErrors((prev) => ({ ...prev, name: "" }));
      return;
    }
    setFormData({ ...formData, [name]: value });
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleOpenNew = () => {
    setFormData({ name: '', role: 'Front Desk', email: '', password: '', status: 'Active' });
    setIsEditing(false); setShowPassword(false); setIsModalOpen(true);
  };

  const handleEdit = (member) => {
    setFormData({ ...member, password: '' }); 
    setIsEditing(true); setShowPassword(false); setIsModalOpen(true);
  };

  const handleDeleteClick = (member) => {
    setStaffToDelete(member); setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!staffToDelete) return;
    try {
      await api.delete(`/staff/${staffToDelete.id}`);
      setStaff(staff.filter(s => s.id !== staffToDelete.id));
      setIsDeleteModalOpen(false); setStaffToDelete(null);
    } catch (error) {
      alert("Failed to revoke access and delete staff member.");
    }
  };

  const handleSubmitStaff = async (e) => {
    e.preventDefault();
    try {
      setIsSubmitting(true);
      const nextErrors = {};
      if (!isValidName(formData.name)) {
        nextErrors.name = "Staff name must contain letters only.";
      }
      if (!isValidEmail(formData.email)) {
        nextErrors.email = "Enter a valid email address.";
      }
      if (Object.keys(nextErrors).length > 0) {
        setFieldErrors(nextErrors);
        setIsSubmitting(false);
        return;
      }
      setFieldErrors({});
      if (isEditing) {
        const response = await api.put(`/staff/${formData.id}`, formData);
        setStaff(staff.map(s => s.id === formData.id ? response.data : s));
      } else {
        const response = await api.post('/staff', formData);
        setStaff([response.data, ...staff]);
      }
      setIsModalOpen(false);
    } catch (error) {
      alert("Failed to save staff member.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredStaff = staff.filter(member => {
    const matchesFilter = filterRole === 'All' || member.role === filterRole;
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch = (member.name || '').toLowerCase().includes(searchLower) || (member.email || '').toLowerCase().includes(searchLower);
    return matchesFilter && matchesSearch;
  });

  const inputBg = isDark ? 'rgba(0,0,0,0.2)' : '#ffffff';
  const inputBorder = isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #cbd5e1';

  const SVGs = {
    Plus: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
    Edit: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>,
    Trash: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>,
    Close: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>,
    Shield: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>,
    Key: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"></path></svg>,
    User: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>,
    Search: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>,
    Bell: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>,
    ChevronDown: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>,
    Settings: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1 0-2.83 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>,
    EditProfile: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>,
    LogOut: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>,
    TrendingUp: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline><polyline points="17 6 23 6 23 12"></polyline></svg>,
    UserPlus: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>,
    Users: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>,
    QrCode: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>,
    CreditCard: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>,
    MapPin: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 0-18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>,
    AlertCircle: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
  };

  // BRAND NEW SMART FUZZY SEARCH ALGORITHM
  const searchLinks = [
    { name: 'Dashboard Overview', path: '/dashboard', category: 'Overview', icon: SVGs.TrendingUp, keywords: 'home main stats' },
    { name: 'Add New Member', path: '/members', category: 'Members', icon: SVGs.UserPlus, keywords: 'create client new person' },
    { name: 'Member Directory', path: '/members', category: 'Members', icon: SVGs.Users, keywords: 'list clients people everyone' },
    { name: 'Membership Plans', path: '/plans', category: 'Members', icon: SVGs.Plus, keywords: 'pricing packages tiers' },
    { name: 'Front Desk QR Scanner', path: '/scanner', category: 'Members', icon: SVGs.QrCode, keywords: 'check-in checkin scan camera' },
    { name: 'Record Payment', path: '/finance', category: 'Finance', icon: SVGs.CreditCard, keywords: 'collect fee cash dues' },
    { name: 'Revenue Analytics', path: '/revenue', category: 'Finance', icon: SVGs.TrendingUp, keywords: 'money chart graphs profit' },
    { name: 'Attendance Logs', path: '/attendance-logs', category: 'Automation', icon: SVGs.MapPin, keywords: 'history past checkins' },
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
      <div className="dashboard-container">
        
        <div className="top-nav" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '15px', borderBottom: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #e2e8f0', marginBottom: '25px' }}>
          <div style={{ flex: 1 }}></div>
          <div style={{ flex: 2, display: 'flex', justifyContent: 'center' }}>
            <button onClick={() => setIsSearchOpen(true)} style={{ width: '100%', maxWidth: '350px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc', border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #cbd5e1', borderRadius: '100px', padding: '8px 16px', cursor: 'text', transition: 'all 0.2s ease', boxShadow: '0 2px 5px rgba(0,0,0,0.02)' }} onMouseOver={(e)=>e.currentTarget.style.background = isDark ? 'rgba(255,255,255,0.06)' : '#f1f5f9'} onMouseOut={(e)=>e.currentTarget.style.background = isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc'}>
              <div style={{ display: 'flex', alignItems: 'center', color: 'var(--text-secondary)' }}>
                <span style={{ marginRight: '10px', display: 'flex' }}>{SVGs.Search}</span>
                <span style={{ fontSize: '0.9rem' }}>Search Command Center...</span>
              </div>
              <div style={{ background: isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0', padding: '2px 8px', borderRadius: '12px', fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 'bold' }}>⌘K</div>
            </button>
          </div>
          <div style={{ flex: 1, display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '15px' }}>
            <div ref={notifRef} style={{ position: 'relative' }}>
              <button className="icon-btn glass-panel-soft" onClick={() => setIsNotifOpen(!isNotifOpen)} style={{ position: 'relative' }}>{SVGs.Bell}</button>
              {isNotifOpen && (
                <div style={{ position: 'absolute', top: 'calc(100% + 10px)', right: 0, width: '320px', background: isDark ? '#1e293b' : '#ffffff', border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #e2e8f0', borderRadius: '12px', boxShadow: '0 10px 25px rgba(0,0,0,0.15)', zIndex: 100, overflow: 'hidden', animation: 'slideDownFaded 0.2s ease-out' }}>
                  <div style={{ padding: '15px', borderBottom: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><strong style={{ color: 'var(--text-primary)' }}>Notifications</strong><span style={{ fontSize: '0.75rem', color: '#3498db', cursor: 'pointer', fontWeight: 'bold' }}>Mark all read</span></div>
                  <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>No new notifications</div>
                </div>
              )}
            </div>
            
            <div ref={profileRef} style={{ position: 'relative' }}>
              <div className="admin-profile-pill glass-panel-soft" onClick={() => setIsProfileOpen(!isProfileOpen)} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '12px', padding: '6px 15px 6px 6px', border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #e2e8f0' }}>
                <div className="avatar-placeholder" style={{ width: '36px', height: '36px', fontSize: '1.1rem', background: '#3498db', borderRadius: '50%', display: 'flex', alignItems:'center', justifyContent:'center', color: '#fff', border: isDark ? '2px solid #fff' : 'none' }}>{userName.charAt(0).toUpperCase()}</div>
                <span style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', transform: isProfileOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: '0.2s' }}>{SVGs.ChevronDown}</span>
              </div>
              {isProfileOpen && (
                <div style={{ position: 'absolute', top: 'calc(100% + 10px)', right: 0, width: '250px', background: isDark ? '#1e293b' : '#ffffff', border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #e2e8f0', borderRadius: '12px', boxShadow: '0 10px 25px rgba(0,0,0,0.15)', zIndex: 100, overflow: 'hidden', animation: 'slideDownFaded 0.2s ease-out' }}>
                  <div style={{ padding: '15px', borderBottom: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #f1f5f9', display: 'flex', alignItems: 'center', gap: '12px', background: isDark ? 'rgba(0,0,0,0.2)' : '#f8fafc' }}>
                    <div className="avatar-placeholder" style={{ width: '40px', height: '40px', fontSize: '1.2rem', background: '#3498db', borderRadius: '50%', display: 'flex', alignItems:'center', justifyContent:'center', color: '#fff' }}>{userName.charAt(0).toUpperCase()}</div>
                    <div style={{ overflow: 'hidden' }}>
                      <div style={{ fontWeight: 'bold', color: 'var(--text-primary)', fontSize: '0.95rem' }}>{userName}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textOverflow: 'ellipsis', overflow: 'hidden' }}>{rawEmail}</div>
                      <span style={{ display: 'inline-block', background: 'rgba(241, 196, 15, 0.1)', color: '#f1c40f', padding: '2px 6px', borderRadius: '4px', fontSize: '0.65rem', fontWeight: 'bold', marginTop: '4px', textTransform: 'uppercase' }}>{userRole}</span>
                    </div>
                  </div>
                  <div style={{ padding: '8px' }}>
                    <button style={{ width: '100%', textAlign: 'left', padding: '10px 12px', background: 'transparent', border: 'none', color: 'var(--text-primary)', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem', transition: '0.2s' }} onMouseOver={(e)=>e.currentTarget.style.background=isDark?'rgba(255,255,255,0.05)':'#f1f5f9'} onMouseOut={(e)=>e.currentTarget.style.background='transparent'}><span style={{color: 'var(--text-secondary)'}}>{SVGs.Settings}</span> Settings</button>
                    <button style={{ width: '100%', textAlign: 'left', padding: '10px 12px', background: 'transparent', border: 'none', color: 'var(--text-primary)', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem', transition: '0.2s', marginTop: '2px' }} onMouseOver={(e)=>e.currentTarget.style.background=isDark?'rgba(255,255,255,0.05)':'#f1f5f9'} onMouseOut={(e)=>e.currentTarget.style.background='transparent'}><span style={{color: 'var(--text-secondary)'}}>{SVGs.EditProfile}</span> Edit Profile</button>
                  </div>
                  <div style={{ padding: '8px', borderTop: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #f1f5f9' }}>
                    <button onClick={() => { localStorage.clear(); navigate('/login'); }} style={{ width: '100%', textAlign: 'left', padding: '10px 12px', background: 'transparent', border: 'none', color: '#e74c3c', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem', fontWeight: 'bold', transition: '0.2s' }} onMouseOver={(e)=>e.currentTarget.style.background='rgba(231, 76, 60, 0.1)'} onMouseOut={(e)=>e.currentTarget.style.background='transparent'}>{SVGs.LogOut} Logout</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* HEADER */}
        <div className="dashboard-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '30px' }}>
          <div>
            <h2>System <span>Access</span></h2>
            <p>Manage staff logins, passwords, and administrative permissions.</p>
          </div>
          <button className="btn-primary" onClick={handleOpenNew} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {SVGs.Shield} Grant New Access
          </button>
        </div>

        {/* MAIN DATA TABLE */}
        <div className="content-card glass-panel" style={{ padding: 0, minHeight: '60vh' }}>
          <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px', borderBottom: inputBorder }}>
            <h3 style={{ margin: 0 }}>Access Directory</h3>
            
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <div className="search-shell compact" style={{ width: '280px' }}>
                <span className="search-shell-icon">{SVGs.Search}</span>
                <input
                  type="text"
                  placeholder="Search staff accounts..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                <span className="search-shell-meta">FILTER</span>
              </div>
              <select value={filterRole} onChange={(e) => setFilterRole(e.target.value)} style={{ padding: '8px 15px', borderRadius: '8px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none', cursor: 'pointer' }}>
                <option value="All">All Roles</option>
                <option value="Admin">Admins</option>
                <option value="Manager">Managers</option>
                <option value="Front Desk">Front Desk</option>
                <option value="Trainer">Trainers</option>
              </select>
            </div>
          </div>

          <div className="table-responsive">
            {loading ? (
              <div style={{ padding: '80px 20px', textAlign: 'center' }}>
                <svg className="spin-icon" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#3498db" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: '15px' }}><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>
                <h3 style={{ margin: '0 0 5px 0', color: 'var(--text-primary)' }}>Loading Accounts...</h3>
              </div>
            ) : (
              <table className="saas-table">
                <thead>
                  <tr>
                    <th style={{ paddingLeft: '20px' }}>Staff Member</th>
                    <th>Assigned Role</th>
                    <th>Login Email</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right', paddingRight: '20px' }}>Manage Access</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStaff.length > 0 ? filteredStaff.map(member => (
                    <tr key={member.id} className="hover-row">
                      <td className="user-cell" style={{ paddingLeft: '20px' }}>
                        <div className="avatar-placeholder" style={{ width: '35px', height: '35px', background: isDark ? 'rgba(52,152,219,0.1)' : '#e0f2fe', color: '#3498db', border: '1px solid rgba(52,152,219,0.3)' }}>
                          {SVGs.User}
                        </div>
                        <div>
                          <strong className="bold-cell" style={{ display: 'block', color: 'var(--text-primary)' }}>{member.name}</strong>
                          <span className="muted-cell" style={{ fontSize: '0.75rem' }}>ID: UID-{String(member.id).padStart(3, '0')}</span>
                        </div>
                      </td>
                      <td>
                        <span className={`plan-badge ${member.role === 'Admin' ? 'premium' : member.role === 'Manager' ? 'standard' : 'basic'}`}>
                          {member.role}
                        </span>
                      </td>
                      <td><strong style={{ color: 'var(--text-primary)' }}>{member.email}</strong></td>
                      <td>
                        <span className={`status-badge ${member.status === 'Active' ? 'paid' : 'pending'}`}>
                          ● {member.status}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right', paddingRight: '20px' }}>
                        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                          <button className="icon-btn-small" onClick={() => handleEdit(member)} title="Edit Role/Password" style={{ color: '#3498db', background: 'transparent', border: 'none', cursor: 'pointer' }}>{SVGs.Edit}</button>
                          <button className="icon-btn-small" onClick={() => handleDeleteClick(member)} title="Revoke Access" style={{ color: '#e74c3c', background: 'transparent', border: 'none', cursor: 'pointer' }}>{SVGs.Trash}</button>
                        </div>
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan="5" style={{ textAlign: 'center', padding: '60px 20px' }}>
                        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--text-secondary)', marginBottom: '15px' }}><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                        <h3 style={{ margin: '0 0 5px 0', color: 'var(--text-primary)' }}>No Accounts Found</h3>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* =========================================
          ROLE & PASSWORD MANAGEMENT MODAL
      ========================================= */}
      {isModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundColor: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(5px)', zIndex: 999998, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <div className="fade-in" style={{ width: '100%', maxWidth: '450px', padding: '35px', position: 'relative', borderRadius: '24px', background: isDark ? '#1e293b' : '#ffffff', boxShadow: '0 25px 50px rgba(0,0,0,0.5)', border: inputBorder }}>
            <button onClick={() => setIsModalOpen(false)} style={{ position: 'absolute', top: '25px', right: '25px', background: isDark ? 'rgba(255,255,255,0.05)' : '#f1f5f9', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', justifyContent: 'center', alignItems: 'center', transition: '0.2s' }} onMouseOver={(e)=>e.currentTarget.style.background='#e74c3c'} onMouseOut={(e)=>e.currentTarget.style.background=isDark?'rgba(255,255,255,0.05)':'#f1f5f9'}>{SVGs.Close}</button>
            
            <h3 style={{ margin: '0 0 25px 0', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ color: '#3498db', display: 'flex' }}>{SVGs.Shield}</span> {isEditing ? 'Modify Access' : 'Grant New Access'}
            </h3>
            
            <form onSubmit={handleSubmitStaff} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: 'bold' }}>Staff Full Name</label>
                <input type="text" name="name" required value={formData.name} onChange={handleInputChange} inputMode="text" autoComplete="name" style={{ width: '100%', padding: '12px 15px', borderRadius: '12px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none' }} />
                <InlineFieldError message={fieldErrors.name} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: 'bold' }}>System Role</label>
                  <select name="role" value={formData.role} onChange={handleInputChange} style={{ width: '100%', padding: '12px 15px', borderRadius: '12px', border: '2px solid #3498db', background: inputBg, color: 'var(--text-primary)', outline: 'none', fontWeight: 'bold', cursor: 'pointer' }}>
                    <option value="Admin" style={{color: 'black'}}>Admin (Full)</option>
                    <option value="Manager" style={{color: 'black'}}>Manager</option>
                    <option value="Front Desk" style={{color: 'black'}}>Front Desk</option>
                    <option value="Trainer" style={{color: 'black'}}>Trainer (App Only)</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: 'bold' }}>Status</label>
                  <select name="status" value={formData.status} onChange={handleInputChange} style={{ width: '100%', padding: '12px 15px', borderRadius: '12px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none', cursor: 'pointer' }}>
                    <option value="Active" style={{color: 'black'}}>Active</option>
                    <option value="Suspended" style={{color: 'black'}}>Suspended</option>
                  </select>
                </div>
              </div>

              <hr style={{ border: 'none', borderTop: inputBorder, margin: '10px 0' }} />

              {/* SECURITY SECTION */}
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: 'bold' }}>Login Email</label>
                <input type="email" name="email" required value={formData.email} onChange={handleInputChange} placeholder="staff@nexus.com" inputMode="email" autoComplete="email" style={{ width: '100%', padding: '12px 15px', borderRadius: '12px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none' }} />
                <InlineFieldError message={fieldErrors.email} />
              </div>

              <div style={{ background: isDark ? 'rgba(52, 152, 219, 0.05)' : '#f0f9ff', padding: '15px', borderRadius: '12px', border: '1px solid rgba(52, 152, 219, 0.3)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <label style={{ fontSize: '0.85rem', color: 'var(--text-primary)', fontWeight: 'bold' }}>System Password</label>
                  <button type="button" onClick={generatePassword} style={{ background: '#3498db', color: '#fff', border: 'none', padding: '5px 10px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}>
                    {SVGs.Key} Generate Safe
                  </button>
                </div>
                <input 
                  type={showPassword ? "text" : "password"} 
                  name="password" 
                  value={formData.password} 
                  onChange={handleInputChange} 
                  placeholder={isEditing ? "Leave blank to keep old password" : "Type or generate password"} 
                  style={{ width: '100%', padding: '12px 15px', borderRadius: '8px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none', fontFamily: 'monospace', letterSpacing: showPassword ? '1px' : 'normal' }} 
                />
              </div>

              <button type="submit" className="btn-primary" disabled={isSubmitting} style={{ marginTop: '10px', padding: '15px', width: '100%', borderRadius: '12px', fontSize: '1rem', fontWeight: 'bold' }}>
                {isSubmitting ? 'Processing...' : (isEditing ? 'Save Changes' : 'Authorize Account')}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* =========================================
          REVOKE ACCESS / DELETE MODAL
      ========================================= */}
      {isDeleteModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundColor: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(5px)', zIndex: 999999, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <div className="fade-in" style={{ width: '100%', maxWidth: '400px', padding: '30px', position: 'relative', borderRadius: '24px', background: isDark ? '#1e293b' : '#ffffff', border: inputBorder, textAlign: 'center' }}>
            <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: isDark ? 'rgba(231,76,60,0.1)' : '#fdf2f2', border: '1px solid rgba(231,76,60,0.3)', color: '#e74c3c', display: 'flex', justifyContent: 'center', alignItems: 'center', margin: '0 auto 20px auto' }}>
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            </div>
            <h3 style={{ margin: '0 0 10px 0', color: 'var(--text-primary)', fontSize: '1.4rem' }}>Revoke System Access?</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginBottom: '25px', lineHeight: '1.5' }}>
              This will permanently delete <strong>{staffToDelete?.name}</strong>'s account and revoke their login credentials.
            </p>
            <div style={{ display: 'flex', gap: '15px' }}>
              <button onClick={() => setIsDeleteModalOpen(false)} style={{ flex: 1, padding: '12px', background: 'transparent', border: inputBorder, color: 'var(--text-primary)', borderRadius: '12px', fontWeight: 'bold', cursor: 'pointer' }}>Cancel</button>
              <button onClick={confirmDelete} style={{ flex: 1, padding: '12px', background: '#e74c3c', border: 'none', color: '#fff', borderRadius: '12px', fontWeight: 'bold', cursor: 'pointer' }}>Revoke Access</button>
            </div>
          </div>
        </div>
      )}

      {/*  COMMAND PALETTE MODAL */}
      {isSearchOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 99999, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(5px)', display: 'flex', justifyContent: 'center', paddingTop: '10vh' }} onClick={() => setIsSearchOpen(false)}>
          <div style={{ width: '100%', maxWidth: '650px', maxHeight: '70vh', background: isDark ? '#1e293b' : '#ffffff', borderRadius: '20px', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)', border: inputBorder, overflow: 'hidden', animation: 'slideDownFaded 0.2s ease-out', display: 'flex', flexDirection: 'column' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', padding: '20px 25px', borderBottom: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #f1f5f9' }}>
              <span style={{ color: '#3498db', marginRight: '15px', display: 'flex' }}>{SVGs.Search}</span>
              <input ref={searchInputRef} type="text" placeholder="Search functions, pages, or settings..." value={globalSearchQuery} onChange={(e) => setGlobalSearchQuery(e.target.value)} style={{ width: '100%', background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: '1.15rem' }} />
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
                  <div style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '1px', padding: '0 10px 10px 10px' }}>Search Results</div>
                  {filteredLinks.map((link, index) => (
                    <button key={index} onClick={() => { setIsSearchOpen(false); navigate(link.path); }} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 15px', background: 'transparent', border: 'none', width: '100%', textAlign: 'left', borderRadius: '12px', cursor: 'pointer', color: 'var(--text-primary)', transition: '0.15s' }} onMouseOver={(e)=>e.currentTarget.style.background=isDark?'rgba(255,255,255,0.05)':'#f8fafc'} onMouseOut={(e)=>e.currentTarget.style.background='transparent'}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                        <div style={{ color: 'var(--text-secondary)', display: 'flex', opacity: 0.8 }}>{link.icon}</div>
                        <span style={{ fontWeight: '600', fontSize: '0.95rem' }}>{link.name}</span>
                      </div>
                      <span style={{ fontSize: '0.7rem', background: isDark ? 'rgba(255,255,255,0.05)' : '#e2e8f0', color: 'var(--text-secondary)', padding: '4px 10px', borderRadius: '20px', fontWeight: 'bold', letterSpacing: '0.5px' }}>{link.category}</span>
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

export default Staff;
