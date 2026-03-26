import React, { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import AdminTopBar from "./AdminTopBar";
import Sidebar from "./Sidebar";
import StatusBanner from "./StatusBanner";
import "../styles/Dashboard.css";

const Invoices = () => {
  const [theme, setTheme] = useState(localStorage.getItem('gymTheme') || 'light');
  const isDark = theme === 'dark';
  const navigate = useNavigate();
  
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  
  const searchInputRef = useRef(null);

  const rawEmail = localStorage.getItem('userEmail') || 'admin@gymnexus.com';
  const userName = rawEmail.split('@')[0];
  const userRole = localStorage.getItem('userRole') || 'ADMIN';

  // --- MAIN PAGE STATE ---
  const [invoices, setInvoices] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);
  const [localSearchTerm, setLocalSearchTerm] = useState("");
  const [activeDropdown, setActiveDropdown] = useState(null); 

  // --- DRAWER STATE ---
  const [selectedMember, setSelectedMember] = useState(null);
  const [memberInvoices, setMemberInvoices] = useState([]);
  const [drawerLoading, setDrawerLoading] = useState(false);
  const [drawerFilter, setDrawerFilter] = useState("All");

  // --- MODAL STATES ---
  const [activeModal, setActiveModal] = useState(null); 
  const [targetInvoice, setTargetInvoice] = useState(null);

  // --- NEW INVOICE FORM STATE ---
  const [newBill, setNewBill] = useState({
    amount: '', paymentDate: '', method: 'UPI', status: 'Pending'
  });

  const SVGs = {
    Search: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>,
    Bell: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>,
    ChevronDown: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>,
    Settings: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1 0-2.83 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>,
    EditProfile: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>,
    LogOut: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>,
    UserPlus: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>,
    CreditCard: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>,
    More: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/></svg>,
    Download: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>,
    Mail: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>,
    Eye: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
  };

  useEffect(() => {
    document.title = "Invoice Management — NEXUS";
    const handleThemeUpdate = () => setTheme(localStorage.getItem('gymTheme') || 'light');
    window.addEventListener('themeChanged', handleThemeUpdate);
    const handleClickOutside = (e) => {
      if (!e.target.closest('.dropdown-container')) setActiveDropdown(null);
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
      if (e.key === 'Escape') { setIsSearchOpen(false); }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => { if (isSearchOpen) setTimeout(() => searchInputRef.current?.focus(), 50); }, [isSearchOpen]);

  // ================= API CALLS =================

  const fetchAllInvoices = async () => {
    try {
      setLoading(true);
      const [paymentsRes, membersRes] = await Promise.all([
        api.get("/payments"),
        api.get("/members")
      ]);
      setInvoices(paymentsRes.data || []);
      setMembers(membersRes.data || []);
    } catch (error) {
      console.error("Error fetching payments:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAllInvoices(); }, []);

  const fetchMemberHistory = async (member) => {
    try {
      setDrawerLoading(true);
      setSelectedMember(member);
      const res = await api.get(`/payments/member/${member.id}`);
      setMemberInvoices(res.data || []);
      
      const today = new Date().toISOString().split('T')[0];
      setNewBill({
        amount: member.membershipType?.amount || member.totalFee || '',
        paymentDate: today,
        method: 'UPI',
        status: 'Pending'
      });
    } catch (error) {
      console.error("Error fetching member history:", error);
    } finally {
      setDrawerLoading(false);
    }
  };

  const handleGenerateInvoice = async (e) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const payload = {
        memberId: selectedMember.id,
        planId: selectedMember.membershipType?.id,
        amount: parseFloat(newBill.amount),
        paymentDate: newBill.paymentDate,
        paymentMethod: newBill.method,
        status: newBill.status
      };
      
      await api.post('/payments', payload);
      fetchMemberHistory(selectedMember);
      fetchAllInvoices();
      setFeedback({ type: 'success', text: "Invoice created successfully." });
    } catch (error) {
      setFeedback({ type: 'error', text: "Invoice could not be created." });
    }
  };

  const handleRecordPayment = async () => {
    const pendingInvoices = memberInvoices.filter(i => i.status === 'Pending').sort((a, b) => new Date(a.paymentDate) - new Date(b.paymentDate));
    
    if (pendingInvoices.length === 0) {
      setFeedback({ type: 'error', text: "There are no pending bills for this member." });
      return;
    }
    const oldestPending = pendingInvoices[0];

    if (window.confirm(`Mark Bill INV-${oldestPending.id} as Completed?`)) {
      try {
        await api.put(`/payments/${oldestPending.id}/status`, { status: 'Completed' });
        fetchMemberHistory(selectedMember);
        fetchAllInvoices();
        setFeedback({ type: 'success', text: `Invoice INV-${oldestPending.id} marked as paid.` });
      } catch (error) {
        setFeedback({ type: 'error', text: "Payment status could not be updated." });
      }
    }
  };

  const handleMarkSpecificPaid = async () => {
    if (!targetInvoice) return;
    if (window.confirm(`Mark Invoice #INV-${targetInvoice.id} as Paid?`)) {
      try {
        await api.put(`/payments/${targetInvoice.id}/status`, { status: 'Completed' });
        setTargetInvoice({ ...targetInvoice, status: 'Completed' });
        fetchMemberHistory(selectedMember);
        fetchAllInvoices();
        setFeedback({ type: 'success', text: `Invoice INV-${targetInvoice.id} marked as paid.` });
      } catch (error) {
        setFeedback({ type: 'error', text: "Payment status could not be updated." });
      }
    }
  };

  const handleSendGmail = () => {
    const email = selectedMember?.email || "";
    const subject = encodeURIComponent(`Invoice #INV-${targetInvoice.id} from NEXUS Gym`);
    
    const rawBody = `=========================================
⚡ NEXUS GYM INVOICE
=========================================
Invoice #: INV-${targetInvoice.id}
Date: ${formatDate(targetInvoice.paymentDate)}

BILLED TO:
${selectedMember?.fullName}
${selectedMember?.email || 'No Email'} | ${selectedMember?.phone || 'No Phone'}

-----------------------------------------
Description                 Amount
-----------------------------------------
${targetInvoice?.plan?.planName || 'Gym Membership'}              ₹${targetInvoice.amount}

-----------------------------------------
Status: ${targetInvoice.status}             TOTAL: ₹${targetInvoice.amount}
=========================================

Hi ${selectedMember?.fullName?.split(' ')[0] || "Member"},

Please find your invoice details above. 
Kindly process this payment at your earliest convenience to avoid interruptions.

Thank you for your business.
— NEXUS Gym Management`;

    const body = encodeURIComponent(rawBody);
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${email}&su=${subject}&body=${body}`;
    window.open(gmailUrl, '_blank');
    setActiveModal(null);
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-IN", { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const resolveMember = (invoice) => {
    if (invoice.member) return invoice.member;
    return members.find((member) => member.id === invoice.memberId) || null;
  };

  const filteredMainInvoices = invoices.filter(inv => {
    const invoiceMember = resolveMember(inv);
    return invoiceMember?.fullName?.toLowerCase().includes(localSearchTerm.toLowerCase()) || String(inv.id).includes(localSearchTerm);
  });

  const filteredDrawerInvoices = drawerFilter === "All" ? memberInvoices : memberInvoices.filter(i => i.status === drawerFilter);

  const kpis = useMemo(() => {
    let billed = 0, paid = 0, outstanding = 0;
    memberInvoices.forEach(inv => {
      billed += parseFloat(inv.amount || 0);
      if (inv.status === 'Completed') paid += parseFloat(inv.amount || 0);
      if (inv.status === 'Pending' || inv.status === 'Failed') outstanding += parseFloat(inv.amount || 0);
    });
    return { billed, paid, outstanding };
  }, [memberInvoices]);

  const inputBg = isDark ? 'rgba(0,0,0,0.2)' : '#ffffff';
  const inputBorder = isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #cbd5e1';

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
    <div className={`admin-layout ${theme === 'light' ? 'light' : ''}`} style={{ overflowX: 'hidden' }}>
      <Sidebar />
      
      <style>{`
        @keyframes slideDownFaded {
          0% { opacity: 0; transform: translateY(-10px) scale(0.98); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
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
        />

        <div className="dashboard-header" style={{ marginBottom: '30px' }}>
          <h2>Invoice <span>Management</span></h2>
          <p>Track all member billing, send reminders, and record payments.</p>
        </div>

        <StatusBanner
          message={feedback?.text}
          tone={feedback?.type}
          style={{ marginBottom: '20px' }}
        />

        <div className="main-grid">
          <div className="content-card glass-panel" style={{ gridColumn: '1 / -1', padding: 0 }}>
            
            <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px', borderBottom: inputBorder }}>
              <h3 style={{ margin: 0 }}>Master Ledger</h3>
              
              <div className="search-shell compact" style={{ width: '300px' }}>
                <span className="search-shell-icon">{SVGs.Search}</span>
                <input type="text" placeholder="Search by name or ID..." value={localSearchTerm} onChange={(e) => setLocalSearchTerm(e.target.value)} />
                <span className="search-shell-meta">CTRL K</span>
              </div>
            </div>

            {loading ? (
              <div style={{ padding: '80px 20px', textAlign: 'center' }}>
                <svg className="spin-icon" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#f1c40f" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: '15px' }}><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>
                <h3 style={{ margin: '0 0 5px 0', color: 'var(--text-primary)' }}>Syncing Ledger...</h3>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="saas-table">
                  <thead>
                    <tr>
                      <th style={{ paddingLeft: '20px' }}>Bill ID</th>
                      <th>Member</th>
                      <th>Date</th>
                      <th>Amount</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right', paddingRight: '20px' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMainInvoices.map(inv => {
                      const invoiceMember = resolveMember(inv);
                      const isOverdue = inv.status === 'Failed' || inv.status === 'Pending';
                      
                      return (
                        <tr key={inv.id} className="hover-row" style={{ borderLeft: isOverdue ? '4px solid #e74c3c' : '4px solid transparent' }}>
                          <td style={{ paddingLeft: '16px' }}><strong style={{ color: 'var(--text-primary)' }}>INV-{String(inv.id).padStart(4, '0')}</strong></td>
                          <td className="user-cell" onClick={() => invoiceMember && fetchMemberHistory(invoiceMember)} style={{ cursor: invoiceMember ? 'pointer' : 'default' }}>
                            <div className="avatar-placeholder" style={{ width: '32px', height: '32px', fontSize: '0.8rem', background: '#3498db' }}>{invoiceMember?.fullName?.charAt(0) || "?"}</div>
                            <span style={{ color: '#3498db', fontWeight: 'bold' }}>{invoiceMember?.fullName || "Unknown Member"}</span>
                          </td>
                          <td style={{ color: isOverdue ? '#e74c3c' : 'var(--text-primary)', fontWeight: isOverdue ? 'bold' : 'normal' }}>{formatDate(inv.paymentDate)}</td>
                          <td><strong style={{ color: isOverdue ? '#e74c3c' : 'var(--text-primary)' }}>₹{inv.amount?.toLocaleString()}</strong></td>
                          <td>
                            <span className={`status-badge ${inv.status === 'Completed' ? 'paid' : inv.status === 'Pending' ? 'pending' : 'overdue'}`}>
                              ● {inv.status}
                            </span>
                          </td>
                          <td style={{ textAlign: 'right', paddingRight: '20px', position: 'relative' }} className="dropdown-container">
                            <button onClick={() => setActiveDropdown(activeDropdown === inv.id ? null : inv.id)} style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: '5px' }}>{SVGs.More}</button>
                            {activeDropdown === inv.id && (
                              <div style={{ position: 'absolute', top: '100%', right: '20px', width: '160px', background: isDark ? '#1e293b' : '#ffffff', border: inputBorder, borderRadius: '8px', boxShadow: '0 10px 25px rgba(0,0,0,0.2)', zIndex: 10 }}>
                                <ul style={{ listStyle: 'none', padding: '5px', margin: 0 }}>
                                  <li onClick={() => { fetchMemberHistory(inv.member); setActiveDropdown(null); }} style={{ padding: '8px 12px', fontSize: '0.85rem', color: 'var(--text-primary)', cursor: 'pointer', borderRadius: '5px', textAlign: 'left', display: 'flex', gap: '8px' }} onMouseOver={(e)=>e.currentTarget.style.background=isDark?'rgba(255,255,255,0.05)':'#f1f5f9'} onMouseOut={(e)=>e.currentTarget.style.background='transparent'}>{SVGs.Eye} View Profile</li>
                                  <li onClick={() => { setTargetInvoice(inv); setActiveModal('preview'); setActiveDropdown(null); }} style={{ padding: '8px 12px', fontSize: '0.85rem', color: 'var(--text-primary)', cursor: 'pointer', borderRadius: '5px', textAlign: 'left', display: 'flex', gap: '8px' }} onMouseOver={(e)=>e.currentTarget.style.background=isDark?'rgba(255,255,255,0.05)':'#f1f5f9'} onMouseOut={(e)=>e.currentTarget.style.background='transparent'}>{SVGs.Download} Preview Bill</li>
                                </ul>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* =========================================================
          MEMBER BILLING PROFILE (SIDE DRAWER)
      ========================================================= */}
      <div style={{ position: 'fixed', top: 0, right: 0, width: '650px', maxWidth: '100vw', height: '100vh', background: isDark ? '#111122' : '#ffffff', boxShadow: '-15px 0 40px rgba(0,0,0,0.3)', zIndex: 9999, borderLeft: inputBorder, display: 'flex', flexDirection: 'column', transform: selectedMember ? 'translateX(0)' : 'translateX(100%)', transition: 'transform 0.3s cubic-bezier(0.25, 1, 0.5, 1)' }}>
        
        {selectedMember && (
          <>
            <div style={{ padding: '25px 30px', borderBottom: inputBorder, background: isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                  <div className="avatar-placeholder" style={{ width: '60px', height: '60px', fontSize: '1.8rem', background: '#3498db', border: '3px solid rgba(52, 152, 219, 0.3)' }}>{selectedMember.fullName?.charAt(0) || "?"}</div>
                  <div>
                    <h2 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.5rem' }}>{selectedMember.fullName || "Unknown Member"}</h2>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginTop: '5px' }}>
                      <span className="muted-cell" style={{ fontSize: '0.8rem' }}>MEM-{String(selectedMember.id).padStart(4, '0')}</span>
                      <span className="plan-badge premium" style={{ fontSize: '0.7rem' }}>{selectedMember.membershipType?.planName || "No Plan"}</span>
                    </div>
                  </div>
                </div>
                <button onClick={() => setSelectedMember(null)} style={{ background: isDark ? 'rgba(255,255,255,0.05)' : '#e2e8f0', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', borderRadius: '50%', width: '35px', height: '35px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>✕</button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '15px' }}>
                <div style={{ background: isDark ? 'rgba(0,0,0,0.3)' : '#fff', padding: '15px', borderRadius: '12px', border: inputBorder }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '5px' }}>Total Billed</div>
                  <strong style={{ fontSize: '1.2rem', color: 'var(--text-primary)' }}>₹{kpis.billed.toLocaleString()}</strong>
                </div>
                <div style={{ background: isDark ? 'rgba(46,204,113,0.1)' : '#ecfdf5', padding: '15px', borderRadius: '12px', border: '1px solid rgba(46,204,113,0.3)' }}>
                  <div style={{ fontSize: '0.75rem', color: '#2ecc71', textTransform: 'uppercase', marginBottom: '5px' }}>Total Paid</div>
                  <strong style={{ fontSize: '1.2rem', color: '#2ecc71' }}>₹{kpis.paid.toLocaleString()}</strong>
                </div>
                <div style={{ background: kpis.outstanding > 0 ? (isDark ? 'rgba(231,76,60,0.1)' : '#fef2f2') : (isDark ? 'rgba(0,0,0,0.3)' : '#fff'), padding: '15px', borderRadius: '12px', border: kpis.outstanding > 0 ? '1px solid rgba(231,76,60,0.3)' : inputBorder }}>
                  <div style={{ fontSize: '0.75rem', color: kpis.outstanding > 0 ? '#e74c3c' : 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '5px' }}>Outstanding</div>
                  <strong style={{ fontSize: '1.2rem', color: kpis.outstanding > 0 ? '#e74c3c' : 'var(--text-primary)' }}>₹{kpis.outstanding.toLocaleString()}</strong>
                </div>
              </div>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '30px' }}>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h3 style={{ margin: 0, color: 'var(--text-primary)' }}>Billing History</h3>
                
                <div style={{ display: 'flex', gap: '10px' }}>
                  <select value={drawerFilter} onChange={(e) => setDrawerFilter(e.target.value)} style={{ padding: '6px 12px', borderRadius: '8px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none', fontSize: '0.85rem' }}>
                    <option value="All">All Invoices</option>
                    <option value="Completed">Completed</option>
                    <option value="Pending">Pending</option>
                  </select>
                  <button onClick={handleRecordPayment} style={{ background: '#2ecc71', color: '#fff', border: 'none', padding: '6px 15px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: '0.85rem' }}>+ Record Payment</button>
                </div>
              </div>

              {drawerLoading ? (
                <div style={{ padding: '40px 20px', textAlign: 'center' }}>
                  <svg className="spin-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#3498db" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: '10px' }}><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>
                </div>
              ) : (
                <div style={{ border: inputBorder, borderRadius: '12px', overflow: 'hidden', marginBottom: '40px' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead style={{ background: isDark ? 'rgba(255,255,255,0.05)' : '#f8fafc', borderBottom: inputBorder }}>
                      <tr>
                        <th style={{ padding: '12px 15px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>ID & Date</th>
                        <th style={{ padding: '12px 15px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Amount</th>
                        <th style={{ padding: '12px 15px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Status</th>
                        <th style={{ padding: '12px 15px', fontSize: '0.8rem', color: 'var(--text-secondary)', textAlign: 'right' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredDrawerInvoices.length > 0 ? filteredDrawerInvoices.map((inv) => {
                        const isOverdue = inv.status === 'Pending' || inv.status === 'Failed';
                        return (
                          <tr key={inv.id} style={{ borderBottom: inputBorder, borderLeft: isOverdue ? '3px solid #e74c3c' : '3px solid transparent', background: isDark ? 'transparent' : '#fff' }}>
                            <td style={{ padding: '12px 15px' }}>
                              <strong style={{ display: 'block', color: 'var(--text-primary)', fontSize: '0.9rem' }}>INV-{String(inv.id).padStart(4, '0')}</strong>
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{formatDate(inv.paymentDate)}</span>
                            </td>
                            <td style={{ padding: '12px 15px', color: isOverdue ? '#e74c3c' : 'var(--text-primary)', fontWeight: 'bold' }}>₹{inv.amount?.toLocaleString()}</td>
                            <td style={{ padding: '12px 15px' }}>
                              <span style={{ fontSize: '0.75rem', padding: '4px 8px', borderRadius: '4px', background: inv.status === 'Completed' ? 'rgba(46,204,113,0.1)' : 'rgba(231,76,60,0.1)', color: inv.status === 'Completed' ? '#2ecc71' : '#e74c3c', fontWeight: 'bold' }}>
                                {inv.status}
                              </span>
                            </td>
                            <td style={{ padding: '12px 15px', textAlign: 'right' }}>
                              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                                <button onClick={() => { setTargetInvoice(inv); setActiveModal('preview'); }} title="Preview PDF" style={{ background: 'transparent', border: 'none', color: '#3498db', cursor: 'pointer' }}>{SVGs.Eye}</button>
                                <button onClick={() => { setTargetInvoice(inv); setActiveModal('email'); }} title="Send via Gmail" style={{ background: 'transparent', border: 'none', color: '#e74c3c', cursor: 'pointer' }}>{SVGs.Mail}</button>
                              </div>
                            </td>
                          </tr>
                        );
                      }) : (
                        <tr><td colSpan="4" style={{ textAlign: 'center', padding: '20px', color: 'var(--text-secondary)' }}>No records found.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {/* --- BOTTOM: GENERATE NEW BILL FORM --- */}
              <div style={{ background: isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc', border: inputBorder, borderRadius: '16px', padding: '25px' }}>
                <h4 style={{ margin: '0 0 20px 0', color: 'var(--text-primary)', fontSize: '1.1rem' }}>Generate New Bill</h4>
                
                <form onSubmit={handleGenerateInvoice}>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '5px', fontWeight: 'bold' }}>Amount (₹)</label>
                      <input type="number" value={newBill.amount} onChange={e => setNewBill({...newBill, amount: e.target.value})} required style={{ width: '100%', padding: '10px', borderRadius: '8px', border: inputBorder, background: inputBg, color: 'var(--text-primary)' }} />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '5px', fontWeight: 'bold' }}>Date</label>
                      <input type="date" value={newBill.paymentDate} onChange={e => setNewBill({...newBill, paymentDate: e.target.value})} required style={{ width: '100%', padding: '10px', borderRadius: '8px', border: inputBorder, background: inputBg, color: 'var(--text-primary)' }} />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '20px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '5px', fontWeight: 'bold' }}>Payment Method</label>
                      <select value={newBill.method} onChange={e => setNewBill({...newBill, method: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: inputBorder, background: inputBg, color: 'var(--text-primary)' }}>
                        <option style={{color:'black'}}>UPI</option><option style={{color:'black'}}>Cash</option><option style={{color:'black'}}>Card</option><option style={{color:'black'}}>Bank Transfer</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '5px', fontWeight: 'bold' }}>Status</label>
                      <select value={newBill.status} onChange={e => setNewBill({...newBill, status: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: inputBorder, background: inputBg, color: 'var(--text-primary)' }}>
                        <option value="Pending" style={{color:'black'}}>Pending (Unpaid)</option><option value="Completed" style={{color:'black'}}>Completed (Paid)</option>
                      </select>
                    </div>
                  </div>

                  <button type="submit" className="btn-primary" style={{ width: '100%', padding: '12px', borderRadius: '10px', fontSize: '1rem', fontWeight: 'bold' }}>Generate Bill</button>
                </form>
              </div>
            </div>
          </>
        )}
      </div>

      {/* DRAWER BACKDROP */}
      {selectedMember && (
        <div onClick={() => setSelectedMember(null)} style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.4)', zIndex: 9998, backdropFilter: 'blur(2px)' }}></div>
      )}

      {/* =========================================================
          ACTION MODALS
      ========================================================= */}
      {activeModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000 }}>
          
          {/* EMAIL/GMAIL MODAL */}
          {activeModal === 'email' && (
            <div className="glass-panel fade-in" style={{ width: '400px', padding: '30px', background: isDark ? '#1a1a40' : '#fff' }}>
              <h3 style={{ margin: '0 0 15px 0', border: 'none', display: 'flex', alignItems: 'center', gap: '10px', color: '#e74c3c' }}>{SVGs.Mail} Send via Gmail</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '20px' }}>Sending to: <strong>{selectedMember?.email || 'No email provided'}</strong></p>
              
              <div style={{ background: isDark ? 'rgba(231,76,60,0.1)' : '#fdf2f2', border: '1px solid rgba(231,76,60,0.3)', padding: '15px', borderRadius: '8px', marginBottom: '25px', fontSize: '0.85rem', color: 'var(--text-primary)', whiteSpace: 'pre-wrap', fontFamily: 'monospace' }}>
                Subject: Invoice #INV-{targetInvoice?.id} from NEXUS Gym<br/><br/>
                Hi {selectedMember?.fullName?.split(' ')[0] || "Member"},{"\n\n"}Your bill INV-{targetInvoice?.id} for ₹{targetInvoice?.amount} is currently {targetInvoice?.status}.{"\n\n"}Please pay at your earliest convenience.{"\n"}— NEXUS Gym
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button onClick={() => setActiveModal(null)} style={{ flex: 1, background: 'transparent', border: '1px solid var(--text-secondary)', color: 'var(--text-primary)', padding: '10px', borderRadius: '8px', cursor: 'pointer' }}>Cancel</button>
                <button onClick={handleSendGmail} disabled={!selectedMember?.email} className="btn-primary" style={{ flex: 1, background: '#e74c3c' }}>Launch Gmail</button>
              </div>
            </div>
          )}

          {/* PREVIEW MODAL */}
          {activeModal === 'preview' && (
            <div className="fade-in" style={{ width: '500px', background: '#fff', borderRadius: '12px', overflow: 'hidden', color: '#000', boxShadow: '0 25px 50px rgba(0,0,0,0.5)' }}>
              <div style={{ padding: '30px', borderBottom: '2px dashed #eee' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <h2 style={{ margin: 0, color: '#f1c40f', fontSize: '1.8rem', fontWeight: '900', letterSpacing: '1px' }}>⚡ NEXUS</h2>
                    <p style={{ margin: 0, fontSize: '0.75rem', color: '#666' }}>123 Fitness Street, Sri Ganganagar</p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <h2 style={{ margin: 0, fontSize: '1.5rem', color: '#333' }}>INVOICE</h2>
                    <p style={{ margin: 0, fontSize: '0.85rem', color: '#666', fontWeight: 'bold' }}>#INV-{targetInvoice?.id}</p>
                  </div>
                </div>
              </div>
              
              <div style={{ padding: '30px' }}>
                <div style={{ marginBottom: '30px' }}>
                  <p style={{ margin: '0 0 5px 0', fontSize: '0.8rem', color: '#666', textTransform: 'uppercase' }}>Billed To:</p>
                  <strong style={{ fontSize: '1.1rem' }}>{selectedMember?.fullName || "Unknown Member"}</strong>
                  <div style={{ fontSize: '0.85rem', color: '#666' }}>{selectedMember?.email} | {selectedMember?.phone}</div>
                </div>

                <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '20px' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '2px solid #eee' }}>
                      <th style={{ padding: '10px', textAlign: 'left', fontSize: '0.85rem', color: '#333' }}>Description</th>
                      <th style={{ padding: '10px', textAlign: 'right', fontSize: '0.85rem', color: '#333' }}>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td style={{ padding: '15px 10px', fontSize: '0.9rem', borderBottom: '1px solid #eee' }}>{targetInvoice?.plan?.planName || 'Gym Membership'}</td>
                      <td style={{ padding: '15px 10px', fontSize: '0.9rem', borderBottom: '1px solid #eee', textAlign: 'right', fontWeight: 'bold' }}>₹{targetInvoice?.amount}</td>
                    </tr>
                  </tbody>
                </table>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px' }}>
                  <div style={{ fontSize: '0.8rem', color: targetInvoice?.status === 'Completed' ? '#2ecc71' : '#e74c3c', fontWeight: 'bold' }}>Status: {targetInvoice?.status}</div>
                  <h2 style={{ margin: 0, color: '#333' }}>Total: ₹{targetInvoice?.amount}</h2>
                </div>
              </div>

              <div style={{ padding: '20px 30px', background: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.75rem', color: '#666' }}>Thank you for your business.</span>
                
                <div style={{ display: 'flex', gap: '10px' }}>
                  {/* Show Mark Paid button ONLY if status is Pending/Failed */}
                  {(targetInvoice?.status === 'Pending' || targetInvoice?.status === 'Failed') && (
                    <button 
                      onClick={handleMarkSpecificPaid} 
                      style={{ background: 'rgba(46,204,113,0.1)', color: '#2ecc71', border: '1px solid rgba(46,204,113,0.4)', padding: '8px 15px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', transition: '0.2s' }}
                      onMouseOver={(e)=> {e.currentTarget.style.background='#2ecc71'; e.currentTarget.style.color='#fff'}}
                      onMouseOut={(e)=> {e.currentTarget.style.background='rgba(46,204,113,0.1)'; e.currentTarget.style.color='#2ecc71'}}
                    >
                      ✓ Mark Paid
                    </button>
                  )}
                  
                  <button onClick={() => setActiveModal(null)} style={{ background: '#333', color: '#fff', border: 'none', padding: '8px 20px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>Close</button>
                </div>
              </div>

            </div>
          )}

        </div>
      )}

      {/*  UPGRADED SMART COMMAND PALETTE MODAL */}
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

export default Invoices;
