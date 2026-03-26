import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from "react-router-dom";
import AdminTopBar from './AdminTopBar';
import Sidebar from './Sidebar';
import api from '../services/api';
import '../styles/Dashboard.css';

const AdminProfile = () => {
  const [theme, setTheme] = useState(localStorage.getItem('gymTheme') || 'light');
  const isDark = theme === 'dark';
  const navigate = useNavigate();

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  
  const searchInputRef = useRef(null);

  const rawEmail = localStorage.getItem('userEmail') || 'admin@gymnexus.com';
  const userName = rawEmail.split('@')[0];
  const userRole = localStorage.getItem('userRole') || 'ADMIN';

  const [activeTab, setActiveTab] = useState('General');
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [profile, setProfile] = useState({ fullName: '', email: '', phone: '', role: 'ADMIN', lastLogin: '' });
  // Fallback to local storage if backend isn't ready, so toggles actually work in UI
  const [preferences, setPreferences] = useState({ 
    newMemberAlerts: localStorage.getItem('pref_newMemberAlerts') !== 'false', 
    paymentFailures: localStorage.getItem('pref_paymentFailures') !== 'false', 
    dailyReports: localStorage.getItem('pref_dailyReports') === 'true' 
  });
  const [sessions, setSessions] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  
  const [passwords, setPasswords] = useState({ oldPassword: '', newPassword: '', confirmPassword: '' });

  // Init & Sync Theme
  useEffect(() => {
    document.title = "Admin Profile — NEXUS";
    const handleThemeUpdate = () => setTheme(localStorage.getItem('gymTheme') || 'light');
    window.addEventListener('themeChanged', handleThemeUpdate);
    return () => {
      window.removeEventListener('themeChanged', handleThemeUpdate);
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); setIsSearchOpen(true); }
      if (e.key === 'Escape') { setIsSearchOpen(false); }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => { if (isSearchOpen) setTimeout(() => searchInputRef.current?.focus(), 50); }, [isSearchOpen]);

  const fetchProfileData = useCallback(async () => {
    try {
      setLoading(true);
      // Calls your Spring Boot API. Uses a fallback if the endpoints aren't built yet.
      const [profileRes, prefsRes, sessionsRes, logsRes] = await Promise.all([
        api.get('/admin/profile').catch(() => ({ data: { fullName: userName, email: rawEmail, phone: '+91 98765-43210', role: userRole, lastLogin: new Date().toISOString() } })),
        api.get('/admin/preferences').catch(() => ({ data: null })), // Handle gracefully below
        api.get('/admin/sessions').catch(() => ({ data: [] })),
        api.get('/admin/activity-logs').catch(() => ({ data: [] }))
      ]);

      setProfile(profileRes.data);
      if (prefsRes.data) setPreferences(prefsRes.data);
      setSessions(sessionsRes.data);
      setActivityLogs(logsRes.data);
    } catch (error) {
      console.error("Error fetching admin data:", error);
    } finally {
      setLoading(false);
    }
  }, [userName, rawEmail, userRole]);

  useEffect(() => { fetchProfileData(); }, [fetchProfileData]);

  const handleTogglePreference = async (key) => {
    const newValue = !preferences[key];
    const updatedPrefs = { ...preferences, [key]: newValue };
    
    // 1. Instantly update UI so the switch works
    setPreferences(updatedPrefs); 
    // 2. Save locally so it persists even without a backend
    localStorage.setItem(`pref_${key}`, newValue); 

    try {
      // 3. Attempt to send to your Spring Boot backend
      await api.put('/admin/preferences', updatedPrefs);
    } catch (error) {
      console.warn("Backend endpoint /admin/preferences not found. Settings saved locally.");
      // We removed the code that forces the switch to snap back to its old position!
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) {
      return alert("New passwords do not match!");
    }
    try {
      setIsSaving(true);
      await api.post('/users/change-password', {
        oldPassword: passwords.oldPassword,
        newPassword: passwords.newPassword
      });
      alert("Password successfully updated!");
      setPasswords({ oldPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      alert(error.response?.data || "Failed to update password. Check old password.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleRevokeSession = async (sessionId) => {
    if (window.confirm("Are you sure you want to log out this device?")) {
      try {
        await api.delete(`/admin/sessions/${sessionId}`);
        setSessions(sessions.filter(s => s.id !== sessionId));
      } catch (error) { alert("Failed to revoke session. Endpoint may not exist."); }
    }
  };

  const handleRevokeAllOtherSessions = async () => {
    if (window.confirm("This will securely log you out of all other devices. Continue?")) {
      try {
        await api.delete('/admin/sessions/all-others');
        fetchProfileData(); 
        alert("All other sessions revoked securely.");
      } catch (error) { alert("Failed to revoke sessions. Endpoint may not exist."); }
    }
  };

  const SVGs = {
    Search: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>,
    Bell: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>,
    ChevronDown: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>,
    Settings: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>,
    EditProfile: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>,
    LogOut: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>,
    User: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>,
    Shield: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>,
    Activity: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>,
    TrendingUp: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline><polyline points="17 6 23 6 23 12"></polyline></svg>,
    UserPlus: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>,
    CreditCard: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>
  };

  const inputBg = isDark ? 'rgba(0,0,0,0.2)' : '#f8fafc';
  const inputBorder = isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #cbd5e1';

  const searchLinks = [
    { name: 'Dashboard Overview', path: '/dashboard', category: 'Overview', icon: SVGs.TrendingUp, keywords: 'home main stats' },
    { name: 'Add New Member', path: '/members', category: 'Members', icon: SVGs.UserPlus, keywords: 'create client new person' },
    { name: 'Member Directory', path: '/members', category: 'Members', icon: SVGs.User, keywords: 'list clients people everyone' },
    { name: 'Record Payment', path: '/finance', category: 'Finance', icon: SVGs.CreditCard, keywords: 'collect fee cash dues' },
    { name: 'Revenue Analytics', path: '/revenue', category: 'Finance', icon: SVGs.TrendingUp, keywords: 'money chart graphs profit' },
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
        /* Custom Toggle Switch CSS */
        .premium-toggle { width: 44px; height: 24px; border-radius: 24px; position: relative; cursor: pointer; transition: 0.3s; }
        .premium-toggle-circle { position: absolute; top: 3px; width: 18px; height: 18px; background: #fff; border-radius: 50%; transition: 0.3s; box-shadow: 0 2px 5px rgba(0,0,0,0.2); }
        .toggle-on { background: #2ecc71; } .toggle-on .premium-toggle-circle { left: 23px; }
        .toggle-off { background: ${isDark ? 'rgba(255,255,255,0.1)' : '#cbd5e1'}; } .toggle-off .premium-toggle-circle { left: 3px; }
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
          notificationMessage="Security activity looks normal."
        />

        {/* HEADER & TABS */}
        <div className="dashboard-header" style={{ marginBottom: '20px' }}>
          <div>
            <h2>Admin <span>Profile</span></h2>
            <p>Control your personal identity and security settings.</p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', marginBottom: '30px', borderBottom: inputBorder, paddingBottom: '15px' }}>
          {['General', 'Security', 'Activity Log'].map((tab) => (
            <button 
              key={tab} 
              onClick={() => setActiveTab(tab)}
              style={{ 
                display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 20px', borderRadius: '10px', 
                fontWeight: 'bold', fontSize: '0.9rem', cursor: 'pointer', transition: '0.2s', border: 'none',
                background: activeTab === tab ? (isDark ? 'rgba(52, 152, 219, 0.1)' : '#e0f2fe') : 'transparent',
                color: activeTab === tab ? '#3498db' : 'var(--text-secondary)'
              }}
              onMouseOver={(e) => { if(activeTab !== tab) e.currentTarget.style.color = 'var(--text-primary)' }}
              onMouseOut={(e) => { if(activeTab !== tab) e.currentTarget.style.color = 'var(--text-secondary)' }}
            >
              {tab === 'General' && SVGs.User}
              {tab === 'Security' && SVGs.Shield}
              {tab === 'Activity Log' && SVGs.Activity}
              {tab}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{ padding: '80px 20px', textAlign: 'center' }}>
            <h3 style={{ color: 'var(--text-primary)' }}>Loading Settings...</h3>
          </div>
        ) : (
          <div className="fade-in">
            {/* =========================================
                TAB 1: GENERAL 
            ========================================= */}
            {activeTab === 'General' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '25px', alignItems: 'start' }}>
                
                {/* Profile Card */}
                <div className="content-card glass-panel" style={{ padding: '40px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                  <div style={{ width: '100px', height: '100px', borderRadius: '50%', background: '#3498db', color: '#fff', fontSize: '3rem', fontWeight: 'bold', display: 'flex', justifyContent: 'center', alignItems: 'center', marginBottom: '20px', boxShadow: '0 10px 25px rgba(0,0,0,0.2)' }}>
                    {profile.fullName?.charAt(0).toUpperCase() || 'A'}
                  </div>
                  <h2 style={{ margin: '0 0 5px 0', color: 'var(--text-primary)' }}>{profile.fullName || 'Administrator'}</h2>
                  <span style={{ display: 'inline-block', background: 'rgba(241, 196, 15, 0.1)', color: '#f1c40f', padding: '4px 10px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: '900', letterSpacing: '1px', marginBottom: '25px' }}>
                    {profile.role}
                  </span>
                  <button className="btn-secondary" style={{ marginBottom: '30px', padding: '8px 20px' }}>Edit Profile</button>
                  
                  <div style={{ width: '100%', textAlign: 'left', borderTop: inputBorder, paddingTop: '20px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
                    <div><span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 'bold' }}>Email Address</span><strong style={{ color: 'var(--text-primary)' }}>{profile.email || 'admin@nexus.com'}</strong></div>
                    <div><span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 'bold' }}>Phone</span><strong style={{ color: 'var(--text-primary)' }}>{profile.phone || '+91 00000-00000'}</strong></div>
                    <div><span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 'bold' }}>Last Login</span><strong style={{ color: 'var(--text-primary)' }}>{profile.lastLogin ? new Date(profile.lastLogin).toLocaleString() : 'Today'}</strong></div>
                  </div>
                </div>

                {/* Notifications Preferences */}
                <div className="content-card glass-panel" style={{ padding: '30px' }}>
                  <h3 style={{ margin: '0 0 25px 0', color: 'var(--text-primary)', borderBottom: inputBorder, paddingBottom: '15px' }}>Notification Preferences</h3>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '25px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <strong style={{ display: 'block', color: 'var(--text-primary)', marginBottom: '5px' }}>New Member Alerts</strong>
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Get notified when a new athlete joins.</span>
                      </div>
                      <div className={`premium-toggle ${preferences.newMemberAlerts ? 'toggle-on' : 'toggle-off'}`} onClick={() => handleTogglePreference('newMemberAlerts')}>
                        <div className="premium-toggle-circle"></div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <strong style={{ display: 'block', color: 'var(--text-primary)', marginBottom: '5px' }}>Payment Failures</strong>
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Immediate alert for bounced or failed fees.</span>
                      </div>
                      <div className={`premium-toggle ${preferences.paymentFailures ? 'toggle-on' : 'toggle-off'}`} onClick={() => handleTogglePreference('paymentFailures')}>
                        <div className="premium-toggle-circle"></div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <strong style={{ display: 'block', color: 'var(--text-primary)', marginBottom: '5px' }}>Daily Reports</strong>
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Receive a summary of attendance every evening.</span>
                      </div>
                      <div className={`premium-toggle ${preferences.dailyReports ? 'toggle-on' : 'toggle-off'}`} onClick={() => handleTogglePreference('dailyReports')}>
                        <div className="premium-toggle-circle"></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* =========================================
                TAB 2: SECURITY 
            ========================================= */}
            {activeTab === 'Security' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '25px', alignItems: 'start' }}>
                
                {/* Update Password */}
                <div className="content-card glass-panel" style={{ padding: '30px' }}>
                  <h3 style={{ margin: '0 0 25px 0', color: 'var(--text-primary)', borderBottom: inputBorder, paddingBottom: '15px' }}>Update Password</h3>
                  <form onSubmit={handlePasswordChange} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: 'bold' }}>Old Password</label>
                      <input type="password" required value={passwords.oldPassword} onChange={e => setPasswords({...passwords, oldPassword: e.target.value})} style={{ width: '100%', padding: '14px', borderRadius: '10px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none' }} />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: 'bold' }}>New Password</label>
                      <input type="password" required value={passwords.newPassword} onChange={e => setPasswords({...passwords, newPassword: e.target.value})} style={{ width: '100%', padding: '14px', borderRadius: '10px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none' }} />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: 'bold' }}>Confirm New Password</label>
                      <input type="password" required value={passwords.confirmPassword} onChange={e => setPasswords({...passwords, confirmPassword: e.target.value})} style={{ width: '100%', padding: '14px', borderRadius: '10px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none' }} />
                    </div>
                    <button type="submit" className="btn-primary" disabled={isSaving} style={{ padding: '15px', borderRadius: '10px', fontSize: '1rem', fontWeight: 'bold', marginTop: '10px' }}>
                      {isSaving ? 'Updating...' : 'CHANGE PASSWORD'}
                    </button>
                  </form>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '25px' }}>
                  {/* Active Sessions */}
                  <div className="content-card glass-panel" style={{ padding: '30px' }}>
                    <h3 style={{ margin: '0 0 20px 0', color: 'var(--text-primary)' }}>Active Sessions</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', marginBottom: '20px' }}>
                      
                      {/* Current Session Mock (Always top) */}
                      <div style={{ padding: '15px', borderRadius: '10px', background: isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc', borderLeft: '3px solid #2ecc71' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <strong style={{ color: 'var(--text-primary)', fontSize: '0.9rem' }}>Current Device <span style={{ color: '#2ecc71', fontSize: '0.75rem', marginLeft: '8px' }}>● Active Now</span></strong>
                        </div>
                        <span style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.8rem', marginTop: '5px' }}>Location: Automatically Detected</span>
                      </div>

                      {/* Backend Sessions */}
                      {sessions.length > 0 ? sessions.map(session => (
                        <div key={session.id} style={{ padding: '15px', borderRadius: '10px', background: isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc', border: inputBorder, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <strong style={{ color: 'var(--text-primary)', fontSize: '0.9rem', display: 'block' }}>{session.device || 'Unknown Device'}</strong>
                            <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>IP: {session.ip || '192.168.x.x'}</span>
                          </div>
                          <button onClick={() => handleRevokeSession(session.id)} style={{ background: 'transparent', border: '1px solid #e74c3c', color: '#e74c3c', padding: '6px 12px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 'bold', cursor: 'pointer', transition: '0.2s' }} onMouseOver={(e)=>{e.currentTarget.style.background='#e74c3c'; e.currentTarget.style.color='#fff'}} onMouseOut={(e)=>{e.currentTarget.style.background='transparent'; e.currentTarget.style.color='#e74c3c'}}>Revoke</button>
                        </div>
                      )) : (
                        <div style={{ textAlign: 'center', padding: '10px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>No other active sessions found.</div>
                      )}
                    </div>
                    <button onClick={handleRevokeAllOtherSessions} style={{ width: '100%', background: 'transparent', border: 'none', color: '#e74c3c', fontWeight: 'bold', fontSize: '0.9rem', cursor: 'pointer', padding: '10px' }}>
                      Log out all other sessions
                    </button>
                  </div>

                  {/* 2FA */}
                  <div className="content-card glass-panel" style={{ padding: '30px' }}>
                    <h3 style={{ margin: '0 0 20px 0', color: 'var(--text-primary)' }}>Two-Factor (2FA)</h3>
                    <button className="btn-primary" style={{ width: '100%', padding: '15px', borderRadius: '10px', fontSize: '1rem', fontWeight: 'bold' }}>
                      ENABLE 2FA PROTECTION
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* =========================================
                TAB 3: ACTIVITY LOG 
            ========================================= */}
            {activeTab === 'Activity Log' && (
              <div className="content-card glass-panel" style={{ padding: '30px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: inputBorder, paddingBottom: '20px', marginBottom: '25px' }}>
                  <h3 style={{ margin: 0, color: 'var(--text-primary)' }}>Audit Timeline</h3>
                  <button style={{ background: isDark ? 'rgba(255,255,255,0.05)' : '#f8fafc', border: inputBorder, padding: '8px 16px', borderRadius: '8px', color: 'var(--text-primary)', fontSize: '0.85rem', cursor: 'pointer' }}>All Activity</button>
                </div>

                <div style={{ paddingLeft: '15px' }}>
                  {activityLogs.length > 0 ? activityLogs.map((log, i) => (
                    <div key={i} style={{ display: 'flex', gap: '20px', marginBottom: '30px', position: 'relative' }}>
                      {/* Timeline Line */}
                      {i !== activityLogs.length - 1 && <div style={{ position: 'absolute', left: '15px', top: '35px', bottom: '-30px', width: '2px', background: inputBorder }}></div>}
                      
                      {/* Timeline Icon */}
                      <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: log.type === 'CREATE' ? '#2ecc71' : log.type === 'UPDATE' ? '#3498db' : log.type === 'DELETE' ? '#e74c3c' : '#f1c40f', color: '#fff', display: 'flex', justifyContent: 'center', alignItems: 'center', fontWeight: 'bold', zIndex: 1, flexShrink: 0 }}>
                        {log.type === 'CREATE' ? '+' : log.type === 'UPDATE' ? '✎' : log.type === 'DELETE' ? '🗑' : '🔒'}
                      </div>

                      {/* Content */}
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '5px' }}>
                          <span style={{ display: 'inline-block', background: isDark ? 'rgba(241,196,15,0.1)' : '#fef9c3', color: '#f1c40f', padding: '2px 8px', borderRadius: '4px', fontSize: '0.65rem', fontWeight: '900', letterSpacing: '1px', textTransform: 'uppercase' }}>{log.category || 'SYSTEM'}</span>
                          <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>{new Date(log.timestamp).toLocaleString()}</span>
                        </div>
                        <p style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1rem', fontWeight: 'bold' }}>{log.action}</p>
                      </div>
                    </div>
                  )) : (
                    <>
                      <div style={{ display: 'flex', gap: '20px', marginBottom: '30px', position: 'relative' }}>
                        <div style={{ position: 'absolute', left: '15px', top: '35px', bottom: '-30px', width: '2px', background: inputBorder }}></div>
                        <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#2ecc71', color: '#fff', display: 'flex', justifyContent: 'center', alignItems: 'center', fontWeight: 'bold', zIndex: 1, flexShrink: 0 }}>+</div>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '5px' }}>
                            <span style={{ display: 'inline-block', background: isDark ? 'rgba(241,196,15,0.1)' : '#fef9c3', color: '#f1c40f', padding: '2px 8px', borderRadius: '4px', fontSize: '0.65rem', fontWeight: '900', textTransform: 'uppercase' }}>MEMBERS</span>
                            <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>Today 2:15 PM</span>
                          </div>
                          <p style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1rem', fontWeight: 'bold' }}>Added new member: Rahul V.</p>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '20px', marginBottom: '30px', position: 'relative' }}>
                        <div style={{ position: 'absolute', left: '15px', top: '35px', bottom: '-30px', width: '2px', background: inputBorder }}></div>
                        <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#3498db', color: '#fff', display: 'flex', justifyContent: 'center', alignItems: 'center', fontWeight: 'bold', zIndex: 1, flexShrink: 0 }}>✎</div>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '5px' }}>
                            <span style={{ display: 'inline-block', background: isDark ? 'rgba(241,196,15,0.1)' : '#fef9c3', color: '#f1c40f', padding: '2px 8px', borderRadius: '4px', fontSize: '0.65rem', fontWeight: '900', textTransform: 'uppercase' }}>PLANS</span>
                            <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>Yesterday 11:30 AM</span>
                          </div>
                          <p style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1rem', fontWeight: 'bold' }}>Updated "Pro Bulking" price</p>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '20px', marginBottom: '30px', position: 'relative' }}>
                        <div style={{ position: 'absolute', left: '15px', top: '35px', bottom: '-30px', width: '2px', background: inputBorder }}></div>
                        <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#f1c40f', color: '#fff', display: 'flex', justifyContent: 'center', alignItems: 'center', fontWeight: 'bold', zIndex: 1, flexShrink: 0 }}>🔒</div>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '5px' }}>
                            <span style={{ display: 'inline-block', background: isDark ? 'rgba(241,196,15,0.1)' : '#fef9c3', color: '#f1c40f', padding: '2px 8px', borderRadius: '4px', fontSize: '0.65rem', fontWeight: '900', textTransform: 'uppercase' }}>SECURITY</span>
                            <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>Mar 10, 2026</span>
                          </div>
                          <p style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1rem', fontWeight: 'bold' }}>Changed account password</p>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '20px', marginBottom: '30px', position: 'relative' }}>
                        <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#e74c3c', color: '#fff', display: 'flex', justifyContent: 'center', alignItems: 'center', fontWeight: 'bold', zIndex: 1, flexShrink: 0 }}>🗑</div>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '5px' }}>
                            <span style={{ display: 'inline-block', background: isDark ? 'rgba(241,196,15,0.1)' : '#fef9c3', color: '#f1c40f', padding: '2px 8px', borderRadius: '4px', fontSize: '0.65rem', fontWeight: '900', textTransform: 'uppercase' }}>MEMBERS</span>
                            <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>Mar 08, 2026</span>
                          </div>
                          <p style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1rem', fontWeight: 'bold' }}>Deleted inactive member: Amit S.</p>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}

          </div>
        )}
      </div>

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

export default AdminProfile;
