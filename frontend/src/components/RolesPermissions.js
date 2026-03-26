import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from "react-router-dom";
import Sidebar from './Sidebar';
import api from '../services/api';
import '../styles/Dashboard.css';

const RolesPermissions = () => {
  const [theme, setTheme] = useState(localStorage.getItem('gymTheme') || 'light');
  const isDark = theme === 'dark';
  const navigate = useNavigate();

  // COMMAND PALETTE & NOTIFICATIONS STATE
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  
  const searchInputRef = useRef(null);
  const profileRef = useRef(null);
  const notifRef = useRef(null);

  const rawEmail = localStorage.getItem('userEmail') || 'admin@gymnexus.com';
  const userName = rawEmail.split('@')[0];

  // --- UI STATE ---
  const [isSavingMatrix, setIsSavingMatrix] = useState(false);

  // --- MATRIX STATE ---
  const [matrixRoles, setMatrixRoles] = useState([
    { id: 1, name: 'MANAGER', color: '#3498db', access: ['View Revenue', 'Add Members', 'View Logs', 'Create Plans'] },
    { id: 2, name: 'FRONT DESK', color: '#e67e22', access: ['Add Members', 'View Logs', 'Manual Check-in'] },
    { id: 3, name: 'TRAINER', color: '#2ecc71', access: ['View Logs', 'Manual Check-in'] }
  ]);

  // Theme & Click Outside Sync
  useEffect(() => {
    document.title = "Roles & Permissions — NEXUS";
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

  // Fetch the saved matrix from the database
  const fetchPermissions = useCallback(async () => {
    try {
      const response = await api.get('/permissions');
      if (response.data && response.data.length > 0) {
        setMatrixRoles(prevRoles => prevRoles.map(role => {
          const dbRole = response.data.find(r => r.roleName === role.name);
          return dbRole ? { ...role, access: JSON.parse(dbRole.permissionsJson) } : role;
        }));
      }
    } catch (error) {
      console.log("Using default matrix state until saved to backend.");
    }
  }, []);

  useEffect(() => { fetchPermissions(); }, [fetchPermissions]);

  const handleTogglePermission = (roleId, permName) => {
    setMatrixRoles(prevRoles => prevRoles.map(role => {
      if (role.id === roleId) {
        const hasAccess = role.access.includes(permName);
        let newAccess = hasAccess ? role.access.filter(p => p !== permName) : [...role.access, permName];
        return { ...role, access: newAccess };
      }
      return role;
    }));
  };

  const handleSaveMatrix = async () => {
    setIsSavingMatrix(true);
    try {
      const payload = matrixRoles.map(role => ({
        roleName: role.name,
        permissionsJson: JSON.stringify(role.access)
      }));
      await api.post('/permissions', payload);
      alert("Role permissions saved successfully!");
    } catch (error) {
      console.error("Error saving matrix:", error);
      alert("Failed to save. Make sure your backend is running.");
    } finally {
      setIsSavingMatrix(false);
    }
  };

  const permissionModules = [
    { id: 'finance', label: 'Financial Data', perms: ['View Revenue', 'Edit Payments', 'Process Refunds'] },
    { id: 'members', label: 'Member Management', perms: ['Add Members', 'Edit Profiles', 'Delete Members'] },
    { id: 'attendance', label: 'Attendance', perms: ['View Logs', 'Manual Check-in', 'Export Data'] },
    { id: 'plans', label: 'Membership Plans', perms: ['Create Plans', 'Edit Pricing', 'Archive Plans'] },
    { id: 'automation', label: 'Automation & Alerts', perms: ['Manage Webhooks', 'Configure Email Alerts'] }
  ];

  const SVGs = {
    Search: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>,
    Bell: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>,
    ChevronDown: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>,
    Settings: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>,
    EditProfile: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>,
    LogOut: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>,
    UserPlus: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>,
    CreditCard: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>,
    Save: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg>,
    TrendingUp: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline><polyline points="17 6 23 6 23 12"></polyline></svg>,
    Users: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
  };

  const searchLinks = [
    { name: 'Dashboard Overview', path: '/dashboard', category: 'Overview', icon: SVGs.TrendingUp },
    { name: 'Add New Member', path: '/members', category: 'Members', icon: SVGs.UserPlus },
    { name: 'Member Directory', path: '/members', category: 'Members', icon: SVGs.Users },
    { name: 'Record Payment', path: '/finance', category: 'Finance', icon: SVGs.CreditCard },
    { name: 'System Settings', path: '/settings', category: 'Admin', icon: SVGs.Settings },
  ];

  const filteredLinks = globalSearchQuery.trim() === '' ? [] : searchLinks.filter(link => `${link.name} ${link.category}`.toLowerCase().includes(globalSearchQuery.toLowerCase()));

  return (
    <div className={`admin-layout ${theme === 'light' ? 'light' : ''}`}>
      <Sidebar />
      <style>{`
        @keyframes slideDownFaded { 0% { opacity: 0; transform: translateY(-10px) scale(0.98); } 100% { opacity: 1; transform: translateY(0) scale(1); } }
      `}</style>
      
      <div className="dashboard-container">
        
        {/* PREMIUM TOP NAV */}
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
                  <div style={{ padding: '15px', borderBottom: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #f1f5f9' }}><strong style={{ color: 'var(--text-primary)' }}>Notifications</strong></div>
                  <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>No new notifications</div>
                </div>
              )}
            </div>
            <div ref={profileRef} style={{ position: 'relative' }}>
              <div className="admin-profile-pill glass-panel-soft" onClick={() => setIsProfileOpen(!isProfileOpen)} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '12px', padding: '6px 15px 6px 6px', border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #e2e8f0' }}>
                <div className="avatar-placeholder" style={{ width: '36px', height: '36px', fontSize: '1.1rem', background: '#3498db', color: '#fff', borderRadius: '50%', display: 'flex', alignItems:'center', justifyContent:'center', fontWeight: 'bold' }}>{userName.charAt(0).toUpperCase()}</div>
                <span style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', transform: isProfileOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: '0.2s' }}>{SVGs.ChevronDown}</span>
              </div>
              {isProfileOpen && (
                <div style={{ position: 'absolute', top: 'calc(100% + 10px)', right: 0, width: '250px', background: isDark ? '#1e293b' : '#ffffff', border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #e2e8f0', borderRadius: '12px', boxShadow: '0 10px 25px rgba(0,0,0,0.15)', zIndex: 100, overflow: 'hidden', animation: 'slideDownFaded 0.2s ease-out' }}>
                  <div style={{ padding: '8px', borderTop: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #f1f5f9' }}>
                    <button onClick={() => { localStorage.clear(); navigate('/login'); }} style={{ width: '100%', textAlign: 'left', padding: '10px 12px', background: 'transparent', border: 'none', color: '#e74c3c', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem', fontWeight: 'bold', transition: '0.2s' }} onMouseOver={(e)=>e.currentTarget.style.background='rgba(231, 76, 60, 0.1)'} onMouseOut={(e)=>e.currentTarget.style.background='transparent'}>{SVGs.LogOut} Logout</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="dashboard-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '40px' }}>
          <div>
            <h2>Roles & <span>Permissions</span></h2>
            <p>Configure the global access rules for each staff tier. (Super Admins have full access by default).</p>
          </div>
        </div>

        {/* ================= LIVE PERMISSION MATRIX ================= */}
        <div className="content-card glass-panel" style={{ padding: '0', overflow: 'hidden' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px 20px', background: isDark ? 'rgba(0,0,0,0.2)' : '#f8fafc', borderBottom: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #e2e8f0' }}>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              <strong>Note:</strong> Changes made here will instantly update the Sidebar layout for all staff members in these roles.
            </div>
            <button onClick={handleSaveMatrix} disabled={isSavingMatrix} className="btn-primary" style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem' }}>
              {isSavingMatrix ? 'Saving...' : <>{SVGs.Save} Save Role Configurations</>}
            </button>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc' }}>
                <th style={{ padding: '20px', borderBottom: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #e2e8f0', color: 'var(--text-secondary)', fontSize: '0.8rem', textTransform: 'uppercase' }}>Module / Permission</th>
                {matrixRoles.map(role => (
                  <th key={role.id} style={{ padding: '20px', borderBottom: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #e2e8f0', textAlign: 'center' }}>
                    <span style={{ color: role.color, fontWeight: '900', fontSize: '0.9rem' }}>{role.name}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {permissionModules.map(module => (
                <React.Fragment key={module.id}>
                  <tr style={{ background: isDark ? 'rgba(241,196,15,0.03)' : '#fffdf5' }}>
                    <td colSpan={matrixRoles.length + 1} style={{ padding: '12px 20px', fontWeight: 'bold', color: '#f1c40f', fontSize: '0.85rem', letterSpacing: '1px' }}>{module.label}</td>
                  </tr>
                  {module.perms.map(perm => (
                    <tr key={perm} className="hover-row">
                      <td style={{ padding: '15px 20px', color: 'var(--text-primary)', fontSize: '0.9rem', borderBottom: isDark ? '1px solid rgba(255,255,255,0.03)' : '1px solid #f1f5f9' }}>{perm}</td>
                      {matrixRoles.map(role => {
                        const hasAccess = role.access.includes(perm);
                        return (
                          <td key={role.id} style={{ padding: '15px 20px', textAlign: 'center', borderBottom: isDark ? '1px solid rgba(255,255,255,0.03)' : '1px solid #f1f5f9' }}>
                            <div onClick={() => handleTogglePermission(role.id, perm)} style={{ width: '42px', height: '22px', borderRadius: '20px', margin: '0 auto', background: hasAccess ? '#f1c40f' : (isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0'), position: 'relative', cursor: 'pointer', transition: 'background-color 0.3s ease' }}>
                              <div style={{ position: 'absolute', top: '3px', left: hasAccess ? '23px' : '3px', width: '16px', height: '16px', background: '#fff', borderRadius: '50%', transition: 'left 0.3s cubic-bezier(0.4, 0.0, 0.2, 1)', boxShadow: '0 2px 4px rgba(0,0,0,0.2)' }}></div>
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* COMMAND PALETTE MODAL */}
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

export default RolesPermissions;
