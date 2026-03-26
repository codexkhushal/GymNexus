import React, { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api"; 
import Sidebar from "./Sidebar";
import "../styles/Dashboard.css"; 

const PaymentsPage = () => {
  const [theme, setTheme] = useState(localStorage.getItem('gymTheme') || 'light');
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All'); 
  const [localSearchTerm, setLocalSearchTerm] = useState('');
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
  const isDark = theme === 'dark';

  useEffect(() => {
    document.title = "Payment History — NEXUS";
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

  const fetchPayments = useCallback(async () => {
    try {
      setLoading(true);
      const [paymentsResponse, membersResponse] = await Promise.all([
        api.get("/payments"),
        api.get("/members")
      ]);
      const paymentRows = (paymentsResponse.data || []).sort((a, b) => new Date(b.paymentDate) - new Date(a.paymentDate));
      const memberRows = membersResponse.data || [];
      const pendingBalanceRows = memberRows
        .filter((member) => ((member.totalFee || 0) - (member.paidAmount || 0)) > 0)
        .map((member) => ({
          id: `balance-${member.id}`,
          member,
          plan: member.membershipType,
          amount: (member.totalFee || 0) - (member.paidAmount || 0),
          paymentDate: member.validUntil ? new Date(member.validUntil).toISOString() : new Date().toISOString(),
          paymentMethod: member.paymentMethod || "Pending",
          status: member.validUntil && new Date(member.validUntil) < new Date() ? "Overdue" : "Pending",
        }));
      setPayments([...pendingBalanceRows, ...paymentRows]);
    } catch (error) {
      console.error("Error fetching payments:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchPayments(); }, [fetchPayments]);

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const options = { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    return new Date(dateString).toLocaleDateString('en-IN', options);
  };

  const handleExport = () => {
    if (payments.length === 0) return alert("No data to export.");
    const headers = ["Transaction ID,Member Name,Plan,Amount,Method,Date,Status"];
    const csvData = payments.map(p => {
      const date = new Date(p.paymentDate).toLocaleDateString('en-IN');
      const member = p.member?.fullName || 'Unknown';
      const plan = p.plan?.planName || 'Manual';
      const method = p.paymentMethod || 'System';
      return `TXT-${p.id},"${member}","${plan}",${p.amount},"${method}",${date},${p.status}`;
    });
    const blob = new Blob([headers.join('\n') + '\n' + csvData.join('\n')], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('href', url);
    a.setAttribute('download', `Nexus_Payments_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const filteredPayments = payments.filter(p => {
    const paymentStatus = (p.status || '').toLowerCase();
    const matchesFilter = filter === 'All' || paymentStatus === filter.toLowerCase();
    const matchesSearch = p.member?.fullName?.toLowerCase().includes(localSearchTerm.toLowerCase()) || 
                          p.id?.toString().includes(localSearchTerm);
    return matchesFilter && matchesSearch;
  });

  const inputBorder = isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #cbd5e1';

  const SVGs = {
    Search: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>,
    Bell: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>,
    ChevronDown: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>,
    Settings: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>,
    EditProfile: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>,
    LogOut: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>,
    UserPlus: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>,
    CreditCard: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>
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
        
        {/*  INJECTED PREMIUM TOP NAV */}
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

        <div className="dashboard-header" style={{ marginBottom: '30px' }}>
          <div>
            <h2 style={{textTransform: 'capitalize'}}>Payment <span>History</span></h2>
            <p>Track all membership transactions and revenue.</p>
          </div>
        </div>

        <div className="main-grid">
          <div className="content-card glass-panel" style={{ gridColumn: '1 / -1', minHeight: '60vh', padding: 0 }}>
            
            <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px', borderBottom: inputBorder }}>
              <h3 style={{ margin: 0 }}>Recent Transactions</h3>
              
              {/* FIXED: SEARCH BAR ALIGNMENT */}
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <div className="search-shell compact" style={{ width: '280px' }}>
                  <span className="search-shell-icon">{SVGs.Search}</span>
                  <input 
                    type="text" 
                    placeholder="Search member or ID..." 
                    value={localSearchTerm} 
                    onChange={(e) => setLocalSearchTerm(e.target.value)} 
                  />
                  <span className="search-shell-meta">CTRL K</span>
                </div>

                <select 
                  value={filter} 
                  onChange={(e) => setFilter(e.target.value)}
                  style={{ padding: '8px 15px', borderRadius: '8px', border: inputBorder, background: isDark ? 'rgba(0,0,0,0.1)' : '#fff', color: 'var(--text-primary)', outline: 'none', cursor: 'pointer' }}
                >
                  <option value="All" style={{color: 'black'}}>All Statuses</option>
                  <option value="Completed" style={{color: 'black'}}>Completed</option>
                  <option value="Pending" style={{color: 'black'}}>Pending</option>
                  <option value="Overdue" style={{color: 'black'}}>Overdue</option>
                </select>

                <button className="btn-secondary" onClick={fetchPayments} disabled={loading} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '8px 15px', background: isDark ? 'rgba(255,255,255,0.08)' : '#ffffff', border: inputBorder, color: 'var(--text-primary)', fontWeight: '700' }}>
                  <svg className={loading ? "spin-icon" : ""} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" /></svg>
                  Refresh
                </button>
                
                <button className="btn-primary" onClick={handleExport} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '8px 15px', fontSize: '0.85rem' }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>
                  EXPORT / PRINT
                </button>
              </div>
            </div>
            
            <div className="table-responsive" style={{ marginTop: '0' }}>
              {loading ? (
                <div style={{ padding: '80px 20px', textAlign: 'center' }}>
                   <svg className="spin-icon" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#f1c40f" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: '15px' }}><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>
                   <h3 style={{ margin: '0 0 5px 0', color: 'var(--text-primary)' }}>Loading Data...</h3>
                </div>
              ) : (
                <table className="saas-table">
                  <thead>
                    <tr>
                      <th style={{ paddingLeft: '20px' }}>TXN ID</th>
                      <th>Member Name</th>
                      <th>Plan</th>
                      <th>Amount</th>
                      <th>Date</th>
                      <th>Method</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPayments.length > 0 ? (
                      filteredPayments.map((payment) => (
                      <tr key={payment.id}>
                          <td className="muted-cell" style={{ paddingLeft: '20px' }}>#TXT-{payment.id}</td>
                          <td className="user-cell">
                            <div className="avatar-placeholder" style={{ width: '30px', height: '30px', fontSize: '0.8rem', background: '#3498db' }}>
                                {payment.member?.fullName?.charAt(0).toUpperCase() || '?'}
                            </div>
                            <strong className="bold-cell" style={{ color: 'var(--text-primary)' }}>{payment.member ? payment.member.fullName : "Unknown Member"}</strong>
                          </td>
                          <td>
                            <span className="plan-badge premium">
                              {payment.plan ? payment.plan.planName : "Unknown Plan"}
                            </span>
                          </td>
                          <td className="bold-cell" style={{ color: 'var(--text-primary)' }}>₹{payment.amount}</td>
                          <td className="muted-cell">{formatDate(payment.paymentDate)}</td>
                          <td style={{ color: 'var(--text-primary)' }}>{payment.paymentMethod || "System"}</td>
                          <td>
                            {(() => {
                              const status = (payment.status || "").toLowerCase();
                              const isBalanceRow = String(payment.id).startsWith("balance-");
                              const displayStatus = payment.status || (isBalanceRow ? "Pending" : "Completed");
                              const badgeClass = status === "completed" ? "paid" : status === "pending" ? "pending" : "overdue";
                              return <span className={`status-badge ${badgeClass}`}>● {displayStatus}</span>;
                            })()}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="7" style={{textAlign: "center", padding: "80px 20px"}}>
                          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--text-secondary)', marginBottom: '15px' }}><rect x="2" y="5" width="20" height="14" rx="2" /><line x1="2" y1="10" x2="22" y2="10" /></svg>
                          <h3 style={{ margin: '0 0 5px 0', color: 'var(--text-primary)' }}>No transactions found</h3>
                          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>Try adjusting your search or filter criteria.</p>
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

export default PaymentsPage;
