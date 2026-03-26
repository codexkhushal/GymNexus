import React, { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api"; 
import AdminTopBar from "./AdminTopBar";
import Sidebar from "./Sidebar";
import StatusBanner from "./StatusBanner";
import "../styles/Dashboard.css"; 

const Plans = () => {
  const [theme, setTheme] = useState(localStorage.getItem('gymTheme') || 'light');
  const isDark = theme === 'dark';
  const [feedback, setFeedback] = useState(null);
  const navigate = useNavigate();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState("");
  const searchInputRef = useRef(null);
  const rawEmail = localStorage.getItem('userEmail') || 'admin@gymnexus.com';
  const userName = rawEmail.split('@')[0];
  const userRole = localStorage.getItem('userRole') || 'ADMIN';

  //  STATE FOR CRUD OPERATIONS
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [currentPlanId, setCurrentPlanId] = useState(null);
  
  // Mapped exactly to backend fields: planName, amount, durationDays
  const [formData, setFormData] = useState({
    planName: "",
    amount: "",
    durationDays: ""
  });

  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    document.title = "Membership Plans — NEXUS";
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
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (isSearchOpen) setTimeout(() => searchInputRef.current?.focus(), 50);
  }, [isSearchOpen]);

  const loadPlans = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get("/plans");
      setPlans(res.data || []);
    } catch (error) {
      console.error("Error loading plans:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const savePlan = async (e) => {
    e.preventDefault();
    setFeedback(null);
    try {
      if (isEditing) {
        await api.put(`/plans/${currentPlanId}`, formData);
        setFeedback({ type: "success", text: "Membership plan updated." });
      } else {
        await api.post("/plans", formData);
        setFeedback({ type: "success", text: "New membership plan created." });
      }
      setFormData({ planName: "", amount: "", durationDays: "" });
      setIsEditing(false);
      setCurrentPlanId(null);
      loadPlans();
    } catch (error) {
      console.error("Error saving plan:", error);
      setFeedback({ type: "error", text: "We couldn't save this plan. Please try again." });
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to permanently delete this plan? Members currently on this plan will not be affected.")) {
      try {
        await api.delete(`/plans/${id}`);
        loadPlans();
        setFeedback({ type: "success", text: "Plan removed." });
      } catch (error) {
        console.error("Error deleting plan:", error);
        setFeedback({ type: "error", text: "We couldn't delete this plan." });
      }
    }
  };

  const handleEdit = (plan) => {
    setFormData({
      planName: plan.planName,
      amount: plan.amount,
      durationDays: plan.durationDays
    });
    setIsEditing(true);
    setCurrentPlanId(plan.id);
  };

  const filteredPlans = plans.filter(plan => 
    plan.planName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Helper to calculate human-readable duration
  const getReadableDuration = (days) => {
    if (!days) return "";
    const d = parseInt(days, 10);
    if (d === 30 || d === 31) return "Approx. 1 Month";
    if (d === 90) return "Approx. 3 Months";
    if (d === 180) return "Approx. 6 Months";
    if (d === 365) return "Approx. 1 Year";
    return `${d} Days total`;
  };

  // SVGs
  const Icons = {
    Plus: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
    Edit: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>,
    Trash: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>,
    Package: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>,
    Search: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
    X: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
  };

  const inputBg = isDark ? 'rgba(0,0,0,0.2)' : '#ffffff';
  const inputBorder = isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #cbd5e1';
  const searchLinks = [
    { name: 'Dashboard Overview', path: '/dashboard', category: 'Overview', keywords: 'home main stats' },
    { name: 'Add New Member', path: '/members', category: 'Members', keywords: 'create client new person' },
    { name: 'Member Directory', path: '/members', category: 'Members', keywords: 'list clients people everyone' },
    { name: 'Membership Plans', path: '/plans', category: 'Members', keywords: 'pricing packages tiers' },
    { name: 'Front Desk QR Scanner', path: '/scanner', category: 'Members', keywords: 'check-in checkin scan camera' },
    { name: 'Record Payment', path: '/finance', category: 'Finance', keywords: 'collect fee cash dues' },
    { name: 'Revenue Analytics', path: '/revenue', category: 'Finance', keywords: 'money chart graphs profit' },
    { name: 'Attendance Logs', path: '/attendance-logs', category: 'Automation', keywords: 'history past checkins' },
    { name: 'System Alerts', path: '/alerts', category: 'Automation', keywords: 'logs errors issues' },
    { name: 'Coaches Management', path: '/coaches', category: 'Operations', keywords: 'staff trainers employees' },
    { name: 'Inventory Hub', path: '/inventory', category: 'Operations', keywords: 'stock assets equipment whey' },
    { name: 'System Settings', path: '/settings', category: 'Admin', keywords: 'preferences configure' },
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
    : searchLinks.filter((link) => {
        const query = globalSearchQuery.toLowerCase();
        const fullString = `${link.name} ${link.category} ${link.keywords}`.toLowerCase();
        return fullString.includes(query) || isFuzzyMatch(query, link.name);
      });

  return (
    <div className={`admin-layout ${theme === 'light' ? 'light' : ''}`}>
      <Sidebar />
      <div className="dashboard-container">
        <AdminTopBar
          isDark={isDark}
          userName={userName}
          rawEmail={rawEmail}
          userRole={userRole}
          icons={{
            Search: Icons.Search,
            Bell: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>,
            ChevronDown: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>,
            Settings: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>,
            EditProfile: Icons.Edit,
            LogOut: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>,
          }}
          onOpenSearch={() => setIsSearchOpen(true)}
          onLogout={() => { localStorage.clear(); navigate('/login'); }}
          onSettings={() => navigate('/settings')}
          onEditProfile={() => navigate('/admin-profile')}
          notificationMessage="Plan updates and pricing alerts will show up here."
        />
        
        <div className="dashboard-header" style={{ marginBottom: '30px' }}>
          <h2>Membership <span>Plans</span></h2>
          <p>Design and manage your gym's tiered subscription packages.</p>
        </div>

        <div className="main-grid" style={{ gridTemplateColumns: '350px 1fr', gap: '30px', alignItems: 'start' }}>
          
          <div className="content-card glass-panel" style={{ position: 'sticky', top: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
              <h3 style={{ margin: 0, color: 'var(--text-primary)' }}>{isEditing ? "Update Package" : "Create Package"}</h3>
              {isEditing && <span style={{ background: 'rgba(52, 152, 219, 0.1)', color: '#3498db', padding: '2px 8px', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 'bold' }}>EDITING</span>}
            </div>

            <StatusBanner
              message={feedback?.text}
              tone={feedback?.type}
              style={{ marginBottom: '16px' }}
            />
            
            <form onSubmit={savePlan} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: 'bold' }}>Plan Name *</label>
                <input type="text" name="planName" required value={formData.planName} onChange={handleInputChange} placeholder="e.g. VIP Yearly" style={{ width: '100%', padding: '12px', borderRadius: '8px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none' }} />
              </div>
              
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: 'bold' }}>Total Cost (₹) *</label>
                <div style={{ position: 'relative' }}>
                  <span style={{ position: 'absolute', left: '15px', top: '12px', color: 'var(--text-secondary)', fontWeight: 'bold' }}>₹</span>
                  <input type="number" name="amount" required value={formData.amount} onChange={handleInputChange} placeholder="9999" style={{ width: '100%', padding: '12px 15px 12px 35px', borderRadius: '8px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none', fontWeight: 'bold' }} />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: 'bold' }}>Duration (Days) *</label>
                <input type="number" name="durationDays" required value={formData.durationDays} onChange={handleInputChange} placeholder="365" style={{ width: '100%', padding: '12px', borderRadius: '8px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none' }} />
                {formData.durationDays && (
                  <div style={{ marginTop: '6px', fontSize: '0.75rem', color: '#3498db', fontWeight: 'bold' }}>
                    🗓️ {getReadableDuration(formData.durationDays)}
                  </div>
                )}
              </div>

              <div style={{ marginTop: '10px' }}>
                <button type="submit" className="btn-primary" style={{ width: '100%', padding: '14px', borderRadius: '10px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', fontSize: '1rem', fontWeight: 'bold' }}>
                  {isEditing ? Icons.Edit : Icons.Plus} {isEditing ? "Save Changes" : "Publish Plan"}
                </button>
                {isEditing && (
                  <button type="button" onClick={() => { setIsEditing(false); setFormData({ planName: "", amount: "", durationDays: "" }); }} style={{ width: '100%', marginTop: '10px', background: 'transparent', border: '1px solid var(--text-secondary)', color: 'var(--text-primary)', padding: '12px', borderRadius: '10px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '5px' }}>
                    {Icons.X} Cancel Edit
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* MAIN DATA TABLE CARD */}
          <div className="content-card glass-panel" style={{ minHeight: '60vh', padding: 0 }}>
            
            {/* Table Header & Search */}
            <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px', borderBottom: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #e2e8f0' }}>
              <h3 style={{ margin: 0 }}>Available Plans</h3>
              <div style={{ display: 'flex', alignItems: 'center', background: inputBg, border: inputBorder, borderRadius: '8px', padding: '8px 12px', width: '250px' }}>
                <span style={{ color: 'var(--text-secondary)', marginRight: '8px', display: 'flex' }}>{Icons.Search}</span>
                <input type="text" placeholder="Search packages..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} style={{ background: 'transparent', border: 'none', color: 'var(--text-primary)', outline: 'none', width: '100%', fontSize: '0.85rem' }} />
              </div>
            </div>

            <div className="table-responsive">
              {loading ? (
                <div style={{ padding: '60px 20px', textAlign: 'center' }}>
                  <svg className="spin-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#f1c40f" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>
                  <p style={{ color: 'var(--text-secondary)', marginTop: '10px' }}>Loading packages...</p>
                </div>
              ) : (
                <table className="saas-table">
                  <thead>
                    <tr>
                      <th style={{ paddingLeft: '20px' }}>Plan Details</th>
                      <th>Validity</th>
                      <th>Total Cost</th>
                      <th style={{ textAlign: 'right', paddingRight: '20px' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPlans.length > 0 ? (
                      filteredPlans.map((plan) => (
                        <tr key={plan.id} className="hover-row">
                          <td className="user-cell" style={{ paddingLeft: '20px' }}>
                            <div className="avatar-placeholder" style={{ width: '40px', height: '40px', background: isDark ? 'rgba(52, 152, 219, 0.1)' : '#e0f2fe', color: '#3498db', border: '1px solid rgba(52, 152, 219, 0.3)' }}>
                              {Icons.Package}
                            </div>
                            <div>
                               <strong className="bold-cell" style={{ display: 'block', color: 'var(--text-primary)', fontSize: '1rem' }}>{plan.planName}</strong>
                               <span className="muted-cell" style={{ fontSize: '0.75rem' }}>ID: TIER-{String(plan.id).padStart(3, '0')}</span>
                            </div>
                          </td>
                          <td>
                            <strong className="bold-cell" style={{ color: 'var(--text-primary)' }}>{plan.durationDays} Days</strong>
                            <div className="muted-cell" style={{ fontSize: '0.75rem' }}>{getReadableDuration(plan.durationDays)}</div>
                          </td>
                          <td>
                            <span className="status-badge paid" style={{ fontSize: '0.95rem', fontWeight: '900', padding: '6px 12px', letterSpacing: '0.5px' }}>
                              ₹{Number(plan.amount).toLocaleString()}
                            </span>
                          </td>
                          <td style={{ textAlign: 'right', paddingRight: '20px' }}>
                            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                              <button onClick={() => handleEdit(plan)} style={{ background: 'rgba(52,152,219,0.1)', color: '#3498db', border: 'none', padding: '8px', borderRadius: '6px', cursor: 'pointer', transition: '0.2s', display: 'flex', alignItems: 'center' }} onMouseOver={(e)=>e.currentTarget.style.background='rgba(52,152,219,0.2)'} onMouseOut={(e)=>e.currentTarget.style.background='rgba(52,152,219,0.1)'} title="Edit Package">
                                {Icons.Edit}
                              </button>
                              <button onClick={() => handleDelete(plan.id)} style={{ background: 'rgba(231,76,60,0.1)', color: '#e74c3c', border: 'none', padding: '8px', borderRadius: '6px', cursor: 'pointer', transition: '0.2s', display: 'flex', alignItems: 'center' }} onMouseOver={(e)=>e.currentTarget.style.background='rgba(231,76,60,0.2)'} onMouseOut={(e)=>e.currentTarget.style.background='rgba(231,76,60,0.1)'} title="Delete Package">
                                {Icons.Trash}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="4" style={{ textAlign: 'center', padding: '60px 20px' }}>
                          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--text-secondary)" strokeWidth="1" style={{ marginBottom: '15px', opacity: 0.5 }}>
                            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>
                          </svg>
                          <h3 style={{ margin: '0 0 5px 0', color: 'var(--text-primary)' }}>No Plans Found</h3>
                          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Use the form on the left to create your first membership tier.</p>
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

      {isSearchOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 99999, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(5px)', display: 'flex', justifyContent: 'center', paddingTop: '10vh' }} onClick={() => setIsSearchOpen(false)}>
          <div style={{ width: '100%', maxWidth: '650px', maxHeight: '70vh', background: isDark ? '#1e293b' : '#ffffff', borderRadius: '20px', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)', border: inputBorder, overflow: 'hidden', animation: 'slideDownFaded 0.2s ease-out', display: 'flex', flexDirection: 'column' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', padding: '20px 25px', borderBottom: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #f1f5f9' }}>
              <span style={{ color: '#3498db', marginRight: '15px', display: 'flex' }}>{Icons.Search}</span>
              <input ref={searchInputRef} type="text" placeholder="Search pages, reports, or settings..." value={globalSearchQuery} onChange={(e) => setGlobalSearchQuery(e.target.value)} style={{ width: '100%', background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: '1.15rem' }} />
              <button onClick={() => setIsSearchOpen(false)} style={{ background: isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0', border: 'none', borderRadius: '6px', padding: '4px 8px', fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 'bold', cursor: 'pointer' }}>ESC</button>
            </div>
            <div style={{ padding: '15px', overflowY: 'auto', flex: 1 }}>
              {globalSearchQuery.trim() === '' ? (
                <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                  <div style={{ fontSize: '2.5rem', marginBottom: '15px', opacity: 0.5 }}>✨</div>
                  <h4 style={{ margin: '0 0 5px 0', color: 'var(--text-primary)' }}>Jump anywhere</h4>
                  <p style={{ margin: 0, fontSize: '0.9rem' }}>Search for a screen, workflow, or admin tool.</p>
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
                      style={{ width: '100%', textAlign: 'left', background: 'transparent', border: 'none', borderRadius: '12px', padding: '14px 16px', cursor: 'pointer', color: 'var(--text-primary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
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

export default Plans;
