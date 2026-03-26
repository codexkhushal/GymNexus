import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from "react-router-dom";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';
import Sidebar from './Sidebar'; 
import '../styles/Dashboard.css';
import api from "../services/api";

const Revenue = () => {
  const [theme, setTheme] = useState(localStorage.getItem('gymTheme') || 'light');
  const [loading, setLoading] = useState(true);
  const [payments, setPayments] = useState([]);
  const [members, setMembers] = useState([]);
  const [timeFilter, setTimeFilter] = useState('30D'); 
  const navigate = useNavigate();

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
  const isDark = theme === 'dark';

  useEffect(() => {
    document.title = "Revenue Analytics — NEXUS";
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

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); setIsSearchOpen(true); }
      if (e.key === 'Escape') { setIsSearchOpen(false); setIsNotifOpen(false); }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => { if (isSearchOpen) setTimeout(() => searchInputRef.current?.focus(), 50); }, [isSearchOpen]);

  const fetchFinancials = async () => {
    try {
      setLoading(true);
      const [paymentsRes, membersRes] = await Promise.all([
        api.get('/payments'),
        api.get('/members')
      ]);
      setPayments(paymentsRes.data || []);
      setMembers(membersRes.data || []);
    }
    catch (err) { console.error("Failed to fetch payments", err); } finally { setLoading(false); }
  };

  useEffect(() => { fetchFinancials(); }, []);

  const analytics = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    let thisMonthRev = 0, lastMonthRev = 0, completedCount = 0, totalCount = 0;
    const memberSpends = {}, planSpends = {};

    payments.forEach(p => {
      const amt = p.amount || 0;
      const date = new Date(p.paymentDate);
      const isThisMonth = date.getMonth() === currentMonth && date.getFullYear() === currentYear;
      const isLastMonth = date.getMonth() === (currentMonth === 0 ? 11 : currentMonth - 1) && date.getFullYear() === (currentMonth === 0 ? currentYear - 1 : currentYear);

      if (p.status === 'Completed') {
        completedCount++;
        if (isThisMonth) thisMonthRev += amt;
        if (isLastMonth) lastMonthRev += amt;
        const memberName = p.member?.fullName || 'Unknown Member';
        memberSpends[memberName] = (memberSpends[memberName] || 0) + amt;
        const planName = p.plan?.planName || 'Manual/Custom';
        planSpends[planName] = (planSpends[planName] || 0) + amt;
      }
      totalCount++;
    });
    const totalOutstanding = members.reduce((sum, member) => sum + Math.max((member.totalFee || 0) - (member.paidAmount || 0), 0), 0);

    const momGrowth = lastMonthRev === 0 ? 100 : (((thisMonthRev - lastMonthRev) / lastMonthRev) * 100).toFixed(1);
    const collectionRate = totalCount === 0 ? 100 : ((completedCount / totalCount) * 100).toFixed(0);
    const uniqueMembersThisMonth = new Set(payments.filter(p => new Date(p.paymentDate).getMonth() === currentMonth).map(p => p.member?.id)).size;
    const arpu = uniqueMembersThisMonth === 0 ? 0 : Math.round(thisMonthRev / uniqueMembersThisMonth);

    const topMembers = Object.entries(memberSpends).map(([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount).slice(0, 5);
    const planBreakdown = Object.entries(planSpends).map(([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount);

    return { thisMonthRev, momGrowth, collectionRate, arpu, totalOutstanding, topMembers, planBreakdown };
  }, [payments, members]);

  const chartData = useMemo(() => {
    const days = {};
    const today = new Date();
    for(let i = 29; i >= 0; i--) { const d = new Date(today); d.setDate(d.getDate() - i); days[d.toISOString().split('T')[0]] = 0; }
    payments.forEach(p => {
      if (p.status === 'Completed') {
        const dateStr = new Date(p.paymentDate).toISOString().split('T')[0];
        if (days[dateStr] !== undefined) days[dateStr] += p.amount;
      }
    });
    return Object.keys(days).map(date => ({ name: new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), val: days[date] }));
  }, [payments]);

  const SVGs = {
    TrendingUp: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"></polyline><polyline points="16 7 22 7 22 13"></polyline></svg>,
    Activity: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>,
    CreditCard: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect><line x1="1" y1="10" x2="23" y2="10"></line></svg>,
    AlertCircle: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>,
    Search: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>,
    Bell: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>,
    ChevronDown: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>,
    Settings: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>,
    EditProfile: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>,
    LogOut: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>,
    UserPlus: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>,
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div style={{ padding: '12px 16px', backgroundColor: isDark ? '#1a1a40' : '#ffffff', border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0'}`, borderRadius: '12px', boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }}>
          <p style={{ margin: '0 0 5px 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{label}</p>
          <p style={{ margin: 0, fontWeight: '800', color: '#3498db', fontSize: '1.1rem' }}>₹{payload[0].value.toLocaleString('en-IN')}</p>
        </div>
      );
    } return null;
  };

  const searchLinks = [
    { name: 'Dashboard Overview', path: '/dashboard', category: 'Overview' },
    { name: 'Add New Member', path: '/members', category: 'Members' },
    { name: 'Member Directory', path: '/members', category: 'Members' },
    { name: 'Membership Plans', path: '/plans', category: 'Members' },
    { name: 'Front Desk QR Scanner', path: '/scanner', category: 'Members' },
    { name: 'Record Payment', path: '/finance', category: 'Finance' },
    { name: 'Revenue Analytics', path: '/revenue', category: 'Finance' },
    { name: 'Attendance Logs', path: '/attendance-logs', category: 'Automation' },
    { name: 'System Alerts', path: '/alerts', category: 'Automation' },
    { name: 'Coaches Management', path: '/coaches', category: 'Operations' },
    { name: 'Inventory Hub', path: '/inventory', category: 'Operations' },
    { name: 'System Settings', path: '/settings', category: 'Admin' },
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
        const fullString = `${link.name} ${link.category}`.toLowerCase();
        return fullString.includes(query) || isFuzzyMatch(query, link.name);
      });

  return (
    <div className={`admin-layout ${theme === 'light' ? 'light' : ''}`}>
      <Sidebar />
      <style>{`
        @keyframes slideDownFaded { 0% { opacity: 0; transform: translateY(-10px) scale(0.98); } 100% { opacity: 1; transform: translateY(0) scale(1); } }
      `}</style>
      <div className="dashboard-container">
        
        <div className="top-nav" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '15px', borderBottom: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #e2e8f0', marginBottom: '25px' }}>
          
          <div style={{ flex: 1 }}></div>

          {/* COMMAND PALETTE TRIGGER */}
          <div style={{ flex: 2, display: 'flex', justifyContent: 'center' }}>
            <button 
              onClick={() => setIsSearchOpen(true)}
              style={{ 
                width: '100%', maxWidth: '350px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                background: isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc', border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #cbd5e1', 
                borderRadius: '100px', padding: '8px 16px', cursor: 'text', transition: 'all 0.2s ease', boxShadow: '0 2px 5px rgba(0,0,0,0.02)'
              }}
              onMouseOver={(e)=>e.currentTarget.style.background = isDark ? 'rgba(255,255,255,0.06)' : '#f1f5f9'}
              onMouseOut={(e)=>e.currentTarget.style.background = isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc'}
            >
              <div style={{ display: 'flex', alignItems: 'center', color: 'var(--text-secondary)' }}>
                <span style={{ marginRight: '10px', display: 'flex' }}>{SVGs.Search}</span>
                <span style={{ fontSize: '0.9rem' }}>Search Command Center...</span>
              </div>
              <div style={{ background: isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0', padding: '2px 8px', borderRadius: '12px', fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 'bold' }}>
                ⌘K
              </div>
            </button>
          </div>

          <div style={{ flex: 1, display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '15px' }}>
            <div ref={notifRef} style={{ position: 'relative' }}>
              <button className="icon-btn glass-panel-soft" onClick={() => setIsNotifOpen(!isNotifOpen)} style={{ position: 'relative' }}>
                {SVGs.Bell}
              </button>
              {isNotifOpen && (
                <div style={{ position: 'absolute', top: 'calc(100% + 10px)', right: 0, width: '320px', background: isDark ? '#1e293b' : '#ffffff', border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #e2e8f0', borderRadius: '12px', boxShadow: '0 10px 25px rgba(0,0,0,0.15)', zIndex: 100, overflow: 'hidden', animation: 'slideDownFaded 0.2s ease-out' }}>
                  <div style={{ padding: '15px', borderBottom: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ color: 'var(--text-primary)' }}>Notifications</strong>
                  </div>
                  <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>No new notifications</div>
                </div>
              )}
            </div>
            
            <div ref={profileRef} style={{ position: 'relative' }}>
              <div className="admin-profile-pill glass-panel-soft" onClick={() => setIsProfileOpen(!isProfileOpen)} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '12px', padding: '6px 15px 6px 6px', border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #e2e8f0' }}>
                <div className="avatar-placeholder" style={{ width: '36px', height: '36px', fontSize: '1.1rem', background: '#3498db', borderRadius: '50%', display: 'flex', alignItems:'center', justifyContent:'center', color: '#fff', border: isDark ? '2px solid #fff' : 'none' }}>
                  {userName.charAt(0).toUpperCase()}
                </div>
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
                    <button style={{ width: '100%', textAlign: 'left', padding: '10px 12px', background: 'transparent', border: 'none', color: 'var(--text-primary)', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem', transition: '0.2s' }} onMouseOver={(e)=>e.currentTarget.style.background=isDark?'rgba(255,255,255,0.05)':'#f1f5f9'} onMouseOut={(e)=>e.currentTarget.style.background='transparent'}>
                      <span style={{color: 'var(--text-secondary)'}}>{SVGs.Settings}</span> Settings
                    </button>
                    <button style={{ width: '100%', textAlign: 'left', padding: '10px 12px', background: 'transparent', border: 'none', color: 'var(--text-primary)', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem', transition: '0.2s', marginTop: '2px' }} onMouseOver={(e)=>e.currentTarget.style.background=isDark?'rgba(255,255,255,0.05)':'#f1f5f9'} onMouseOut={(e)=>e.currentTarget.style.background='transparent'}>
                      <span style={{color: 'var(--text-secondary)'}}>{SVGs.EditProfile}</span> Edit Profile
                    </button>
                  </div>
                  <div style={{ padding: '8px', borderTop: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #f1f5f9' }}>
                    <button onClick={() => { localStorage.clear(); navigate('/login'); }} style={{ width: '100%', textAlign: 'left', padding: '10px 12px', background: 'transparent', border: 'none', color: '#e74c3c', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem', fontWeight: 'bold', transition: '0.2s' }} onMouseOver={(e)=>e.currentTarget.style.background='rgba(231, 76, 60, 0.1)'} onMouseOut={(e)=>e.currentTarget.style.background='transparent'}>
                      {SVGs.LogOut} Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* REST OF CONTENT */}
        <div className="dashboard-header" style={{ marginBottom: '30px' }}>
          <div><h2 style={{textTransform: 'capitalize'}}>Revenue <span>Intelligence</span></h2><p>Financial health and collection metrics.</p></div>
          <div className="header-actions">
            <div className="toggle-group glass-panel-soft" style={{ padding: '4px', display: 'flex', gap: '5px' }}>
              {['7D', '30D', '3M', '1Y'].map(tf => (
                <button key={tf} className={timeFilter === tf ? 'active' : ''} onClick={() => setTimeFilter(tf)} style={{ padding: '8px 15px', borderRadius: '8px', border: 'none', cursor: 'pointer' }}>{tf}</button>
              ))}
            </div>
            <button className="btn-primary" onClick={fetchFinancials} style={{ minWidth: '112px', fontWeight: '700' }}>{loading ? "Syncing..." : "Refresh"}</button>
          </div>
        </div>

        <div className="kpi-grid">
          <div className="kpi-card glass-panel">
            <div className="kpi-header">
              <div className="kpi-text"><span className="kpi-title">This Month Revenue</span><span className="kpi-value">₹{analytics.thisMonthRev.toLocaleString()}</span></div>
              <div className="kpi-icon blue-glow" style={{ padding: '10px', display: 'flex' }}>{SVGs.TrendingUp}</div>
            </div>
            <div className={`kpi-trend ${analytics.momGrowth >= 0 ? 'positive' : 'negative'}`}>{analytics.momGrowth >= 0 ? '↑' : '↓'} {Math.abs(analytics.momGrowth)}% vs Last Month</div>
          </div>
          <div className="kpi-card glass-panel">
            <div className="kpi-header">
              <div className="kpi-text"><span className="kpi-title">Avg Per Member (ARPU)</span><span className="kpi-value">₹{analytics.arpu.toLocaleString()}</span></div>
              <div className="kpi-icon emerald-glow" style={{ padding: '10px', display: 'flex' }}>{SVGs.Activity}</div>
            </div>
            <div className="kpi-trend positive">Monthly active average</div>
          </div>
          <div className="kpi-card glass-panel">
            <div className="kpi-header">
              <div className="kpi-text"><span className="kpi-title">Collection Rate</span><span className="kpi-value">{analytics.collectionRate}%</span></div>
              <div className="kpi-icon green-glow" style={{ padding: '10px', display: 'flex' }}>{SVGs.CreditCard}</div>
            </div>
            <div className="kpi-trend positive">Invoices paid successfully</div>
          </div>
          <div className="kpi-card glass-panel">
            <div className="kpi-header">
              <div className="kpi-text"><span className="kpi-title">Outstanding Dues</span><span className="kpi-value">₹{analytics.totalOutstanding.toLocaleString()}</span></div>
              <div className={`kpi-icon ${analytics.totalOutstanding > 0 ? 'red-glow' : 'green-glow'}`} style={{ padding: '10px', display: 'flex' }}>{SVGs.AlertCircle}</div>
            </div>
            <div className={`kpi-trend ${analytics.totalOutstanding > 0 ? 'negative' : 'positive'}`}>{analytics.totalOutstanding > 0 ? 'Requires follow-up' : 'All clear'}</div>
          </div>
        </div>

        <div className="main-grid">
          <div className="content-card glass-panel">
            <div className="card-header"><h3>Revenue Flow ({timeFilter})</h3></div>
            <div className="chart-wrapper" style={{ height: '300px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs><linearGradient id="colorBlue" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#3498db" stopOpacity={isDark ? 0.4 : 0.15}/><stop offset="95%" stopColor="#3498db" stopOpacity={0}/></linearGradient></defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: isDark ? '#a0a5b1' : '#64748b', fontSize: 12}} />
                  <YAxis axisLine={false} tickLine={false} tickFormatter={(val) => `₹${val/1000}k`} tick={{fill: isDark ? '#a0a5b1' : '#64748b', fontSize: 12}} />
                  <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'rgba(52, 152, 219, 0.2)', strokeWidth: 2 }} />
                  <Area type="monotone" dataKey="val" stroke="#3498db" fillOpacity={1} fill="url(#colorBlue)" strokeWidth={3} activeDot={{ r: 6, strokeWidth: 0, fill: '#fff' }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="content-card glass-panel">
            <div className="card-header"><h3>Revenue By Plan</h3></div>
            <div className="chart-wrapper" style={{ height: '300px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.planBreakdown} layout="vertical" margin={{ left: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"} />
                  <XAxis type="number" axisLine={false} tickLine={false} tickFormatter={(val) => `${val/1000}k`} tick={{fill: isDark ? '#a0a5b1' : '#64748b', fontSize: 11}} />
                  <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{fill: isDark ? '#fff' : '#0f172a', fontSize: 12, fontWeight: 'bold'}} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' }} />
                  <Bar dataKey="amount" radius={[0, 8, 8, 0]} barSize={25}>{analytics.planBreakdown.map((entry, index) => <Cell key={`cell-${index}`} fill={['#f1c40f', '#2ecc71', '#9b59b6', '#3498db'][index % 4]} />)}</Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="content-card glass-panel" style={{ marginTop: '25px' }}>
           <div className="card-header"><h3>Top Paying Members</h3></div>
           <div className="table-responsive">
              <table className="saas-table">
                <thead><tr><th>Rank</th><th>Member Name</th><th>Total Contributed</th><th>Status</th></tr></thead>
                <tbody>
                  {analytics.topMembers.length > 0 ? analytics.topMembers.map((m, idx) => (
                    <tr key={idx}>
                      <td style={{ color: 'var(--text-secondary)', fontWeight: 'bold' }}>#{idx + 1}</td>
                      <td className="user-cell"><div className="avatar-placeholder">{m.name.charAt(0).toUpperCase()}</div><strong className="bold-cell">{m.name}</strong></td>
                      <td className="bold-cell" style={{ color: '#2ecc71' }}>₹{m.amount.toLocaleString()}</td>
                      <td><span className="status-badge paid">VIP Customer</span></td>
                    </tr>
                  )) : <tr><td colSpan="4" className="text-center muted-cell">No data available.</td></tr>}
                </tbody>
              </table>
           </div>
        </div>

      </div>

      {/*  COMMAND PALETTE MODAL */}
      {/* UPGRADED SMART COMMAND PALETTE MODAL */}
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

export default Revenue;
