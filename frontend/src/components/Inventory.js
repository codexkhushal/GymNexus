import React, { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api"; 
import AdminTopBar from "./AdminTopBar";
import Sidebar from "./Sidebar";
import "../styles/Dashboard.css"; 

const Inventory = () => {
  const [theme, setTheme] = useState(localStorage.getItem('gymTheme') || 'light');
  const isDark = theme === 'dark';
  const navigate = useNavigate();

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  
  const searchInputRef = useRef(null);

  const rawEmail = localStorage.getItem('userEmail') || 'admin@gymnexus.com';
  const userName = rawEmail.split('@')[0];
  const userRole = localStorage.getItem('userRole') || 'ADMIN';
  
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isEditing, setIsEditing] = useState(false);
  const [localSearchTerm, setLocalSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');
  
  const [formData, setFormData] = useState({ id: null, itemName: "", category: "Equipment", quantity: "", status: "One-Time Use" });

  const inputBg = isDark ? 'rgba(0,0,0,0.2)' : '#ffffff';
  const inputBorder = isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #cbd5e1';

  useEffect(() => {
    document.title = "Inventory — GymNexus";
    const handleThemeUpdate = () => setTheme(localStorage.getItem('gymTheme') || 'light');
    window.addEventListener('themeChanged', handleThemeUpdate);
    return () => window.removeEventListener('themeChanged', handleThemeUpdate);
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

  const fetchInventory = useCallback(async () => {
    try { setLoading(true); const response = await api.get("/inventory"); setItems(response.data || []); }
    catch (error) { console.error("Fetch error:", error); } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchInventory(); }, [fetchInventory]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setIsSubmitting(true);
      if (isEditing) { const response = await api.put(`/inventory/${formData.id}`, formData); setItems(items.map(item => item.id === formData.id ? response.data : item)); } 
      else { const response = await api.post("/inventory", formData); setItems([response.data, ...items]); }
      resetForm();
    } catch (error) { alert("Backend sync failed."); } finally { setIsSubmitting(false); }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Permanently delete this asset?")) {
      try { await api.delete(`/inventory/${id}`); setItems(items.filter(item => item.id !== id)); } catch (error) { alert("Delete failed."); }
    }
  };

  const handleEdit = (item) => { setFormData({ ...item }); setIsEditing(true); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const resetForm = () => { setFormData({ id: null, itemName: "", category: "Equipment", quantity: "", status: "One-Time Use" }); setIsEditing(false); };

  const filteredInventory = items.filter(item => {
    const matchesCategory = filterCategory === 'All' || item.category === filterCategory;
    const matchesSearch = (item.itemName || '').toLowerCase().includes(localSearchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const maintenanceCount = items.filter(i => i.status === 'Maintenance' || i.status === 'Damaged').length;
  const lowStockCount = items.filter(i => Number(i.quantity) <= 5).length;

  const SVGs = {
    Edit: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>,
    Trash: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>,
    Package: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="16.5" y1="9.4" x2="7.5" y2="4.21"></line><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>,
    Wrench: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path></svg>,
    AlertTriangle: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>,
    Search: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>,
    Bell: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>,
    ChevronDown: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>,
    Settings: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>,
    EditProfile: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>,
    LogOut: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>,
    UserPlus: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>,
    CreditCard: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>,
    TrendingUp: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline><polyline points="17 6 23 6 23 12"></polyline></svg>,
    MapPin: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 0-18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>,
    QrCode: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>,
    Plus: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
    Users: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
  };

  const inputStyle = { width: '100%', padding: '12px', borderRadius: '10px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none' };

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
    { name: 'Inventory Hub', path: '/inventory', category: 'Operations', icon: SVGs.Package, keywords: 'stock assets equipment whey' },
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
    <div className={`admin-layout ${isDark ? '' : 'light'}`}>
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
          notificationMessage="Inventory alerts will show up here."
        />

        <div className="dashboard-header" style={{ marginBottom: '40px' }}>
          <div>
            <h2>Inventory <span>Hub</span></h2>
            <p>Track real-time stock levels and asset conditions.</p>
          </div>
          <div className="search-shell compact" style={{ width: '300px' }}>
             <span className="search-shell-icon">{SVGs.Search}</span>
             <input type="text" placeholder="Search inventory items..." value={localSearchTerm} onChange={(e) => setLocalSearchTerm(e.target.value)} />
             <span className="search-shell-meta">CTRL K</span>
          </div>
        </div>

        <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: '30px' }}>
          <div className="kpi-card glass-panel">
            <div className="kpi-header">
              <div className="kpi-text"><span className="kpi-title">Total Active Assets</span><span className="kpi-value">{items.length}</span></div>
              <div className="kpi-icon blue-glow" style={{ padding: '10px', display: 'flex' }}>{SVGs.Package}</div>
            </div>
          </div>
          <div className="kpi-card glass-panel">
            <div className="kpi-header">
              <div className="kpi-text"><span className="kpi-title">Critical Repair</span><span className="kpi-value">{maintenanceCount}</span></div>
              <div className={`kpi-icon ${maintenanceCount > 0 ? 'red-glow' : 'emerald-glow'}`} style={{ padding: '10px', display: 'flex' }}>{SVGs.Wrench}</div>
            </div>
          </div>
          <div className="kpi-card glass-panel">
            <div className="kpi-header">
              <div className="kpi-text"><span className="kpi-title">Low Stock Alerts</span><span className="kpi-value">{lowStockCount}</span></div>
              <div className={`kpi-icon ${lowStockCount > 0 ? 'red-glow' : 'green-glow'}`} style={{ padding: '10px', display: 'flex' }}>{SVGs.AlertTriangle}</div>
            </div>
          </div>
        </div>

        <div className="main-grid" style={{ gridTemplateColumns: '380px 1fr', gap: '30px', alignItems: 'start' }}>
          <div className="content-card glass-panel" style={{ position: 'sticky', top: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ margin: 0 }}>{isEditing ? "Update Item" : "Log New Asset"}</h3>
              {isEditing && <button onClick={resetForm} style={{ color: '#e74c3c', border: 'none', background: 'transparent', cursor: 'pointer', fontWeight: 'bold' }}>Cancel</button>}
            </div>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div><label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 'bold' }}>ITEM NAME</label><input type="text" required value={formData.itemName} onChange={(e) => setFormData({...formData, itemName: e.target.value})} style={inputStyle} placeholder="e.g. Whey Protein" /></div>
              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 'bold' }}>CATEGORY</label>
                <select value={formData.category} onChange={(e) => setFormData({...formData, category: e.target.value})} style={inputStyle}>
                  <option value="Equipment" style={{color: 'black'}}>Equipment</option>
                  <option value="Consumables" style={{color: 'black'}}>Consumables</option>
                  <option value="Merchandise" style={{color: 'black'}}>Merchandise</option>
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                <div><label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 'bold' }}>QUANTITY</label><input type="number" required value={formData.quantity} onChange={(e) => setFormData({...formData, quantity: e.target.value})} style={inputStyle} /></div>
                <div>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 'bold' }}>STATUS</label>
                  <select value={formData.status} onChange={(e) => setFormData({...formData, status: e.target.value})} style={inputStyle}>
                    <option value="One-Time Use" style={{color: 'black'}}>One-Time Use</option>
                    <option value="Reusable" style={{color: 'black'}}>Reusable</option>
                    <option value="Maintenance" style={{color: 'black'}}>Maintenance</option>
                    <option value="Low Stock" style={{color: 'black'}}>Low Stock</option>
                    <option value="Out of Stock" style={{color: 'black'}}>Out of Stock</option>
                  </select>
                </div>
              </div>
              <button type="submit" className="btn-primary" disabled={isSubmitting} style={{ marginTop: '10px', width: '100%', padding: '14px' }}>
                {isSubmitting ? 'Syncing...' : (isEditing ? 'Save Changes' : 'Add to Inventory')}
              </button>
            </form>
          </div>

          <div className="content-card glass-panel" style={{ padding: 0 }}>
            <div className="card-header" style={{ padding: '20px', borderBottom: inputBorder, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0 }}>Asset Register</h3>
              <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} style={{ padding: '6px 12px', borderRadius: '8px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none' }}>
                 <option value="All" style={{color: 'black'}}>All Categories</option>
                 <option value="Equipment" style={{color: 'black'}}>Equipment</option>
                 <option value="Consumables" style={{color: 'black'}}>Consumables</option>
                 <option value="Merchandise" style={{color: 'black'}}>Merchandise</option>
              </select>
            </div>

            {loading ? (
              <div style={{ padding: '40px', textAlign: 'center' }}>
                <p style={{ marginTop: '10px', color: 'var(--text-secondary)' }}>Accessing database...</p>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="saas-table">
                  <thead>
                    <tr>
                      <th style={{ paddingLeft: '20px' }}>Item Details</th>
                      <th>Category</th>
                      <th>Qty</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right', paddingRight: '20px' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredInventory.map(item => (
                      <tr key={item.id} className="hover-row">
                        <td className="user-cell" style={{ paddingLeft: '20px' }}>
                          <div className="avatar-placeholder" style={{ width: '35px', height: '35px', background: isDark ? 'rgba(52,152,219,0.1)' : '#e0f2fe', color: '#3498db', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>{SVGs.Package}</div>
                          <div><strong className="bold-cell" style={{ display: 'block', color: 'var(--text-primary)' }}>{item.itemName}</strong><span className="muted-cell" style={{ fontSize: '0.7rem' }}>ID: {item.id}</span></div>
                        </td>
                        <td><span className="plan-badge premium">{item.category ? item.category : 'Uncategorized'}</span></td>
                        <td><strong style={{ color: Number(item.quantity) <= 5 ? '#e74c3c' : 'inherit' }}>{item.quantity}</strong></td>
                        <td><span className={`status-badge ${item.status === 'Functional' ? 'paid' : item.status === 'Maintenance' ? 'pending' : 'overdue'}`}>● {item.status}</span></td>
                        <td style={{ textAlign: 'right', paddingRight: '20px' }}>
                          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                            <button className="icon-btn-small" onClick={() => handleEdit(item)} style={{ color: '#3498db', background: 'transparent', border: 'none', cursor: 'pointer' }}>{SVGs.Edit}</button>
                            <button className="icon-btn-small" onClick={() => handleDelete(item.id)} style={{ color: '#e74c3c', background: 'transparent', border: 'none', cursor: 'pointer' }}>{SVGs.Trash}</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/*  UPGRADED SMART COMMAND PALETTE MODAL (FIXED) */}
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

export default Inventory;
