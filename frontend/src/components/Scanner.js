import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Html5Qrcode } from "html5-qrcode";
import api from "../services/api";
import AdminTopBar from "./AdminTopBar";
import Sidebar from "./Sidebar";
import "../styles/Dashboard.css"; 

const Scanner = () => {
  const [theme, setTheme] = useState(localStorage.getItem('gymTheme') || 'light');
  const isDark = theme === 'dark';
  const navigate = useNavigate();
  const rawEmail = localStorage.getItem('userEmail') || 'admin@gymnexus.com';
  const userName = rawEmail.split('@')[0] || 'Front Desk';
  const userRole = localStorage.getItem('userRole') || 'ADMIN';
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState("");
  
  const [scanResult, setScanResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [recentScans, setRecentScans] = useState([]); 

  const isProcessingRef = useRef(false);
  const scannerRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    document.title = "Front Desk Scanner — NEXUS";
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

  useEffect(() => {
    let isMounted = true;
    
    // Hard reset the container before initializing
    const readerElement = document.getElementById("reader");
    if (readerElement) readerElement.innerHTML = '';

    const html5QrCode = new Html5Qrcode("reader");
    scannerRef.current = html5QrCode;

    html5QrCode.start(
      { facingMode: "environment" }, // Prioritizes back camera on mobile
      { fps: 10, qrbox: { width: 250, height: 250 }, aspectRatio: 1.0 },
      async (decodedText) => {
        // SUCCESS CALLBACK
        if (!isMounted || isProcessingRef.current) return;
        
        isProcessingRef.current = true;
        setErrorMsg(null);
        setScanResult(null);

        try {
          const res = await api.post("/attendance/check-in", { memberCode: decodedText });
          
          if (isMounted) {
            setScanResult(res.data);
            setRecentScans(prev => [res.data.member, ...prev].slice(0, 5));
          }
          
          setTimeout(() => {
            if (isMounted) {
              setScanResult(null);
              isProcessingRef.current = false; 
            }
          }, 4000);

        } catch (err) {
          if (isMounted) {
            setErrorMsg(err.response?.data?.message || err.response?.data || "Invalid or Expired QR Code");
          }
          setTimeout(() => {
            if (isMounted) {
              setErrorMsg(null);
              isProcessingRef.current = false; 
            }
          }, 4000);
        }
      },
      (errorMessage) => {
        // Ignore background scanning errors
      }
    ).catch((err) => {
      if (isMounted) {
        console.error("Camera Initialization Error:", err);
        setErrorMsg("Camera blocked. Please allow permissions in your URL bar, or ensure you are using localhost.");
      }
    });

    // CLEANUP
    return () => {
      isMounted = false;
      if (html5QrCode && html5QrCode.isScanning) {
        html5QrCode.stop().then(() => {
          html5QrCode.clear();
          if (readerElement) readerElement.innerHTML = '';
        }).catch(err => console.log("Scanner stop failed", err));
      }
    };
  }, []); 

  const Icons = {
    Search: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>,
    Bell: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>,
    ChevronDown: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>,
    Settings: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>,
    EditProfile: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>,
    LogOut: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>,
  };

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
    <div className={`admin-layout ${theme === 'light' ? 'light' : ''}`} style={{ overflowX: 'hidden' }}>
      <Sidebar />
      <div className="dashboard-container">
        <AdminTopBar
          isDark={isDark}
          userName={userName}
          rawEmail={rawEmail}
          userRole={userRole}
          icons={Icons}
          onOpenSearch={() => setIsSearchOpen(true)}
          onLogout={() => { localStorage.clear(); navigate('/login'); }}
          onSettings={() => navigate('/settings')}
          onEditProfile={() => navigate('/admin-profile')}
          notificationMessage="Scanner activity and access alerts will show up here."
        />

        <div className="dashboard-header" style={{ marginBottom: '30px' }}>
          <h2>Front Desk <span>Scanner</span></h2>
          <p>Scan member QR passes for instant facility access.</p>
        </div>

        <div className="main-grid" style={{ gridTemplateColumns: '1.4fr 0.8fr', gap: '30px', alignItems: 'start' }}>
          
          {/* LEFT: SCANNER VIEW */}
          <div className="content-card glass-panel" style={{ padding: '0', overflow: 'hidden' }}>
            <div className="card-header" style={{ padding: '20px', borderBottom: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #e2e8f0', background: isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc' }}>
              <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ position: 'relative', display: 'flex', width: '12px', height: '12px' }}>
                  <span style={{ position: 'absolute', width: '100%', height: '100%', borderRadius: '50%', background: '#2ecc71', opacity: 0.7, animation: 'ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite' }}></span>
                  <span style={{ position: 'relative', width: '12px', height: '12px', borderRadius: '50%', background: '#2ecc71' }}></span>
                </span>
                Live Camera Feed
              </h3>
            </div>
            
            {/* The Scanner Canvas */}
            <div style={{ padding: '30px', background: isDark ? '#0d0d26' : '#e2e8f0', minHeight: '400px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
              <div id="reader" style={{ width: '100%', maxWidth: '500px', borderRadius: '16px', overflow: 'hidden', border: isDark ? '2px solid rgba(255,255,255,0.1)' : '2px solid #cbd5e1', boxShadow: '0 10px 30px rgba(0,0,0,0.3)', background: '#000' }}></div>
            </div>
          </div>

          {/* RIGHT: RESULT & RECENT SCANS */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
            
            <div className="content-card glass-panel" style={{ 
              minHeight: '220px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center', padding: '30px',
              border: scanResult ? '2px solid #2ecc71' : errorMsg && errorMsg !== "Camera blocked. Please allow permissions in your URL bar, or ensure you are using localhost." ? '2px solid #e74c3c' : isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #e2e8f0', 
              background: scanResult ? (isDark ? 'rgba(46, 204, 113, 0.1)' : '#e8f8f5') : errorMsg && errorMsg !== "Camera blocked. Please allow permissions in your URL bar, or ensure you are using localhost." ? (isDark ? 'rgba(231, 76, 60, 0.1)' : '#fdf2f2') : (isDark ? 'rgba(0,0,0,0.2)' : '#ffffff'),
              boxShadow: scanResult ? '0 0 30px rgba(46,204,113,0.2)' : errorMsg && errorMsg !== "Camera blocked. Please allow permissions in your URL bar, or ensure you are using localhost." ? '0 0 30px rgba(231,76,60,0.2)' : 'none',
              transition: 'all 0.3s ease'
            }}>
              
              {!scanResult && !errorMsg && (
                <div style={{ color: 'var(--text-secondary)' }}>
                  <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: '15px', opacity: 0.5 }}><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
                  <h3 style={{ margin: '0 0 5px 0', color: 'var(--text-primary)' }}>Ready for Check-in</h3>
                  <p style={{ margin: 0, fontSize: '0.9rem' }}>Present member QR code to the camera.</p>
                </div>
              )}

              {scanResult && (
                <div style={{ animation: 'fadeIn 0.3s ease-out' }}>
                  <div style={{ width: '90px', height: '90px', margin: '0 auto 15px auto', borderRadius: '50%', overflow: 'hidden', border: '4px solid #2ecc71', boxShadow: '0 0 20px rgba(46, 204, 113, 0.4)' }}>
                    {scanResult.member?.photoBase64 ? (
                      <img src={scanResult.member.photoBase64} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <div style={{ width: '100%', height: '100%', background: '#2ecc71', color: '#fff', display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '2.5rem', fontWeight: 'bold' }}>
                        {scanResult.member?.fullName?.charAt(0).toUpperCase() || "✓"}
                      </div>
                    )}
                  </div>
                  <h2 style={{ color: '#2ecc71', margin: '0 0 5px 0', fontSize: '1.8rem', fontWeight: '900' }}>Access Granted</h2>
                  <h3 style={{ color: 'var(--text-primary)', margin: '0 0 10px 0', fontSize: '1.2rem' }}>{scanResult.member?.fullName}</h3>
                  <span className="plan-badge premium" style={{ display: 'inline-block', marginBottom: '10px', fontSize: '0.85rem' }}>{scanResult.member?.membershipPlan?.planName || "Active Plan"}</span>
                  {scanResult.autoUnfrozen && <p style={{ color: '#f1c40f', fontWeight: 'bold', margin: '10px 0 0 0', background: 'rgba(241, 196, 15, 0.1)', border: '1px solid rgba(241,196,15,0.3)', padding: '5px 15px', borderRadius: '8px', fontSize: '0.85rem' }}>❄️ Account Auto-Unfrozen</p>}
                </div>
              )}

              {errorMsg && (
                <div style={{ animation: 'fadeIn 0.3s ease-out' }}>
                  <div style={{ fontSize: '4rem', marginBottom: '10px' }}>⛔</div>
                  <h2 style={{ color: '#e74c3c', margin: '0 0 10px 0', fontSize: '1.8rem', fontWeight: '900' }}>{errorMsg.includes("Camera blocked") ? "Camera Error" : "Access Denied"}</h2>
                  <p style={{ color: 'var(--text-primary)', fontWeight: 'bold', margin: 0, fontSize: '0.95rem', maxWidth: '250px' }}>{errorMsg}</p>
                </div>
              )}
            </div>

            {recentScans.length > 0 && (
              <div className="content-card glass-panel" style={{ padding: '25px' }}>
                <h4 style={{ margin: '0 0 15px 0', color: 'var(--text-secondary)', textTransform: 'uppercase', fontSize: '0.8rem', letterSpacing: '1px' }}>Recent Check-ins</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {recentScans.map((member, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '15px', padding: '12px', background: isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc', border: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #e2e8f0', borderRadius: '12px' }}>
                      <div className="avatar-placeholder" style={{ width: '40px', height: '40px', fontSize: '1.1rem', background: '#3498db', overflow: 'hidden' }}>
                        {member?.photoBase64 ? <img src={member.photoBase64} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : (member?.fullName?.charAt(0) || "?")}
                      </div>
                      <div>
                        <strong style={{ color: 'var(--text-primary)', display: 'block', fontSize: '0.95rem' }}>{member?.fullName || "Unknown"}</strong>
                        <span style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>Checked in recently</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
          </div>
        </div>
      </div>

      {isSearchOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 99999, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(5px)', display: 'flex', justifyContent: 'center', paddingTop: '10vh' }} onClick={() => setIsSearchOpen(false)}>
          <div style={{ width: '100%', maxWidth: '650px', maxHeight: '70vh', background: isDark ? '#1e293b' : '#ffffff', borderRadius: '20px', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)', border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #e2e8f0', overflow: 'hidden', animation: 'slideDownFaded 0.2s ease-out', display: 'flex', flexDirection: 'column' }} onClick={(e) => e.stopPropagation()}>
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

export default Scanner;
