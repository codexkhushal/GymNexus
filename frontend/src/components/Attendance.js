import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import Sidebar from "./Sidebar";
import "../styles/Dashboard.css"; 

const AttendancePage = () => {
  const [theme, setTheme] = useState(localStorage.getItem('gymTheme') || 'light');
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [localSearchTerm, setLocalSearchTerm] = useState("");
  const navigate = useNavigate();

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  
  const searchInputRef = useRef(null);
  const profileRef = useRef(null);
  const notifRef = useRef(null);

  const rawEmail = localStorage.getItem('userEmail') || 'admin@gymnexus.com';
  const userName = rawEmail.split('@')[0];
  const userRole = localStorage.getItem('userRole') || 'ADMIN';
  const isDark = theme === 'dark';

  useEffect(() => {
    document.title = "Attendance Logs — NEXUS";
    const handleThemeUpdate = () => setTheme(localStorage.getItem('gymTheme') || 'light');
    window.addEventListener('themeChanged', handleThemeUpdate);
    return () => window.removeEventListener('themeChanged', handleThemeUpdate);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
      }
      if (e.key === 'Escape') {
        setIsSearchOpen(false);
        setIsNotifOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (isSearchOpen) setTimeout(() => searchInputRef.current?.focus(), 50);
  }, [isSearchOpen]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) setIsProfileOpen(false);
      if (notifRef.current && !notifRef.current.contains(event.target)) setIsNotifOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const res = await api.get("/attendance");
      const sortedLogs = (res.data || []).sort((a, b) => new Date(b.date + ' ' + b.checkInTime) - new Date(a.date + ' ' + a.checkInTime));
      setLogs(sortedLogs);
    } catch (error) {
      console.error("Error fetching attendance logs:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLogs(); }, []);

  const filteredLogs = logs.filter(log => {
    const memberName = log.member?.fullName || "";
    const logDate = log.date || "";
    return memberName.toLowerCase().includes(localSearchTerm.toLowerCase()) || logDate.includes(localSearchTerm);
  });

  const todayString = new Date().toISOString().split('T')[0];
  const todaysLogs = logs.filter(log => log.date === todayString);
  const todaysCount = todaysLogs.length;
  const uniqueMembersToday = new Set(todaysLogs.map(log => log.member?.id)).size;

  const SVGs = {
    Refresh: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"></path><path d="M21 3v5h-5"></path></svg>,
    Search: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>,
    Bell: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>,
    ChevronDown: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>,
    Settings: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>,
    EditProfile: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>,
    LogOut: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>,
    UserPlus: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>,
    CreditCard: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>
  };

  return (
    <div className={`admin-layout ${theme === 'light' ? 'light' : ''}`}>
      <Sidebar />
      
      <style>{`
        @keyframes pulseDot {
          0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(46, 204, 113, 0.7); }
          70% { transform: scale(1); box-shadow: 0 0 0 6px rgba(46, 204, 113, 0); }
          100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(46, 204, 113, 0); }
        }
        @keyframes slideDownFaded {
          0% { opacity: 0; transform: translateY(-10px) scale(0.98); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>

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
              <button className="icon-btn glass-panel-soft" onClick={() => setIsNotifOpen(!isNotifOpen)} style={{ position: 'relative' }}>
                {SVGs.Bell}
              </button>
              {isNotifOpen && (
                <div style={{ position: 'absolute', top: 'calc(100% + 10px)', right: 0, width: '320px', background: isDark ? '#1e293b' : '#ffffff', border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #e2e8f0', borderRadius: '12px', boxShadow: '0 10px 25px rgba(0,0,0,0.15)', zIndex: 100, overflow: 'hidden', animation: 'slideDownFaded 0.2s ease-out' }}>
                  <div style={{ padding: '15px', borderBottom: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #f1f5f9' }}>
                    <strong style={{ color: 'var(--text-primary)' }}>Notifications</strong>
                  </div>
                  <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>No new notifications</div>
                </div>
              )}
            </div>
            
            <div ref={profileRef} style={{ position: 'relative' }}>
              <div className="admin-profile-pill glass-panel-soft" onClick={() => setIsProfileOpen(!isProfileOpen)} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '12px', padding: '6px 15px 6px 6px', border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #e2e8f0' }}>
                <div className="avatar-placeholder" style={{ width: '36px', height: '36px', fontSize: '1.1rem', background: '#3498db', borderRadius: '50%', display: 'flex', alignItems:'center', justifyContent:'center', color: '#fff' }}>{userName.charAt(0).toUpperCase()}</div>
                <span style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', transform: isProfileOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: '0.2s' }}>{SVGs.ChevronDown}</span>
              </div>
              {isProfileOpen && (
                <div style={{ position: 'absolute', top: 'calc(100% + 10px)', right: 0, width: '250px', background: isDark ? '#1e293b' : '#ffffff', border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #e2e8f0', borderRadius: '12px', boxShadow: '0 10px 25px rgba(0,0,0,0.15)', zIndex: 100, overflow: 'hidden', animation: 'slideDownFaded 0.2s ease-out' }}>
                  <div style={{ padding: '15px', borderBottom: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #f1f5f9', display: 'flex', alignItems: 'center', gap: '12px', background: isDark ? 'rgba(0,0,0,0.2)' : '#f8fafc' }}>
                    <div className="avatar-placeholder" style={{ width: '40px', height: '40px', background: '#3498db', borderRadius: '50%', display: 'flex', alignItems:'center', justifyContent:'center', color: '#fff' }}>{userName.charAt(0).toUpperCase()}</div>
                    <div style={{ overflow: 'hidden' }}>
                      <div style={{ fontWeight: 'bold', color: 'var(--text-primary)', fontSize: '0.95rem' }}>{userName}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{rawEmail}</div>
                      <span style={{ display: 'inline-block', background: 'rgba(241, 196, 15, 0.1)', color: '#f1c40f', padding: '2px 6px', borderRadius: '4px', fontSize: '0.65rem', fontWeight: 'bold', marginTop: '4px' }}>{userRole}</span>
                    </div>
                  </div>
                  <div style={{ padding: '8px' }}>
                    <button style={{ width: '100%', textAlign: 'left', padding: '10px 12px', background: 'transparent', border: 'none', color: 'var(--text-primary)', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px' }}><span style={{color: 'var(--text-secondary)'}}>{SVGs.Settings}</span> Settings</button>
                    <button style={{ width: '100%', textAlign: 'left', padding: '10px 12px', background: 'transparent', border: 'none', color: 'var(--text-primary)', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px' }}><span style={{color: 'var(--text-secondary)'}}>{SVGs.EditProfile}</span> Edit Profile</button>
                  </div>
                  <div style={{ padding: '8px', borderTop: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #f1f5f9' }}>
                    <button onClick={() => { localStorage.clear(); navigate('/login'); }} style={{ width: '100%', textAlign: 'left', padding: '10px 12px', background: 'transparent', border: 'none', color: '#e74c3c', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 'bold' }}>{SVGs.LogOut} Logout</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="dashboard-header">
          <div>
            <h2 style={{ textTransform: 'capitalize' }}>Attendance <span>Logs</span></h2>
            <p>Track daily gym traffic and historical member check-ins.</p>
          </div>
          <button className="btn-primary" onClick={fetchLogs} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {SVGs.Refresh} Sync Data
          </button>
        </div>

        <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: '30px' }}>
          <div className="kpi-card glass-panel">
            <div className="kpi-header">
              <div className="kpi-text"><span className="kpi-title">Total Check-ins (Today)</span><span className="kpi-value">{todaysCount}</span></div>
              <div className="kpi-icon blue-glow">📅</div>
            </div>
          </div>
          <div className="kpi-card glass-panel">
            <div className="kpi-header">
              <div className="kpi-text"><span className="kpi-title">Unique Members (Today)</span><span className="kpi-value">{uniqueMembersToday}</span></div>
              <div className="kpi-icon emerald-glow">👥</div>
            </div>
          </div>
          <div className="kpi-card glass-panel">
            <div className="kpi-header">
              <div className="kpi-text"><span className="kpi-title">Total Historical Logs</span><span className="kpi-value">{logs.length}</span></div>
              <div className="kpi-icon" style={{ background: 'rgba(255,255,255,0.1)', color: '#a0a5b1' }}>🗄️</div>
            </div>
          </div>
        </div>

        <div className="main-grid">
          <div className="content-card glass-panel" style={{ gridColumn: '1 / -1', minHeight: '50vh' }}>
            
            <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px' }}>
              <h3>Traffic History</h3>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                {/*  MOVED LOCAL SEARCH BAR HERE */}
                <div style={{ position: 'relative' }}>
                  <span style={{ position: 'absolute', left: '12px', top: '10px', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>🔍</span>
                  <input type="text" placeholder="Filter table..." value={localSearchTerm} onChange={(e) => setLocalSearchTerm(e.target.value)} style={{ padding: '8px 15px 8px 35px', borderRadius: '8px', border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #cbd5e1', background: isDark ? 'rgba(0,0,0,0.2)' : '#f8fafc', color: 'var(--text-primary)', outline: 'none', fontSize: '0.85rem' }} />
                </div>
                <button className="btn-secondary" onClick={fetchLogs} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '8px 15px' }}>
                  {SVGs.Refresh} Refresh
                </button>
              </div>
            </div>

            <div className="table-responsive" style={{ marginTop: '20px' }}>
              {loading ? (
                <div style={{ padding: '20px' }}>
                   <div className="skeleton-box" style={{ width: '100%', height: '40px', marginBottom: '10px', borderRadius: '8px' }}></div>
                   <div className="skeleton-box" style={{ width: '100%', height: '40px', marginBottom: '10px', borderRadius: '8px' }}></div>
                </div>
              ) : (
                <table className="saas-table">
                  <thead>
                    <tr>
                      <th>Member Identity</th>
                      <th>Check-in Date</th>
                      <th>Timestamp</th>
                      <th>Active Plan</th>
                      <th>Access Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredLogs.length > 0 ? filteredLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="user-cell">
                          <div className="avatar-placeholder" style={{ overflow: 'hidden', width: '38px', height: '38px', background: isDark ? 'rgba(52, 152, 219, 0.1)' : '#e0f2fe', color: '#3498db' }}>
                            {log.member?.photoBase64 ? (
                              <img src={log.member.photoBase64} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            ) : (
                              log.member?.fullName?.charAt(0).toUpperCase() || '?'
                            )}
                          </div>
                          <div>
                            <strong className="bold-cell" style={{ display: 'block' }}>{log.member?.fullName || "Unknown"}</strong>
                            <span className="muted-cell" style={{ fontSize: '0.75rem' }}>ID: MEM-{String(log.member?.id || 0).padStart(4, '0')}</span>
                          </div>
                        </td>
                        <td>
                          <strong className="bold-cell">{log.date}</strong>
                          {log.date === todayString && <span style={{ marginLeft: '8px', fontSize: '0.7rem', background: 'rgba(46, 204, 113, 0.2)', color: '#2ecc71', padding: '2px 6px', borderRadius: '4px', fontWeight: 'bold' }}>Today</span>}
                        </td>
                        <td>
                          <span style={{ fontFamily: 'monospace', fontSize: '0.95rem', color: 'var(--text-primary)', background: isDark ? 'rgba(255,255,255,0.05)' : '#f1f5f9', padding: '4px 8px', borderRadius: '6px' }}>
                            ⌚ {log.checkInTime}
                          </span>
                        </td>
                        <td>
                          <span className="plan-badge premium">
                            {log.member?.membershipPlan?.planName || "No Plan"}
                          </span>
                        </td>
                        <td>
                          <span className="status-badge paid">
                            ● Validated
                          </span>
                        </td>
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan="5" style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-secondary)' }}>
                          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: '15px' }}><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                          <h3 style={{ margin: '0 0 5px 0', color: 'var(--text-primary)' }}>No Logs Found</h3>
                          <p style={{ margin: 0 }}>Try adjusting your search query.</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      </div>

      {/*  COMMAND PALETTE MODAL */}
      {isSearchOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 99999, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', display: 'flex', justifyContent: 'center', paddingTop: '10vh' }} onClick={() => setIsSearchOpen(false)}>
          <div style={{ width: '100%', maxWidth: '600px', background: isDark ? '#1e293b' : '#ffffff', borderRadius: '16px', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)', border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #e2e8f0', overflow: 'hidden', animation: 'slideDownFaded 0.2s ease-out' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', padding: '15px 20px', borderBottom: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #f1f5f9' }}>
              <span style={{ color: '#3498db', marginRight: '15px' }}>{SVGs.Search}</span>
              <input ref={searchInputRef} type="text" placeholder="Search members, invoices, settings..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} style={{ width: '100%', background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: '1.1rem' }} />
              <button onClick={() => setIsSearchOpen(false)} style={{ background: isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0', border: 'none', borderRadius: '6px', padding: '4px 8px', fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 'bold', cursor: 'pointer' }}>ESC</button>
            </div>
            <div style={{ padding: '20px', maxHeight: '400px', overflowY: 'auto' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '10px' }}>Quick Links</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                <button onClick={() => navigate('/members')} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', background: 'transparent', border: 'none', width: '100%', textAlign: 'left', borderRadius: '8px', cursor: 'pointer', color: 'var(--text-primary)' }} onMouseOver={(e)=>e.currentTarget.style.background=isDark?'rgba(255,255,255,0.05)':'#f8fafc'} onMouseOut={(e)=>e.currentTarget.style.background='transparent'}>
                  <div style={{ background: 'rgba(52, 152, 219, 0.1)', color: '#3498db', padding: '8px', borderRadius: '8px' }}>{SVGs.UserPlus}</div>
                  <span style={{ fontWeight: '600' }}>Add New Member</span>
                </button>
                <button onClick={() => navigate('/finance')} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', background: 'transparent', border: 'none', width: '100%', textAlign: 'left', borderRadius: '8px', cursor: 'pointer', color: 'var(--text-primary)' }} onMouseOver={(e)=>e.currentTarget.style.background=isDark?'rgba(255,255,255,0.05)':'#f8fafc'} onMouseOut={(e)=>e.currentTarget.style.background='transparent'}>
                  <div style={{ background: 'rgba(241, 196, 15, 0.1)', color: '#f1c40f', padding: '8px', borderRadius: '8px' }}>{SVGs.CreditCard}</div>
                  <span style={{ fontWeight: '600' }}>Record Payment</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendancePage;
