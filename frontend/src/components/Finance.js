import React, { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import AdminTopBar from "./AdminTopBar";
import Sidebar from "./Sidebar";
import "../styles/Dashboard.css";

const Finance = () => {
  const [theme, setTheme] = useState(localStorage.getItem('gymTheme') || 'light');
  const [payments, setPayments] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const navigate = useNavigate();
  const searchInputRef = useRef(null);
  const isDark = theme === 'dark';

  const rawEmail = localStorage.getItem('userEmail') || 'admin@gymnexus.com';
  const userName = rawEmail.split('@')[0];
  const userRole = localStorage.getItem('userRole') || 'ADMIN';

  useEffect(() => {
    const handleThemeUpdate = () => setTheme(localStorage.getItem('gymTheme') || 'light');
    window.addEventListener('themeChanged', handleThemeUpdate);
    return () => window.removeEventListener('themeChanged', handleThemeUpdate);
  }, []);

  const fetchPayments = async () => {
    try {
      setLoading(true);
      const [paymentsRes, membersRes] = await Promise.all([
        api.get("/payments"),
        api.get("/members")
      ]);
      setPayments(paymentsRes.data || []);
      setMembers(membersRes.data || []);
    } catch (error) {
      console.error("Error fetching payments:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, []);

  const handleCollectDue = async (payment) => {
    if (String(payment.id).startsWith("balance-")) {
      if (!payment.member?.id) {
        alert("This member record is missing, so the dues cannot be collected.");
        return;
      }

      if (!window.confirm(`Collect ₹${payment.amount} for ${payment.member.fullName}?`)) {
        return;
      }

      try {
        await api.post("/payments", {
          memberId: payment.member.id,
          planId: payment.member.membershipType?.id || null,
          amount: payment.amount,
          paymentMethod: payment.paymentMethod || "Cash",
          status: "Completed",
          paymentDate: new Date().toISOString(),
        });
        fetchPayments();
      } catch (error) {
        console.error("Error collecting dues:", error);
        alert("Failed to collect the outstanding dues.");
      }
      return;
    }

    if (window.confirm("Mark this payment as Completed?")) {
      try {
        await api.put(`/payments/${payment.id}/status`, { status: "Completed" });
        fetchPayments();
      } catch (error) {
        alert("Failed to update payment status.");
      }
    }
  };

  // --- CALCULATIONS FOR SUMMARY CARDS ---
  const pendingMemberRows = useMemo(() => {
    return members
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
  }, [members]);

  const allPayments = [...pendingMemberRows, ...payments];

  const filteredPayments = allPayments.filter(p => 
    p.member?.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.plan?.planName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    String(p.id).toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalRevenue = payments
    .filter(p => p.status === "Completed")
    .reduce((sum, p) => sum + (p.amount || 0), 0);

  const pendingCount = pendingMemberRows.length;
  const outstandingAmount = pendingMemberRows.reduce((sum, row) => sum + (row.amount || 0), 0);

  // Helper to format the LocalDateTime string into a readable date
  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-IN", {
      year: "numeric", month: "short", day: "numeric",
      hour: "2-digit", minute: "2-digit"
    });
  };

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
            Search: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>,
            Bell: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>,
            ChevronDown: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>,
            Settings: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>,
            EditProfile: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>,
            LogOut: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>,
          }}
          onOpenSearch={() => searchInputRef.current?.focus()}
          onLogout={() => { localStorage.clear(); navigate('/login'); }}
          onSettings={() => navigate('/settings')}
          onEditProfile={() => navigate('/admin-profile')}
          searchPlaceholder="Search dues, members, or plans..."
          notificationMessage={pendingCount > 0 ? `${pendingCount} accounts need follow-up.` : "Finance alerts will show here."}
        />
        
        <div className="dashboard-header">
          <h2>Finance & <span>Payments</span></h2>
          <p>Track revenue, pending dues, and membership transactions.</p>
        </div>

        {/* --- REVENUE SUMMARY CARDS --- */}
        <div className="main-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", marginBottom: "20px" }}>
          
          <div className="content-card glass-panel" style={{ textAlign: "center", padding: "20px" }}>
            <h3 style={{ color: "var(--text-secondary)", fontSize: "1rem", margin: "0 0 10px 0" }}>Total Revenue</h3>
            <h2 style={{ color: "var(--accent-blue)", fontSize: "2.5rem", margin: 0 }}>₹{totalRevenue.toLocaleString("en-IN")}</h2>
          </div>

          <div className="content-card glass-panel" style={{ textAlign: "center", padding: "20px" }}>
            <h3 style={{ color: "var(--text-secondary)", fontSize: "1rem", margin: "0 0 10px 0" }}>Total Transactions</h3>
            <h2 style={{ color: "var(--text-primary)", fontSize: "2.5rem", margin: 0 }}>{payments.length}</h2>
          </div>

          <div className="content-card glass-panel" style={{ textAlign: "center", padding: "20px" }}>
            <h3 style={{ color: "var(--text-secondary)", fontSize: "1rem", margin: "0 0 10px 0" }}>Pending Payments</h3>
            <h2 style={{ color: pendingCount > 0 ? "#e74c3c" : "#2ecc71", fontSize: "2.5rem", margin: 0 }}>{pendingCount}</h2>
          </div>

          <div className="content-card glass-panel" style={{ textAlign: "center", padding: "20px" }}>
            <h3 style={{ color: "var(--text-secondary)", fontSize: "1rem", margin: "0 0 10px 0" }}>Outstanding Dues</h3>
            <h2 style={{ color: outstandingAmount > 0 ? "#f39c12" : "#2ecc71", fontSize: "2.5rem", margin: 0 }}>₹{outstandingAmount.toLocaleString("en-IN")}</h2>
          </div>

        </div>

        {/* --- TRANSACTIONS TABLE --- */}
        <div className="main-grid">
          <div className="content-card glass-panel" style={{ gridColumn: '1 / -1' }}>
            
            <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px' }}>
              <h3 style={{ margin: 0 }}>Transaction History</h3>
              <div className="search-shell compact" style={{ width: '280px' }}>
                <span className="search-shell-icon">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                </span>
                <input 
                  type="text" 
                  placeholder="Search members or plans..." 
                  value={searchTerm} 
                  onChange={(e) => setSearchTerm(e.target.value)} 
                  ref={searchInputRef}
                />
                <span className="search-shell-meta">CTRL K</span>
              </div>
            </div>

            {loading ? (
              <p style={{ padding: '20px', color: 'var(--text-secondary)' }}>Loading transactions...</p>
            ) : (
              <div className="table-responsive">
                <table className="saas-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Member</th>
                      <th>Plan Assigned</th>
                      <th>Amount</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPayments.length > 0 ? filteredPayments.map((payment) => (
                      <tr key={payment.id}>
                        <td className="muted-cell">{formatDate(payment.paymentDate)}</td>
                        <td><strong>{payment.member?.fullName || "Unknown Member"}</strong></td>
                        <td><span className="plan-badge premium">{payment.plan?.planName || "Manual Entry"}</span></td>
                        <td className="bold-cell">₹{payment.amount}</td>
                        <td>
                          {(() => {
                            const status = (payment.status || "").toLowerCase();
                            const isBalanceRow = String(payment.id).startsWith("balance-");
                            const displayStatus = payment.status || (isBalanceRow ? "Pending" : "Completed");
                            const badgeClass = status === "completed" ? "paid" : status === "pending" ? "pending" : "overdue";
                            return <span className={`status-badge ${badgeClass}`}>● {displayStatus}</span>;
                          })()}
                        </td>
                        <td>
                          {payment.status !== "Completed" ? (
                            <button 
                              onClick={() => handleCollectDue(payment)} 
                              className="btn-secondary" 
                              style={{ padding: "5px 10px", fontSize: "0.8rem", cursor: "pointer" }}
                            >
                              {String(payment.id).startsWith("balance-") ? "✅ Collect Due" : "✅ Mark Paid"}
                            </button>
                          ) : (
                            <span style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>—</span>
                          )}
                        </td>
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan="6" style={{ textAlign: 'center', padding: '30px', color: 'var(--text-secondary)' }}>
                          No transactions found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
};

export default Finance;
