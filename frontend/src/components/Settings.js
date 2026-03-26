import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from "react-router-dom";
import AdminTopBar from './AdminTopBar';
import Sidebar from './Sidebar';
import api from '../services/api';
import InlineFieldError from "./InlineFieldError";
import { isValidEmail } from "../utils/formValidation";
import '../styles/Dashboard.css';

const Settings = () => {
  const [theme, setTheme] = useState(localStorage.getItem('gymTheme') || 'light');
  const isDark = theme === 'dark';
  const navigate = useNavigate();

  //  COMMAND PALETTE & NOTIFICATIONS STATE
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  
  const searchInputRef = useRef(null);

  const rawEmail = localStorage.getItem('userEmail') || 'admin@gymnexus.com';
  const userName = rawEmail.split('@')[0];
  const userRole = localStorage.getItem('userRole') || 'ADMIN';

  // --- SETTINGS STATE ---
  const [activeTab, setActiveTab] = useState('general');
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isRazorpayModalOpen, setIsRazorpayModalOpen] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  // Ready for backend integration
  const [formData, setFormData] = useState({
    gymName: '', gymType: 'General Fitness', contactEmail: '', phone: '', address: '',
    gstNumber: '', taxRate: 18, currency: 'INR (₹)', invoicePrefix: 'NEXUS-', invoiceFooter: ''
  });

  useEffect(() => {
    document.title = "Global Settings — NEXUS";
    const handleThemeUpdate = () => setTheme(localStorage.getItem('gymTheme') || 'light');
    window.addEventListener('themeChanged', handleThemeUpdate);
    return () => {
      window.removeEventListener('themeChanged', handleThemeUpdate);
    };
  }, []);

  // COMMAND PALETTE KEYBOARD SHORTCUT
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); setIsSearchOpen(true); }
      if (e.key === 'Escape') { setIsSearchOpen(false); }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => { if (isSearchOpen) setTimeout(() => searchInputRef.current?.focus(), 50); }, [isSearchOpen]);

  // FETCH REAL DATA (SaaS Level)
  const fetchSettings = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/settings').catch(() => ({ 
        data: {
          gymName: 'GymNexus Pro', gymType: 'General Fitness', contactEmail: 'admin@gymnexus.com', phone: '+91 98765-43210', address: '123 Fitness Street, Sri Ganganagar, RJ, India',
          gstNumber: '08AABCU9603R1ZM', taxRate: 18, currency: 'INR (₹)', invoicePrefix: 'NEXUS-', invoiceFooter: 'Thank you for your business. Please contact us for any payment queries.'
        } 
      }));
      setFormData(res.data);
    } catch (error) {
      console.error("Error fetching settings:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchSettings(); }, [fetchSettings]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    if (!isValidEmail(formData.contactEmail)) {
      setFieldErrors({ contactEmail: "Please enter a valid contact email address." });
      alert("Please enter a valid contact email address.");
      setIsSaving(false);
      return;
    }
    setFieldErrors({});
    try {
      await api.put('/settings', formData);
      alert("Settings saved successfully!");
      if(e.target.name?.value) {
          localStorage.setItem('gymName', formData.gymName);
          window.dispatchEvent(new Event('gymNameChanged'));
      }
    } catch (error) {
      console.warn("Backend endpoint /settings not found yet. State updated locally.");
      alert("Settings updated locally (Backend not connected yet).");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDangerAction = async (actionType) => {
    const messages = {
      archive: "Are you sure you want to archive all inactive members? This will clean up your active directory.",
      reset: "WARNING: This will force ALL members to create a new password on their next login.",
      wipe: "CRITICAL WARNING: This will permanently delete ALL attendance check-in logs prior to today. This cannot be undone."
    };

    if (window.confirm(messages[actionType])) {
      try {
        await api.post(`/admin/danger/${actionType}`);
        alert(`Action '${actionType}' executed successfully.`);
      } catch (error) {
        alert("Failed to execute danger action. Ensure backend is configured to accept this request.");
      }
    }
  };

  // SVGs
  const SVGs = {
    Search: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>,
    Bell: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>,
    ChevronDown: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>,
    Settings: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>,
    EditProfile: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>,
    LogOut: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>,
    Building: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="2" width="16" height="20" rx="2" ry="2"></rect><line x1="9" y1="22" x2="9" y2="22"></line><line x1="15" y1="22" x2="15" y2="22"></line><line x1="9" y1="6" x2="9" y2="6"></line><line x1="15" y1="6" x2="15" y2="6"></line><line x1="9" y1="10" x2="9" y2="10"></line><line x1="15" y1="10" x2="15" y2="10"></line><line x1="9" y1="14" x2="9" y2="14"></line><line x1="15" y1="14" x2="15" y2="14"></line><line x1="9" y1="18" x2="9" y2="18"></line><line x1="15" y1="18" x2="15" y2="18"></line></svg>,
    CreditCard: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect><line x1="1" y1="10" x2="23" y2="10"></line></svg>,
    Plug: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22v-5"></path><path d="M9 8V2"></path><path d="M15 8V2"></path><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"></path></svg>,
    Database: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"></ellipse><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"></path><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path></svg>,
    UploadCloud: <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 16 12 12 8 16"></polyline><line x1="12" y1="12" x2="12" y2="21"></line><path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3"></path><polyline points="16 16 12 12 8 16"></polyline></svg>,
    TrendingUp: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline><polyline points="17 6 23 6 23 12"></polyline></svg>,
    UserPlus: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>,
    Users: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>,
    QrCode: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>,
    AlertTriangle: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
  };

  const tabs = [
    { id: 'general', label: 'Gym Details', icon: SVGs.Building },
    { id: 'billing', label: 'Billing & Tax', icon: SVGs.CreditCard },
    { id: 'integrations', label: 'Integrations', icon: SVGs.Plug },
    { id: 'data', label: 'Data & Security', icon: SVGs.Database }
  ];

  const inputBg = isDark ? 'rgba(0,0,0,0.2)' : '#ffffff';
  const inputBorder = isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #cbd5e1';

  const searchLinks = [
    { name: 'Dashboard Overview', path: '/dashboard', category: 'Overview', icon: SVGs.TrendingUp, keywords: 'home main stats' },
    { name: 'Add New Member', path: '/members', category: 'Members', icon: SVGs.UserPlus, keywords: 'create client new person' },
    { name: 'Member Directory', path: '/members', category: 'Members', icon: SVGs.Users, keywords: 'list clients people everyone' },
    { name: 'Membership Plans', path: '/plans', category: 'Members', icon: SVGs.Building, keywords: 'pricing packages tiers' },
    { name: 'Front Desk QR Scanner', path: '/scanner', category: 'Members', icon: SVGs.QrCode, keywords: 'check-in checkin scan camera' },
    { name: 'Record Payment', path: '/finance', category: 'Finance', icon: SVGs.CreditCard, keywords: 'collect fee cash dues' },
    { name: 'System Alerts', path: '/alerts', category: 'Automation', icon: SVGs.Bell, notifications: 'logs errors issues' },
    { name: 'Coaches Management', path: '/coaches', category: 'Operations', icon: SVGs.Users, keywords: 'staff trainers employees' },
    { name: 'Inventory Hub', path: '/inventory', category: 'Operations', icon: SVGs.Database, keywords: 'stock assets equipment whey' },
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
          notificationMessage="System settings are up to date."
        />

        {/* HEADER */}
        <div className="dashboard-header" style={{ marginBottom: '30px' }}>
          <h2>Global <span>Settings</span></h2>
          <p>Configure your gym's master settings, billing, and integrations.</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '250px 1fr', gap: '30px', alignItems: 'start' }}>
          
          {/* LEFT SIDEBAR MENU */}
          <div className="content-card glass-panel" style={{ padding: '15px', position: 'sticky', top: '20px' }}>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '5px' }}>
              {tabs.map(tab => (
                <li key={tab.id}>
                  <button 
                    onClick={() => setActiveTab(tab.id)}
                    style={{ 
                      width: '100%', textAlign: 'left', padding: '12px 15px', borderRadius: '8px', border: 'none', cursor: 'pointer',
                      display: 'flex', alignItems: 'center', gap: '12px', fontSize: '0.9rem', fontWeight: 'bold', transition: '0.2s',
                      background: activeTab === tab.id ? (isDark ? 'rgba(241,196,15,0.1)' : '#f1c40f') : 'transparent',
                      color: activeTab === tab.id ? (isDark ? '#f1c40f' : '#1a1a40') : 'var(--text-secondary)'
                    }}
                  >
                    {tab.icon} {tab.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* RIGHT CONTENT AREA */}
          <div className="content-card glass-panel" style={{ padding: '30px', minHeight: '60vh' }}>
            {loading ? (
              <div style={{ textAlign: 'center', padding: '40px' }}><h3 style={{ color: 'var(--text-primary)' }}>Loading Settings...</h3></div>
            ) : (
              <form onSubmit={handleSave}>
                
                {/* ================= GENERAL TAB ================= */}
                {activeTab === 'general' && (
                  <div className="fade-in">
                    <h3 style={{ margin: '0 0 25px 0', color: 'var(--text-primary)', borderBottom: inputBorder, paddingBottom: '15px' }}>Gym Identity</h3>
                    
                    <div style={{ marginBottom: '25px' }}>
                      <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: 'bold' }}>Business Logo</label>
                      <div style={{ 
                        width: '100%', height: '160px', borderRadius: '12px', background: isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc', 
                        border: `2px dashed ${isDark ? 'rgba(255,255,255,0.2)' : '#cbd5e1'}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', 
                        color: 'var(--text-secondary)', cursor: 'pointer', transition: '0.3s'
                      }} onMouseOver={(e) => e.currentTarget.style.borderColor = '#f1c40f'} onMouseOut={(e) => e.currentTarget.style.borderColor = isDark ? 'rgba(255,255,255,0.2)' : '#cbd5e1'}>
                        <div style={{ marginBottom: '10px', opacity: 0.7 }}>{SVGs.UploadCloud}</div>
                        <span style={{ fontWeight: 'bold', color: 'var(--text-primary)' }}>Click or drag to upload</span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Recommended: 512x512px (PNG, transparent background)</span>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: 'bold' }}>Business Name</label>
                        <input type="text" name="gymName" value={formData.gymName} onChange={handleInputChange} style={{ width: '100%', padding: '14px', borderRadius: '10px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none' }} />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: 'bold' }}>Gym Type</label>
                        <select name="gymType" value={formData.gymType} onChange={handleInputChange} style={{ width: '100%', padding: '14px', borderRadius: '10px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none' }}>
                          <option style={{color:'black'}}>General Fitness</option>
                          <option style={{color:'black'}}>CrossFit Box</option>
                          <option style={{color:'black'}}>Yoga Studio</option>
                          <option style={{color:'black'}}>Martial Arts</option>
                        </select>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: 'bold' }}>Contact Email</label>
                        <input type="email" name="contactEmail" value={formData.contactEmail} onChange={handleInputChange} inputMode="email" autoComplete="email" style={{ width: '100%', padding: '14px', borderRadius: '10px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none' }} />
                        <InlineFieldError message={fieldErrors.contactEmail} />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: 'bold' }}>Phone Number</label>
                        <input type="text" name="phone" value={formData.phone} onChange={handleInputChange} inputMode="tel" autoComplete="tel" style={{ width: '100%', padding: '14px', borderRadius: '10px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none' }} />
                        <InlineFieldError message={fieldErrors.phone} />
                      </div>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: 'bold' }}>Physical Address</label>
                      <textarea name="address" value={formData.address} onChange={handleInputChange} rows="3" style={{ width: '100%', padding: '14px', borderRadius: '10px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none', resize: 'vertical' }}></textarea>
                    </div>

                    <button type="submit" className="btn-primary" disabled={isSaving} style={{ padding: '12px 25px', borderRadius: '10px', fontWeight: 'bold', marginTop: '20px' }}>
                      {isSaving ? 'Saving...' : 'SAVE CHANGES'}
                    </button>
                  </div>
                )}

                {/* ================= BILLING & TAX ================= */}
                {activeTab === 'billing' && (
                  <div className="fade-in">
                    <h3 style={{ margin: '0 0 25px 0', color: 'var(--text-primary)', borderBottom: inputBorder, paddingBottom: '15px' }}>Billing Configuration</h3>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '20px', marginBottom: '20px' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: 'bold' }}>GST / Tax Number</label>
                        <input type="text" name="gstNumber" placeholder="e.g. 08AABCU9603R1ZM" value={formData.gstNumber} onChange={handleInputChange} style={{ width: '100%', padding: '14px', borderRadius: '10px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none', textTransform: 'uppercase' }} />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: 'bold' }}>Default Tax Rate (%)</label>
                        <input type="number" name="taxRate" value={formData.taxRate} onChange={handleInputChange} style={{ width: '100%', padding: '14px', borderRadius: '10px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none' }} />
                        <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '6px' }}>* Applied to all new invoices automatically.</span>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '20px', marginBottom: '20px' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: 'bold' }}>Currency</label>
                        <select name="currency" value={formData.currency} onChange={handleInputChange} style={{ width: '100%', padding: '14px', borderRadius: '10px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none' }}>
                          <option style={{color:'black'}}>INR (₹)</option>
                          <option style={{color:'black'}}>USD ($)</option>
                          <option style={{color:'black'}}>EUR (€)</option>
                        </select>
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: 'bold' }}>Invoice Prefix</label>
                        <input type="text" name="invoicePrefix" value={formData.invoicePrefix} onChange={handleInputChange} style={{ width: '100%', padding: '14px', borderRadius: '10px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none' }} />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: 'bold' }}>Payment Due Days</label>
                        <input type="number" defaultValue="7" readOnly style={{ width: '100%', padding: '14px', borderRadius: '10px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none' }} />
                      </div>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: 'bold' }}>Invoice Footer Note</label>
                      <textarea name="invoiceFooter" value={formData.invoiceFooter} onChange={handleInputChange} rows="2" style={{ width: '100%', padding: '14px', borderRadius: '10px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none', resize: 'vertical' }}></textarea>
                    </div>

                    <button type="submit" className="btn-primary" disabled={isSaving} style={{ padding: '12px 25px', borderRadius: '10px', fontWeight: 'bold', marginTop: '20px' }}>
                      {isSaving ? 'Saving...' : 'SAVE BILLING DETAILS'}
                    </button>
                  </div>
                )}

                {/* ================= INTEGRATIONS ================= */}
                {activeTab === 'integrations' && (
                  <div className="fade-in">
                    <h3 style={{ margin: '0 0 25px 0', color: 'var(--text-primary)', borderBottom: inputBorder, paddingBottom: '15px' }}>Connected Apps</h3>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                      
                      {/* Razorpay */}
                      <div style={{ padding: '20px', border: inputBorder, borderRadius: '12px', background: isDark ? 'rgba(255,255,255,0.02)' : '#ffffff' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{ width: '36px', height: '36px', background: '#e0f2fe', color: '#0284c7', borderRadius: '8px', display: 'flex', justifyContent: 'center', alignItems: 'center', fontWeight: 'bold', fontSize: '1.2rem' }}>₹</div>
                            <strong style={{ color: 'var(--text-primary)', fontSize: '1.1rem' }}>Razorpay</strong>
                          </div>
                          <span style={{ fontSize: '0.7rem', padding: '4px 8px', borderRadius: '4px', background: 'rgba(46,204,113,0.1)', color: '#2ecc71', fontWeight: 'bold' }}>● Connected</span>
                        </div>
                        <p style={{ margin: '0 0 15px 0', fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>Process UPI, credit cards, and subscriptions automatically.</p>
                        <button type="button" onClick={() => setIsRazorpayModalOpen(true)} style={{ background: 'transparent', border: inputBorder, padding: '8px 15px', borderRadius: '6px', color: 'var(--text-primary)', fontSize: '0.8rem', fontWeight: 'bold', cursor: 'pointer' }}>Configure API Keys</button>
                      </div>

                      {/* SendGrid */}
                      <div style={{ padding: '20px', border: inputBorder, borderRadius: '12px', background: isDark ? 'rgba(255,255,255,0.02)' : '#ffffff' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{ width: '36px', height: '36px', background: '#fef3c7', color: '#d97706', borderRadius: '8px', display: 'flex', justifyContent: 'center', alignItems: 'center', fontWeight: 'bold', fontSize: '1.2rem' }}>S</div>
                            <strong style={{ color: 'var(--text-primary)', fontSize: '1.1rem' }}>SendGrid</strong>
                          </div>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 'bold' }}>○ Disconnected</span>
                        </div>
                        <p style={{ margin: '0 0 15px 0', fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>Send automated email receipts and expiry reminders.</p>
                        <button type="button" className="btn-primary" style={{ padding: '8px 15px', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 'bold' }}>CONNECT APP</button>
                      </div>

                      {/* WhatsApp API */}
                      <div style={{ padding: '20px', border: inputBorder, borderRadius: '12px', background: isDark ? 'rgba(255,255,255,0.02)' : '#ffffff' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{ width: '36px', height: '36px', background: '#dcfce7', color: '#16a34a', borderRadius: '8px', display: 'flex', justifyContent: 'center', alignItems: 'center', fontWeight: 'bold', fontSize: '1.2rem' }}>W</div>
                            <strong style={{ color: 'var(--text-primary)', fontSize: '1.1rem' }}>WhatsApp API</strong>
                          </div>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 'bold' }}>○ Disconnected</span>
                        </div>
                        <p style={{ margin: '0 0 15px 0', fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>Automate WhatsApp messages for attendance and alerts.</p>
                        <button type="button" className="btn-primary" style={{ padding: '8px 15px', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 'bold' }}>CONNECT APP</button>
                      </div>

                      {/* Twilio SMS */}
                      <div style={{ padding: '20px', border: inputBorder, borderRadius: '12px', background: isDark ? 'rgba(255,255,255,0.02)' : '#ffffff' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{ width: '36px', height: '36px', background: '#ffe4e6', color: '#e11d48', borderRadius: '8px', display: 'flex', justifyContent: 'center', alignItems: 'center', fontWeight: 'bold', fontSize: '1.2rem' }}>T</div>
                            <strong style={{ color: 'var(--text-primary)', fontSize: '1.1rem' }}>Twilio SMS</strong>
                          </div>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 'bold' }}>○ Disconnected</span>
                        </div>
                        <p style={{ margin: '0 0 15px 0', fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>Fallback standard text messages for critical gym alerts.</p>
                        <button type="button" className="btn-primary" style={{ padding: '8px 15px', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 'bold' }}>CONNECT APP</button>
                      </div>

                    </div>
                  </div>
                )}

                {/* ================= DATA & SECURITY ================= */}
                {activeTab === 'data' && (
                  <div className="fade-in">
                    <h3 style={{ margin: '0 0 25px 0', color: 'var(--text-primary)', borderBottom: inputBorder, paddingBottom: '15px' }}>Data Management</h3>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', marginBottom: '40px' }}>
                      <div style={{ padding: '20px', border: inputBorder, borderRadius: '12px', background: isDark ? 'rgba(255,255,255,0.02)' : '#ffffff', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                        <div>
                          <strong style={{ color: 'var(--text-primary)', display: 'block', marginBottom: '8px' }}>Export Members</strong>
                          <p style={{ margin: '0 0 15px 0', fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>Download a complete CSV of all active and inactive members.</p>
                        </div>
                        <button type="button" style={{ width: '100%', background: 'rgba(46,204,113,0.1)', color: '#2ecc71', border: '1px solid rgba(46,204,113,0.3)', padding: '8px', borderRadius: '6px', fontWeight: 'bold', fontSize: '0.85rem', cursor: 'pointer' }}>Download CSV</button>
                      </div>

                      <div style={{ padding: '20px', border: inputBorder, borderRadius: '12px', background: isDark ? 'rgba(255,255,255,0.02)' : '#ffffff', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                        <div>
                          <strong style={{ color: 'var(--text-primary)', display: 'block', marginBottom: '8px' }}>Export Payments</strong>
                          <p style={{ margin: '0 0 15px 0', fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>Generate a ledger CSV for accounting software integration.</p>
                        </div>
                        <button type="button" style={{ width: '100%', background: 'rgba(241,196,15,0.1)', color: '#d4ac0d', border: '1px solid rgba(241,196,15,0.3)', padding: '8px', borderRadius: '6px', fontWeight: 'bold', fontSize: '0.85rem', cursor: 'pointer' }}>Download CSV</button>
                      </div>

                      <div style={{ padding: '20px', border: inputBorder, borderRadius: '12px', background: isDark ? 'rgba(255,255,255,0.02)' : '#ffffff', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                        <div>
                          <strong style={{ color: 'var(--text-primary)', display: 'block', marginBottom: '8px' }}>Database Backup</strong>
                          <p style={{ margin: '0 0 15px 0', fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>Generate a full SQL snapshot of your gym's data structure.</p>
                        </div>
                        <button type="button" style={{ width: '100%', background: 'rgba(52,152,219,0.1)', color: '#3498db', border: '1px solid rgba(52,152,219,0.3)', padding: '8px', borderRadius: '6px', fontWeight: 'bold', fontSize: '0.85rem', cursor: 'pointer' }}>Request Backup</button>
                      </div>
                    </div>

                    {/* DANGER ZONE */}
                    <div style={{ border: '2px solid rgba(231,76,60,0.3)', borderRadius: '12px', padding: '25px', background: isDark ? 'rgba(231,76,60,0.05)' : '#fff5f5' }}>
                      <h3 style={{ margin: '0 0 10px 0', color: '#e74c3c', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        {SVGs.AlertTriangle} Danger Zone
                      </h3>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '25px' }}>
                        Irreversible actions. Please be absolutely sure before proceeding with any of the actions below.
                      </p>
                      
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid rgba(231,76,60,0.2)', paddingTop: '15px' }}>
                          <div>
                            <strong style={{ color: 'var(--text-primary)', display: 'block', fontSize: '0.95rem' }}>Archive All Inactive Members</strong>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Move all members with expired plans to the archive vault.</span>
                          </div>
                          <button type="button" onClick={() => handleDangerAction('archive')} style={{ background: 'transparent', border: '1px solid #e74c3c', color: '#e74c3c', padding: '6px 15px', borderRadius: '6px', fontWeight: 'bold', fontSize: '0.8rem', cursor: 'pointer' }}>Archive All</button>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid rgba(231,76,60,0.2)', paddingTop: '15px' }}>
                          <div>
                            <strong style={{ color: 'var(--text-primary)', display: 'block', fontSize: '0.95rem' }}>Reset Member Passwords</strong>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Force all gym members to create a new password on next login.</span>
                          </div>
                          <button type="button" onClick={() => handleDangerAction('reset')} style={{ background: 'transparent', border: '1px solid #e74c3c', color: '#e74c3c', padding: '6px 15px', borderRadius: '6px', fontWeight: 'bold', fontSize: '0.8rem', cursor: 'pointer' }}>Force Reset</button>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid rgba(231,76,60,0.2)', paddingTop: '15px' }}>
                          <div>
                            <strong style={{ color: 'var(--text-primary)', display: 'block', fontSize: '0.95rem' }}>Wipe All Attendance Data</strong>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Deletes all scanner check-in logs prior to today.</span>
                          </div>
                          <button type="button" onClick={() => handleDangerAction('wipe')} style={{ background: '#e74c3c', color: '#fff', border: 'none', padding: '6px 15px', borderRadius: '6px', fontWeight: 'bold', fontSize: '0.8rem', cursor: 'pointer' }}>Wipe Data</button>
                        </div>
                      </div>
                    </div>

                  </div>
                )}
                
              </form>
            )}
          </div>
        </div>
      </div>

      {/* =================  RAZORPAY API MODAL ================= */}
      {isRazorpayModalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000 }}>
          <div className="glass-panel fade-in" style={{ width: '450px', padding: '30px', background: isDark ? '#1a1a40' : '#ffffff', border: inputBorder, borderRadius: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
              <h3 style={{ border: 'none', margin: 0, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '28px', height: '28px', background: '#3498db', color: '#fff', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem', fontWeight: 'bold' }}>₹</div>
                Razorpay API Keys
              </h3>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '25px', lineHeight: '1.4' }}>Enter your production keys below. This enables automatic payment collection for membership plans.</p>
            
            <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: 'bold' }}>Key ID</label>
            <input type="text" placeholder="rzp_live_xxxxxxxxxxxxxx" className="date-select glass-panel-soft" style={{ width: '100%', padding: '12px', marginBottom: '20px', background: inputBg, color: 'var(--text-primary)', border: inputBorder, outline: 'none' }} />

            <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: 'bold' }}>Key Secret</label>
            <input type="password" placeholder="••••••••••••••••••••••••" className="date-select glass-panel-soft" style={{ width: '100%', padding: '12px', marginBottom: '30px', background: inputBg, color: 'var(--text-primary)', border: inputBorder, outline: 'none' }} />

            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={() => setIsRazorpayModalOpen(false)} style={{ flex: 1, background: 'transparent', border: '1px solid var(--text-secondary)', color: 'var(--text-primary)', padding: '12px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>Cancel</button>
              <button className="btn-primary" onClick={() => setIsRazorpayModalOpen(false)} style={{ flex: 2, background: '#3498db', padding: '12px', borderRadius: '8px', border: 'none', color: '#fff', fontWeight: 'bold', cursor: 'pointer' }}>Save API Keys</button>
            </div>
          </div>
        </div>
      )}

      {isSearchOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 99999, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(5px)', display: 'flex', justifyContent: 'center', paddingTop: '10vh' }} onClick={() => setIsSearchOpen(false)}>
          <div style={{ width: '100%', maxWidth: '650px', maxHeight: '70vh', background: isDark ? '#1e293b' : '#ffffff', borderRadius: '20px', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)', border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #e2e8f0', overflow: 'hidden', animation: 'slideDownFaded 0.2s ease-out', display: 'flex', flexDirection: 'column' }} onClick={(e) => e.stopPropagation()}>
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
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {filteredLinks.map((link) => (
                    <button
                      key={link.path + link.name}
                      onClick={() => {
                        navigate(link.path);
                        setIsSearchOpen(false);
                      }}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        background: 'transparent',
                        border: 'none',
                        borderRadius: '12px',
                        padding: '14px 16px',
                        cursor: 'pointer',
                        color: 'var(--text-primary)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}
                    >
                      <div>
                        <strong style={{ display: 'block', marginBottom: '4px' }}>{link.name}</strong>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{link.category}</span>
                      </div>
                      <span style={{ color: '#3498db', fontSize: '0.8rem', fontWeight: 'bold' }}>Open</span>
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

export default Settings;
