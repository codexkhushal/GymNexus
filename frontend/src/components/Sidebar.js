import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../services/api'; 
import '../styles/Sidebar.css';

const Icons = {
  Dashboard: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="9"></rect><rect x="14" y="3" width="7" height="5"></rect><rect x="14" y="12" width="7" height="9"></rect><rect x="3" y="16" width="7" height="5"></rect></svg>,
  Members: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>,
  Finance: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"></rect><line x1="2" y1="10" x2="22" y2="10"></line></svg>,
  Operations: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>,
  Automation: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>,
  Admin: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>,
  Logout: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
};

const Sidebar = () => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [openDropdown, setOpenDropdown] = useState('');
  
  const rawRole = localStorage.getItem('userRole') || 'MEMBER';
  const [theme, setTheme] = useState(localStorage.getItem('gymTheme') || 'light');
  const isDark = theme === 'dark';
  
  const [allowedGroups, setAllowedGroups] = useState(['Overview']);
  const [allowedRoutes, setAllowedRoutes] = useState(['/dashboard']);
  
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const fetchDynamicPermissions = async () => {
      if (rawRole === 'ADMIN') {
        setAllowedGroups(['Overview', 'Members', 'Finance', 'Operations', 'Automation', 'Admin']);
        setAllowedRoutes([]);
        return;
      }
      try {
        const response = await api.get('/permissions');
        const myRoleData = response.data.find(r => r.roleName === rawRole);
        if (myRoleData) {
          const perms = JSON.parse(myRoleData.permissionsJson);
          const dynamicGroups = new Set(['Overview']); 
          const dynamicRoutes = new Set(['/dashboard']);
          if (perms.some(p => ['View Revenue', 'Edit Payments', 'Process Refunds'].includes(p))) dynamicGroups.add('Finance');
          if (perms.some(p => ['Add Members', 'Edit Profiles', 'Delete Members', 'Create Plans', 'Edit Pricing', 'Archive Plans', 'Manual Check-in'].includes(p))) dynamicGroups.add('Members');
          if (perms.some(p => ['View Logs', 'Export Data', 'Manage Webhooks', 'Configure Email Alerts'].includes(p))) dynamicGroups.add('Automation');
          if (perms.some(p => ['Add Members', 'Manual Check-in'].includes(p))) dynamicGroups.add('Operations');
          if (perms.some(p => ['Add Members', 'Edit Profiles', 'Delete Members'].includes(p))) dynamicRoutes.add('/members');
          if (perms.some(p => ['Create Plans', 'Edit Pricing', 'Archive Plans'].includes(p))) dynamicRoutes.add('/plans');
          if (perms.includes('Manual Check-in')) dynamicRoutes.add('/scanner');
          if (perms.some(p => ['View Revenue', 'Edit Payments', 'Process Refunds'].includes(p))) {
            dynamicRoutes.add('/payment');
            dynamicRoutes.add('/invoices');
            dynamicRoutes.add('/revenue');
          }
          if (perms.some(p => ['View Logs', 'Export Data'].includes(p))) dynamicRoutes.add('/attendance-logs');
          if (perms.some(p => ['Manage Webhooks', 'Configure Email Alerts'].includes(p))) dynamicRoutes.add('/alerts');
          if (perms.includes('Add Members')) dynamicRoutes.add('/coaches');
          if (perms.includes('Manual Check-in')) dynamicRoutes.add('/inventory');
          setAllowedGroups(Array.from(dynamicGroups));
          setAllowedRoutes(Array.from(dynamicRoutes));
        } else {
          if (rawRole === 'MANAGER') setAllowedGroups(['Overview', 'Members', 'Finance', 'Operations', 'Automation']);
          if (rawRole === 'TRAINER') setAllowedGroups(['Overview', 'Operations', 'Members']);
          if (rawRole === 'MANAGER') setAllowedRoutes(['/dashboard', '/members', '/plans', '/scanner', '/payment', '/invoices', '/revenue', '/coaches', '/inventory', '/alerts', '/attendance-logs']);
          if (rawRole === 'TRAINER') setAllowedRoutes(['/dashboard', '/members', '/scanner', '/coaches']);
        }
      } catch (error) {
        if (rawRole === 'MANAGER') setAllowedGroups(['Overview', 'Members', 'Finance', 'Operations', 'Automation']);
        if (rawRole === 'TRAINER') setAllowedGroups(['Overview', 'Operations', 'Members']);
        if (rawRole === 'MANAGER') setAllowedRoutes(['/dashboard', '/members', '/plans', '/scanner', '/payment', '/invoices', '/revenue', '/coaches', '/inventory', '/alerts', '/attendance-logs']);
        if (rawRole === 'TRAINER') setAllowedRoutes(['/dashboard', '/members', '/scanner', '/coaches']);
      }
    };
    fetchDynamicPermissions();
  }, [rawRole]);

  useEffect(() => {
    if (isCollapsed) {
      document.body.classList.add('sidebar-collapsed');
      setOpenDropdown('');
    } else {
      document.body.classList.remove('sidebar-collapsed');
    }
  }, [isCollapsed]);

  useEffect(() => {
    if (theme === 'dark') document.body.classList.add('dark-theme');
    else document.body.classList.remove('dark-theme');
  }, [theme]);

  const handleToggle = (title) => {
    if (isCollapsed) setIsCollapsed(false);
    setOpenDropdown(openDropdown === title ? '' : title);
  };

  const handleLogout = () => {
    localStorage.clear(); 
    navigate('/login');   
  };

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('gymTheme', newTheme);
    window.dispatchEvent(new Event('themeChanged'));
  };

  const allMenuGroups = [
    { type: 'link', path: '/dashboard', icon: Icons.Dashboard, name: 'Dashboard', group: 'Overview' },
    { 
      type: 'group', 
      title: 'Members', 
      icon: Icons.Members, 
      group: 'Members', 
      items: [
        { path: '/members', name: 'All Members' },
        { path: '/plans', name: 'Membership Plans' },
        { path: '/scanner', name: 'Front Desk Scan' }
      ]
    },
    { type: 'group', title: 'Finance', icon: Icons.Finance, group: 'Finance', items: [
      { path: '/payment', name: 'Payments' },
      { path: '/invoices', name: 'Invoices' },
      { path: '/revenue', name: 'Revenue' }
    ]},
    { type: 'group', title: 'Operations', icon: Icons.Operations, group: 'Operations', items: [
      { path: '/coaches', name: 'Coaches' },
      { path: '/inventory', name: 'Inventory' }
    ]},
    { type: 'group', title: 'Automation', icon: Icons.Automation, group: 'Automation', items: [
      { path: '/alerts', name: 'System Alerts' },
      { path: '/attendance-logs', name: 'Attendance Logs' }
    ]},
    { type: 'group', title: 'Admin', icon: Icons.Admin, group: 'Admin', items: [
      { path: '/admin-profile', name: 'Admin Profile' },
      { path: '/roles-permissions', name: 'Roles & Permissions' },
      { path: '/admin/staff', name: 'System Access' }, 
      { path: '/settings', name: 'Settings' }
    ]}
  ];

  const filteredMenu = allMenuGroups
    .filter(menu => allowedGroups.includes(menu.group))
    .map((menu) => {
      if (rawRole === 'ADMIN' || menu.type !== 'group') {
        return menu;
      }
      return { ...menu, items: menu.items.filter((item) => allowedRoutes.includes(item.path)) };
    })
    .filter((menu) => menu.type !== 'group' || menu.items.length > 0);

  return (
    <div className={`sidebar ${isCollapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-header">
        <div className="logo-container" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {/*  UPGRADED LOGO: GEOMETRIC GRADIENT MARK */}
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ flexShrink: 0 }}>
            <defs>
              <linearGradient id="nexusGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f1c40f" />
                <stop offset="100%" stopColor="#e67e22" />
              </linearGradient>
            </defs>
            <path d="M4 22V2h4l8 14V2h4v20h-4L8 8v14H4z" fill="url(#nexusGrad)" />
          </svg>
          {!isCollapsed && (
            <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: '900', letterSpacing: '-0.5px', color: 'var(--text-primary)' }}>
              NEXUS <span style={{ color: '#f1c40f' }}>CRM</span>
            </h2>
          )}
        </div>
        <button className="toggle-btn collapse-btn" onClick={() => setIsCollapsed(!isCollapsed)}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ transform: isCollapsed ? 'rotate(180deg)' : 'none', transition: '0.3s' }}>
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
        </button>
      </div>

      <div className="sidebar-menu-container">
        <ul className="sidebar-nav">
          {filteredMenu.map((menu, index) => {
            if (menu.type === 'link') {
              return (
                <li key={index} 
                    className={`nav-item single-link ${location.pathname === menu.path ? 'active' : ''}`} 
                    onClick={() => navigate(menu.path)} 
                    title={isCollapsed ? menu.name : ""}>
                  <div className="nav-item-content">
                    <span className="menu-icon">{menu.icon}</span>
                    <span className="menu-text">{menu.name}</span>
                  </div>
                </li>
              );
            }
            if (menu.type === 'group') {
              const isOpen = openDropdown === menu.title;
              const hasActiveChild = menu.items.some(item => location.pathname === item.path);
              return (
                <li key={index} className="menu-group">
                  <div className={`nav-item dropdown-header ${hasActiveChild ? 'active-parent' : ''} ${isOpen ? 'open-parent' : ''}`} 
                       onClick={() => handleToggle(menu.title)} 
                       title={isCollapsed ? menu.title : ""}>
                    <div className="nav-item-content">
                      <span className="menu-icon">{menu.icon}</span>
                      <span className="menu-text">{menu.title}</span>
                    </div>
                    {!isCollapsed && <span className={`chevron ${isOpen ? 'open' : ''}`}>▾</span>}
                  </div>
                  <ul className={`dropdown-menu ${isOpen && !isCollapsed ? 'show' : ''}`}>
                    {menu.items.map((subItem, subIndex) => (
                      <li key={subIndex} 
                          className={`dropdown-item ${location.pathname === subItem.path ? 'active' : ''}`} 
                          onClick={() => navigate(subItem.path)}>
                        <span className="dropdown-dot"></span>
                        <span className="menu-text">{subItem.name}</span>
                      </li>
                    ))}
                  </ul>
                </li>
              );
            }
            return null;
          })}
        </ul>
      </div>
      
      <div className="sidebar-footer theme-divider">
        {/* UPGRADED DARK MODE TOGGLE (SMOOTH SLIDER) */}
        <div className="nav-item utility-btn" onClick={toggleTheme} style={{ cursor: 'pointer', padding: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderRadius: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span className="menu-icon" style={{ fontSize: '1.1rem' }}>{isDark ? '🌙' : '☀️'}</span>
            {!isCollapsed && <span className="menu-text" style={{ fontWeight: '600' }}>Theme</span>}
          </div>
          
          {!isCollapsed && (
            <div style={{ width: '36px', height: '20px', background: isDark ? '#3498db' : '#cbd5e1', borderRadius: '20px', position: 'relative', transition: 'background 0.3s ease' }}>
              <div style={{ 
                position: 'absolute', top: '2px', left: isDark ? '18px' : '2px', width: '16px', height: '16px', 
                background: '#ffffff', borderRadius: '50%', transition: 'left 0.3s cubic-bezier(0.4, 0.0, 0.2, 1)', 
                boxShadow: '0 2px 4px rgba(0,0,0,0.2)' 
              }}></div>
            </div>
          )}
        </div>

        <div className="nav-item utility-btn logout-btn" onClick={handleLogout} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', padding: '12px', color: '#e74c3c', marginTop: '5px', borderRadius: '10px' }}>
          <span className="menu-icon" style={{ display: 'flex', alignItems: 'center' }}>{Icons.Logout}</span>
          {!isCollapsed && <span className="menu-text" style={{ marginLeft: '12px', fontWeight: 'bold' }}>Logout</span>}
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
