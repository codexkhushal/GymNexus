import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import AdminTopBar from './AdminTopBar';
import Sidebar from './Sidebar'; 
import '../styles/Dashboard.css';
import api from "../services/api";

const Dashboard = () => {
  const [theme, setTheme] = useState(localStorage.getItem('gymTheme') || 'light'); 
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(new Date()); 
  const navigate = useNavigate();
  
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  const searchInputRef = useRef(null);

  const userRole = localStorage.getItem('userRole') || 'ADMIN'; 
  const rawEmail = localStorage.getItem('userEmail') || 'admin@gymnexus.com';
  const userName = rawEmail.split('@')[0];

  const [kpiStats, setKpiStats] = useState({ total: 0, active: 0, revenue: 0, pending: 0, checkinsToday: 0 });
  const [planDistribution, setPlanDistribution] = useState([]);
  
  const [allPayments, setAllPayments] = useState([]); 
  const [financeStats, setFinanceStats] = useState({ chartData: [], recentTransactions: [] });
  const [expiringMembers, setExpiringMembers] = useState([]);
  const [chartFilter, setChartFilter] = useState('30D'); 

  const isDark = theme === 'dark';
  const canViewFinance = userRole === 'ADMIN';

  useEffect(() => {
    document.title = "NEXUS — Command Center";
    const handleThemeUpdate = () => setTheme(localStorage.getItem('gymTheme') || 'light');
    window.addEventListener('themeChanged', handleThemeUpdate);
    return () => window.removeEventListener('themeChanged', handleThemeUpdate);
  }, []);

  //  COMMAND PALETTE KEYBOARD SHORTCUT (⌘K / Ctrl+K)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
      }
      if (e.key === 'Escape') {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  // AUTO-FOCUS MODAL INPUT
  useEffect(() => {
    if (isSearchOpen) setTimeout(() => searchInputRef.current?.focus(), 50);
  }, [isSearchOpen]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const formatTimeAgo = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    const diffInSeconds = Math.floor((new Date() - date) / 1000);
    if (diffInSeconds < 60) return `Just now`;
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    return date.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
  };

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      const [mRes, pRes, aRes] = await Promise.all([
        api.get('/members'),
        canViewFinance ? api.get('/payments').catch(() => ({data: []})) : Promise.resolve({ data: [] }),
        api.get('/attendance').catch(() => ({data: []}))
      ]);

      const members = mRes.data || [];
      const payments = pRes.data || [];
      const attendance = aRes.data || [];
      const today = new Date().toISOString().split('T')[0];

      setAllPayments(payments); 

      const nextWeek = new Date();
      nextWeek.setDate(nextWeek.getDate() + 7);
      setExpiringMembers(members.filter(m => m.validUntil && new Date(m.validUntil) <= nextWeek && m.active));

      setKpiStats({
        total: members.length,
        active: members.filter(m => m.active).length,
        revenue: payments.filter(p => p.status === 'Completed').reduce((s, p) => s + (p.amount || 0), 0),
        pending: payments.filter(p => p.status === 'Pending').reduce((s, p) => s + (p.amount || 0), 0),
        checkinsToday: attendance.filter(a => a.date === today).length
      });

      const distMap = {};
      members.forEach(m => {
        const planName = m.membershipPlan?.planName || m.membershipType?.planName || 'No Plan';
        distMap[planName] = (distMap[planName] || 0) + 1;
      });

      const colors = ['#3498db', '#2ecc71', '#f1c40f', '#9b59b6', '#e74c3c'];
      const distArray = Object.keys(distMap).map((key, index) => ({
        name: key, value: distMap[key], color: colors[index % colors.length]
      })).sort((a,b) => b.value - a.value);

      setPlanDistribution(distArray);
      setLastUpdated(new Date()); 
    } catch (error) {
      console.error("Failed to load dashboard data", error);
    } finally {
      setLoading(false);
    }
  }, [canViewFinance]);

  useEffect(() => { fetchDashboardData(); }, [fetchDashboardData]);

  useEffect(() => {
    if (!canViewFinance) return;
    let days = chartFilter === '7D' ? 7 : chartFilter === '15D' ? 15 : chartFilter === '30D' ? 30 : chartFilter === '3M' ? 90 : chartFilter === '6M' ? 180 : 365;

    const dateArray = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      dateArray.push(d.toISOString().split('T')[0]); 
    }

    const dailyMap = {};
    allPayments.filter(p => p.status === 'Completed').forEach(p => {
      if(!p.paymentDate) return;
      const d = new Date(p.paymentDate).toISOString().split('T')[0];
      dailyMap[d] = (dailyMap[d] || 0) + (p.amount || 0);
    });

    const flow = dateArray.map(dateStr => {
      const dObj = new Date(dateStr);
      return {
        name: days > 90 ? dObj.toLocaleDateString("en-US", { month: "short" }) : dObj.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        fullDate: dateStr,
        val: dailyMap[dateStr] || 0 
      };
    });

    const sortedTx = [...allPayments].sort((a,b) => new Date(b.paymentDate) - new Date(a.paymentDate));
    setFinanceStats({ chartData: flow, recentTransactions: sortedTx.slice(0, 5) });

  }, [chartFilter, allPayments, canViewFinance]);

  const revenueTarget = 100000;
  const progressPercent = Math.min((kpiStats.revenue / revenueTarget) * 100, 100);

  // PREMIUM LUCIDE SVGS
  const SVGs = {
    TrendingUp: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"></polyline><polyline points="16 7 22 7 22 13"></polyline></svg>,
    MapPin: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 0-18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>,
    Users: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>,
    AlertCircle: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>,
    UserPlus: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>,
    QrCode: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>,
    Plus: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
    CreditCard: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>,
    ChevronDown: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>,
    Settings: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>,
    Edit: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>,
    LogOut: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>,
    Mail: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>,
    CheckCircle: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--text-secondary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>,
    Search: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>,
    Bell: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div style={{ padding: '12px 16px', backgroundColor: isDark ? '#1a1a40' : '#ffffff', border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0'}`, borderRadius: '12px', boxShadow: '0 10px 25px rgba(0,0,0,0.15)' }}>
          <p style={{ margin: '0 0 5px 0', fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 'bold' }}>{label}</p>
          <p style={{ margin: 0, fontWeight: '900', color: '#f1c40f', fontSize: '1.2rem' }}>₹{payload[0].value.toLocaleString('en-IN')}</p>
        </div>
      );
    }
    return null;
  };

  const CustomDonutTooltip = ({ active, payload }) => {
    if (active && payload && payload.length && !payload[0].payload.isPlaceholder) {
      return (
        <div style={{ padding: '10px 15px', backgroundColor: isDark ? '#1a1a40' : '#ffffff', border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0'}`, borderRadius: '10px', boxShadow: '0 8px 20px rgba(0,0,0,0.15)' }}>
           <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
             <span style={{ display: 'inline-block', width: '10px', height: '10px', borderRadius: '50%', background: payload[0].payload.color }}></span>
             <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{payload[0].name}</span>
           </div>
           <div style={{ marginTop: '5px', fontWeight: '900', fontSize: '1.1rem', color: 'var(--text-primary)' }}>{payload[0].value} Members</div>
        </div>
      );
    }
    return null;
  };

  const pieData = useMemo(() => {
    if (planDistribution.length === 1 && planDistribution[0].value > 0) {
      return [...planDistribution, { name: 'Available', value: planDistribution[0].value * 0.15, color: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)', isPlaceholder: true }];
    }
    if (planDistribution.length === 0) return [{ name: 'No Data', value: 1, color: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)', isPlaceholder: true }];
    return planDistribution;
  }, [planDistribution, isDark]);

  const formatYAxis = (tickItem) => {
    if (tickItem >= 1000) return `₹${(tickItem / 1000).toFixed(0)}k`;
    return `₹${tickItem}`;
  };

  // ==========================================
  //  BRAND NEW SMART FUZZY SEARCH ALGORITHM
  // ==========================================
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

  // Lightweight fuzzy matching logic (matches "pmnt" to "payment")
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

  const filteredLinks = searchQuery.trim() === '' 
    ? [] 
    : searchLinks.filter(link => {
        const query = searchQuery.toLowerCase();
        const fullString = `${link.name} ${link.category} ${link.keywords}`.toLowerCase();
        
        // Return true if it's a direct substring match, OR if it passes the fuzzy spelling check
        return fullString.includes(query) || isFuzzyMatch(query, link.name);
      });

  return (
    <div className={`admin-layout ${theme === 'light' ? 'light' : ''}`}>
      <Sidebar />

      {/*  EMBEDDED STYLES FOR MODERN ANIMATIONS */}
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
        .quick-action-card {
          transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .quick-action-card:hover {
          transform: translateY(-2px) scale(1.02);
          box-shadow: 0 10px 25px rgba(0,0,0,0.05);
        }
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
          notificationMessage={kpiStats.pending > 0 ? 'Pending payments need review.' : 'All caught up for now.'}
          showNotificationDot={kpiStats.pending > 0}
        />

        {/* HEADER */}
        <div className="dashboard-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '15px' }}>
          <div>
            <h2 style={{ margin: '0 0 5px 0', fontSize: '2rem' }}>{getGreeting()}, <span style={{ color: '#3498db' }}>{userName}</span></h2>
            <p style={{ margin: 0, color: 'var(--text-secondary)' }}>Here is what's happening at your gym today.</p>
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
              Last updated: {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
            <button className="btn-primary" onClick={fetchDashboardData} disabled={loading} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 20px' }}>
              <svg className={loading ? "spin-icon" : ""} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" /></svg>
              {loading ? "Syncing..." : "Refresh Data"}
            </button>
          </div>
        </div>

        {/* KPI GRID */}
        <div className="kpi-grid">
          {canViewFinance && (
            <div className="kpi-card glass-panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div className="kpi-header">
                <div className="kpi-text"><span className="kpi-title">Total Revenue</span><span className="kpi-value">₹{kpiStats.revenue.toLocaleString()}</span></div>
                <div className="kpi-icon blue-glow">{SVGs.TrendingUp}</div>
              </div>
              <div className="kpi-trend positive" style={{display:'inline-flex', alignItems:'center', gap:'5px'}}><span style={{fontWeight: 'bold'}}>+12% this month</span></div>
            </div>
          )}
          
          <div className="kpi-card glass-panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div className="kpi-header">
              <div className="kpi-text"><span className="kpi-title">Check-ins Today</span><span className="kpi-value">{loading ? '...' : kpiStats.checkinsToday}</span></div>
              <div className="kpi-icon emerald-glow">{SVGs.MapPin}</div>
            </div>
            <div className="kpi-trend positive" style={{display:'inline-flex', alignItems:'center', gap:'5px'}}><span style={{fontWeight: 'bold'}}>High activity</span></div>
          </div>

          <div className="kpi-card glass-panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div className="kpi-header">
              <div className="kpi-text"><span className="kpi-title">Active Members</span><span className="kpi-value">{loading ? '...' : kpiStats.active}</span></div>
              <div className="kpi-icon green-glow">{SVGs.Users}</div>
            </div>
            <div className="kpi-trend positive" style={{display:'inline-flex', alignItems:'center', gap:'5px'}}><span style={{fontWeight: 'bold'}}>+3% vs last week</span></div>
          </div>

          {canViewFinance && (
            <div className="kpi-card glass-panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div className="kpi-header">
                <div className="kpi-text"><span className="kpi-title">Pending Payments</span><span className="kpi-value">₹{kpiStats.pending.toLocaleString()}</span></div>
                <div className={`kpi-icon ${kpiStats.pending > 0 ? 'red-glow' : 'green-glow'}`}>{SVGs.AlertCircle}</div>
              </div>
              <div className={`kpi-trend ${kpiStats.pending > 0 ? 'negative' : 'positive'}`} style={{display:'inline-flex', alignItems:'center', gap:'5px'}}>
                <span style={{fontWeight: 'bold'}}>{kpiStats.pending > 0 ? 'Collection required' : 'All clear'}</span>
              </div>
            </div>
          )}
        </div>

        <div className="main-grid" style={{ gridTemplateColumns: '1.4fr 0.8fr', alignItems: 'start' }}>
          
          {/* LEFT COLUMN */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            
            {/*  UPGRADED AREA CHART (SMOOTH CURVES + DROPSHADOW) */}
            {canViewFinance ? (
              <div className="content-card glass-panel">
                <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px' }}>
                  <h3 style={{ margin: 0 }}>Revenue Analytics</h3>
                  
                  <select 
                    value={chartFilter} 
                    onChange={(e) => setChartFilter(e.target.value)} 
                    style={{ padding: '8px 15px', borderRadius: '8px', border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #cbd5e1', background: isDark ? 'rgba(0,0,0,0.2)' : '#f8fafc', color: 'var(--text-primary)', outline: 'none', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 'bold' }}
                  >
                    <option value="7D" style={{color: 'black'}}>Last 7 Days</option>
                    <option value="15D" style={{color: 'black'}}>Last 15 Days</option>
                    <option value="30D" style={{color: 'black'}}>Last 30 Days</option>
                    <option value="3M" style={{color: 'black'}}>Last 3 Months</option>
                    <option value="6M" style={{color: 'black'}}>Last 6 Months</option>
                    <option value="1Y" style={{color: 'black'}}>This Year</option>
                  </select>
                </div>
                
                <div className="chart-wrapper" style={{ height: '300px', marginTop: '20px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={financeStats.chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#f1c40f" stopOpacity={isDark ? 0.15 : 0.1}/>
                          <stop offset="95%" stopColor="#f1c40f" stopOpacity={0}/>
                        </linearGradient>
                        <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
                          <feDropShadow dx="0" dy="5" stdDeviation="5" floodColor="#f1c40f" floodOpacity="0.3" />
                        </filter>
                      </defs>
                      <CartesianGrid strokeDasharray="4 4" vertical={false} stroke={isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"} />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} minTickGap={20} tick={{fill: isDark ? '#a0a5b1' : '#64748b', fontSize: 11, fontWeight: 600}} dy={10} />
                      <YAxis axisLine={false} tickLine={false} tickFormatter={formatYAxis} tick={{fill: isDark ? '#a0a5b1' : '#64748b', fontSize: 11, fontWeight: 600}} dx={-10} />
                      <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'rgba(241,196,15,0.3)', strokeWidth: 1, strokeDasharray: '4 4' }} />
                      
                      {/* Smooth curves (monotone) and shadow filter */}
                      <Area 
                        type="monotone" 
                        dataKey="val" 
                        stroke="#f1c40f" 
                        fillOpacity={1} 
                        fill="url(#colorRevenue)" 
                        strokeWidth={3} 
                        activeDot={{ r: 6, strokeWidth: 2, stroke: isDark ? '#1e293b' : '#fff', fill: '#f1c40f' }} 
                        animationDuration={1500} 
                        style={{ filter: 'url(#shadow)' }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            ) : (
              <div className="content-card glass-panel lock-screen" style={{ height: '350px' }}>
                <span className="lock-icon" style={{ fontSize: '3rem', marginBottom: '15px' }}>🔒</span>
                <h3 style={{ margin: '0 0 10px 0' }}>Finance Restricted</h3>
                <p style={{ color: 'var(--text-secondary)' }}>You do not have permission to view revenue analytics.</p>
              </div>
            )}

            {/* TRANSACTIONS TABLE */}
            {canViewFinance && (
              <div className="content-card glass-panel">
                <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ margin: 0 }}>Recent Transactions</h3>
                  <button onClick={() => navigate('/finance')} style={{ background: 'transparent', border: 'none', color: '#3498db', fontWeight: 'bold', cursor: 'pointer', fontSize: '0.85rem' }}>View All ❯</button>
                </div>
                <div className="table-responsive" style={{ marginTop: '15px' }}>
                  <table className="saas-table">
                    <thead><tr><th>Member</th><th>Amount</th><th>Plan</th><th>Time</th><th>Status</th></tr></thead>
                    <tbody>
                      {financeStats.recentTransactions.length > 0 ? financeStats.recentTransactions.map((tx, idx) => (
                        <tr key={idx} className="hover-row">
                          <td className="user-cell">
                            <div className="avatar-placeholder" style={{ width: '32px', height: '32px', fontSize: '0.85rem', background: isDark ? 'rgba(52, 152, 219, 0.1)' : '#e0f2fe', color: '#3498db' }}>
                               {tx.member?.photoBase64 ? <img src={tx.member.photoBase64} alt="" style={{width:'100%', height:'100%', objectFit:'cover'}}/> : (tx.member?.fullName?.charAt(0).toUpperCase() || '?')}
                            </div>
                            <strong className="bold-cell">{tx.member?.fullName || 'Unknown'}</strong>
                          </td>
                          <td><strong style={{ color: 'var(--text-primary)' }}>₹{tx.amount?.toLocaleString()}</strong></td>
                          <td><span className="plan-badge premium" style={{ padding: '4px 8px', fontSize: '0.7rem' }}>{tx.plan?.planName || 'Manual'}</span></td>
                          <td className="muted-cell" style={{ fontSize: '0.8rem' }}>{formatTimeAgo(tx.paymentDate)}</td>
                          <td><span className={`status-badge ${tx.status === 'Completed' ? 'paid' : 'overdue'}`}>● {tx.status}</span></td>
                        </tr>
                      )) : <tr><td colSpan="5" style={{textAlign: "center", padding: "30px", color: "var(--text-secondary)"}}>No recent transactions.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            
            {/* UPGRADED QUICK ACTIONS (PASTEL ICONS + HOVER CARDS) */}
            <div className="content-card glass-panel" style={{ padding: '25px' }}>
              <h4 style={{ margin: '0 0 15px 0', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '1px', fontSize: '0.8rem' }}>Quick Actions</h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <button className="quick-action-card" onClick={() => navigate('/members')} style={{ padding: '18px 10px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', background: isDark ? 'rgba(255,255,255,0.02)' : '#ffffff', border: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #e2e8f0', borderRadius: '16px', color: 'var(--text-primary)', cursor: 'pointer' }}>
                   <div style={{ background: 'rgba(52, 152, 219, 0.1)', color: '#3498db', padding: '12px', borderRadius: '50%' }}>{SVGs.UserPlus}</div> 
                   <span style={{fontSize: '0.85rem', fontWeight: 'bold'}}>Add Member</span>
                </button>
                <button className="quick-action-card" onClick={() => navigate('/scanner')} style={{ padding: '18px 10px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', background: isDark ? 'rgba(255,255,255,0.02)' : '#ffffff', border: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #e2e8f0', borderRadius: '16px', color: 'var(--text-primary)', cursor: 'pointer' }}>
                   <div style={{ background: 'rgba(46, 204, 113, 0.1)', color: '#2ecc71', padding: '12px', borderRadius: '50%' }}>{SVGs.QrCode}</div> 
                   <span style={{fontSize: '0.85rem', fontWeight: 'bold'}}>Scan QR</span>
                </button>
                <button className="quick-action-card" onClick={() => navigate('/plans')} style={{ padding: '18px 10px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', background: isDark ? 'rgba(255,255,255,0.02)' : '#ffffff', border: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #e2e8f0', borderRadius: '16px', color: 'var(--text-primary)', cursor: 'pointer' }}>
                   <div style={{ background: 'rgba(155, 89, 182, 0.1)', color: '#9b59b6', padding: '12px', borderRadius: '50%' }}>{SVGs.Plus}</div> 
                   <span style={{fontSize: '0.85rem', fontWeight: 'bold'}}>New Plan</span>
                </button>
                <button className="quick-action-card" onClick={() => navigate('/attendance-logs')} style={{ padding: '18px 10px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', background: isDark ? 'rgba(255,255,255,0.02)' : '#ffffff', border: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #e2e8f0', borderRadius: '16px', color: 'var(--text-primary)', cursor: 'pointer' }}>
                   <div style={{ background: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b', padding: '12px', borderRadius: '50%' }}>{SVGs.MapPin}</div> 
                   <span style={{fontSize: '0.85rem', fontWeight: 'bold'}}>Log Attendance</span>
                </button>
              </div>
            </div>

            {/* REVENUE TARGET WIDGET */}
            {canViewFinance && (
              <div className="content-card glass-panel" style={{ padding: '25px' }}>
                <div className="card-header" style={{ marginBottom: '15px' }}><h3 style={{ margin: 0 }}>Revenue Target</h3></div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', alignItems: 'flex-end' }}>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 'bold' }}>₹{kpiStats.revenue.toLocaleString()} <span style={{fontWeight:'normal', opacity:0.6}}>/ ₹{revenueTarget.toLocaleString()}</span></span>
                    <span style={{ fontWeight: '900', color: 'var(--text-primary)', fontSize: '1.2rem' }}>{progressPercent.toFixed(1)}%</span>
                  </div>
                  <div style={{ width: '100%', height: '10px', background: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)', borderRadius: '10px', overflow: 'hidden', marginBottom: '12px' }}>
                     <div style={{ width: `${progressPercent}%`, height: '100%', background: '#f1c40f', borderRadius: '10px', boxShadow: '0 0 10px rgba(241,196,15,0.5)' }}></div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    <span>₹{(revenueTarget - kpiStats.revenue > 0 ? revenueTarget - kpiStats.revenue : 0).toLocaleString()} remaining</span>
                    <span>Milestone: 1L</span>
                  </div>
                </div>
              </div>
            )}

            {/*  UPGRADED PLAN DISTRIBUTION (Spaced Legend) */}
            <div className="content-card glass-panel text-center">
              <div className="card-header"><h3 style={{ margin: 0 }}>Plan Distribution</h3></div>
              <div className="donut-wrapper" style={{ height: '200px', marginTop: '10px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={70} outerRadius={90} paddingAngle={8} dataKey="value" stroke="none" animationDuration={1500}>
                      {pieData.map((entry, index) => <Cell key={index} fill={entry.color} />)}
                    </Pie>
                    <Tooltip content={<CustomDonutTooltip />} cursor={false} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="donut-center" style={{ display: 'flex', flexDirection: 'column' }}>
                  <strong style={{ fontSize: '1.8rem', color: 'var(--text-primary)', lineHeight: 1 }}>{loading ? '...' : kpiStats.total}</strong>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Members</span>
                </div>
              </div>
              <div className="distribution-legend" style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '20px', paddingTop: '20px', borderTop: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #e2e8f0' }}>
                {planDistribution.map((item, i) => (
                  <div key={i} className="legend-item" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.9rem', padding: '8px 12px', background: isDark ? 'rgba(0,0,0,0.2)' : '#f8fafc', borderRadius: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      <span className="dot" style={{ width: '10px', height: '10px', borderRadius: '50%', marginRight: '10px', background: item.color }}></span>
                      <span className="legend-name" style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>{item.name}</span>
                    </div>
                    <span className="legend-value" style={{ fontWeight: 900, color: 'var(--text-primary)' }}>{item.value} <span style={{fontSize:'0.7rem', fontWeight:'normal', color:'var(--text-secondary)'}}>({Math.round((item.value/kpiStats.total)*100)}%)</span></span>
                  </div>
                ))}
              </div>
            </div>

            {/* EXPIRING MEMBERS */}
            <div className="content-card glass-panel" style={{ flex: 1 }}>
              <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0 }}>Expiring Soon</h3>
                <span style={{ background: 'rgba(231, 76, 60, 0.1)', color: '#e74c3c', padding: '4px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 'bold' }}>Next 7 Days</span>
              </div>
              <div className="expiring-list" style={{ marginTop: '20px' }}>
                {expiringMembers.length > 0 ? expiringMembers.map(m => (
                  <div key={m.id} className="glass-panel-soft" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 15px', borderRadius: '12px', marginBottom: '10px', borderLeft: '4px solid #e74c3c', transition: '0.2s' }}>
                    <div>
                      <strong style={{ display: 'block', fontSize: '0.95rem', color: 'var(--text-primary)' }}>{m.fullName}</strong>
                      <span className="status-badge overdue" style={{ fontSize: '0.7rem', background: 'transparent', padding: 0, marginTop: '2px' }}>Exp: {new Date(m.validUntil).toLocaleDateString()}</span>
                    </div>
                    <button style={{ background: 'rgba(52, 152, 219, 0.1)', color: '#3498db', border: 'none', borderRadius: '8px', padding: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.75rem', fontWeight: 'bold' }}>
                      {SVGs.Mail} Remind
                    </button>
                  </div>
                )) : (
                  <div style={{ textAlign: 'center', padding: '40px 10px' }}>
                    {SVGs.CheckCircle}
                    <strong style={{ display: 'block', color: 'var(--text-primary)', marginBottom: '5px', fontSize: '1.1rem' }}>All Clear!</strong>
                    <p className="muted-cell" style={{ fontSize: '0.9rem', margin: 0 }}>No memberships expiring this week.</p>
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>
      </div>

      {isSearchOpen && (
        <div 
          style={{ position: 'fixed', inset: 0, zIndex: 99999, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(5px)', display: 'flex', justifyContent: 'center', paddingTop: '10vh' }}
          onClick={() => setIsSearchOpen(false)}
        >
          <div 
            style={{ width: '100%', maxWidth: '650px', maxHeight: '70vh', background: isDark ? '#1e293b' : '#ffffff', borderRadius: '20px', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)', border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #e2e8f0', overflow: 'hidden', animation: 'slideDownFaded 0.2s ease-out', display: 'flex', flexDirection: 'column' }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Search Input Header */}
            <div style={{ display: 'flex', alignItems: 'center', padding: '20px 25px', borderBottom: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #f1f5f9' }}>
              <span style={{ color: '#3498db', marginRight: '15px' }}>{SVGs.Search}</span>
              <input 
                ref={searchInputRef}
                type="text" 
                placeholder="Search functions, pages, or settings..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ width: '100%', background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: '1.15rem' }}
              />
              <button onClick={() => setIsSearchOpen(false)} style={{ background: isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0', border: 'none', borderRadius: '6px', padding: '4px 8px', fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 'bold', cursor: 'pointer' }}>ESC</button>
            </div>
            
            {/* Search Results Area */}
            <div style={{ padding: '15px', overflowY: 'auto', flex: 1 }}>
              {searchQuery.trim() === '' ? (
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
                  <p style={{ margin: 0, fontSize: '0.9rem' }}>We couldn't find anything matching "{searchQuery}"</p>
                </div>
              )}
            </div>
            
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
