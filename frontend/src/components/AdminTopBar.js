import React, { useMemo, useState } from "react";

const baseMenuButtonStyle = {
  width: "100%",
  textAlign: "left",
  padding: "10px 12px",
  background: "transparent",
  border: "none",
  borderRadius: "8px",
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  gap: "10px",
  fontSize: "0.9rem",
  transition: "0.2s",
};

const AdminTopBar = ({
  isDark,
  userName,
  rawEmail,
  userRole,
  icons,
  onOpenSearch,
  onLogout,
  onSettings,
  onEditProfile,
  searchPlaceholder = "Search Command Center...",
  notificationMessage = "No new notifications right now.",
  showNotificationDot = false,
}) => {
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const iconSet = useMemo(
    () => ({
      search: icons.Search,
      bell: icons.Bell,
      chevronDown: icons.ChevronDown,
      settings: icons.Settings,
      editProfile: icons.EditProfile || icons.Edit,
      logout: icons.LogOut,
    }),
    [icons]
  );

  const menuHoverColor = isDark ? "rgba(255,255,255,0.05)" : "#f1f5f9";
  const cardBorder = isDark ? "1px solid rgba(255,255,255,0.1)" : "1px solid #e2e8f0";

  return (
    <div
      className="top-nav"
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        paddingBottom: "15px",
        borderBottom: isDark ? "1px solid rgba(255,255,255,0.05)" : "1px solid #e2e8f0",
        marginBottom: "25px",
      }}
    >
      <div style={{ flex: 1 }}></div>

      <div style={{ flex: 2, display: "flex", justifyContent: "center" }}>
        <button
          onClick={onOpenSearch}
          style={{
            width: "100%",
            maxWidth: "350px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: isDark ? "rgba(255,255,255,0.03)" : "#f8fafc",
            border: cardBorder,
            borderRadius: "100px",
            padding: "8px 16px",
            cursor: "text",
            transition: "all 0.2s ease",
            boxShadow: "0 2px 5px rgba(0,0,0,0.02)",
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.background = isDark ? "rgba(255,255,255,0.06)" : "#f1f5f9";
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.background = isDark ? "rgba(255,255,255,0.03)" : "#f8fafc";
          }}
        >
          <div style={{ display: "flex", alignItems: "center", color: "var(--text-secondary)" }}>
            <span style={{ marginRight: "10px", display: "flex" }}>{iconSet.search}</span>
            <span style={{ fontSize: "0.9rem" }}>{searchPlaceholder}</span>
          </div>
          <div
            style={{
              background: isDark ? "rgba(255,255,255,0.1)" : "#e2e8f0",
              padding: "2px 8px",
              borderRadius: "12px",
              fontSize: "0.75rem",
              color: "var(--text-secondary)",
              fontWeight: "bold",
            }}
          >
            ⌘K
          </div>
        </button>
      </div>

      <div style={{ flex: 1, display: "flex", justifyContent: "flex-end", alignItems: "center", gap: "15px" }}>
        <div style={{ position: "relative" }}>
          <button
            className="icon-btn glass-panel-soft"
            onClick={() => setIsNotifOpen((open) => !open)}
            style={{ position: "relative" }}
          >
            {iconSet.bell}
            {showNotificationDot && (
              <span
                style={{
                  position: "absolute",
                  top: "6px",
                  right: "8px",
                  width: "8px",
                  height: "8px",
                  background: "#2ecc71",
                  borderRadius: "50%",
                  animation: "pulseDot 2s infinite",
                }}
              ></span>
            )}
          </button>

          {isNotifOpen && (
            <div
              style={{
                position: "absolute",
                top: "calc(100% + 10px)",
                right: 0,
                width: "320px",
                background: isDark ? "#1e293b" : "#ffffff",
                border: cardBorder,
                borderRadius: "12px",
                boxShadow: "0 10px 25px rgba(0,0,0,0.15)",
                zIndex: 100,
                overflow: "hidden",
                animation: "slideDownFaded 0.2s ease-out",
              }}
            >
              <div
                style={{
                  padding: "15px",
                  borderBottom: isDark ? "1px solid rgba(255,255,255,0.05)" : "1px solid #f1f5f9",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <strong style={{ color: "var(--text-primary)" }}>Notifications</strong>
              </div>
              <div
                style={{
                  padding: "20px",
                  textAlign: "center",
                  color: "var(--text-secondary)",
                  fontSize: "0.9rem",
                }}
              >
                {notificationMessage}
              </div>
            </div>
          )}
        </div>

        <div style={{ position: "relative" }}>
          <div
            className="admin-profile-pill glass-panel-soft"
            onClick={() => setIsProfileOpen((open) => !open)}
            style={{
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "12px",
              padding: "6px 15px 6px 6px",
              border: cardBorder,
            }}
          >
            <div
              className="avatar-placeholder"
              style={{
                width: "36px",
                height: "36px",
                fontSize: "1.1rem",
                background: "#3498db",
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#fff",
                border: isDark ? "2px solid #fff" : "none",
              }}
            >
              {userName.charAt(0).toUpperCase()}
            </div>
            <span
              style={{
                color: "var(--text-secondary)",
                display: "flex",
                alignItems: "center",
                transform: isProfileOpen ? "rotate(180deg)" : "rotate(0deg)",
                transition: "0.2s",
              }}
            >
              {iconSet.chevronDown}
            </span>
          </div>

          {isProfileOpen && (
            <div
              style={{
                position: "absolute",
                top: "calc(100% + 10px)",
                right: 0,
                width: "250px",
                background: isDark ? "#1e293b" : "#ffffff",
                border: cardBorder,
                borderRadius: "12px",
                boxShadow: "0 10px 25px rgba(0,0,0,0.15)",
                zIndex: 100,
                overflow: "hidden",
                animation: "slideDownFaded 0.2s ease-out",
              }}
            >
              <div
                style={{
                  padding: "15px",
                  borderBottom: isDark ? "1px solid rgba(255,255,255,0.05)" : "1px solid #f1f5f9",
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  background: isDark ? "rgba(0,0,0,0.2)" : "#f8fafc",
                }}
              >
                <div
                  className="avatar-placeholder"
                  style={{
                    width: "40px",
                    height: "40px",
                    fontSize: "1.2rem",
                    background: "#3498db",
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#fff",
                  }}
                >
                  {userName.charAt(0).toUpperCase()}
                </div>
                <div style={{ overflow: "hidden" }}>
                  <div style={{ fontWeight: "bold", color: "var(--text-primary)", fontSize: "0.95rem" }}>{userName}</div>
                  <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)", textOverflow: "ellipsis", overflow: "hidden" }}>{rawEmail}</div>
                  <span
                    style={{
                      display: "inline-block",
                      background: "rgba(241, 196, 15, 0.1)",
                      color: "#f1c40f",
                      padding: "2px 6px",
                      borderRadius: "4px",
                      fontSize: "0.65rem",
                      fontWeight: "bold",
                      marginTop: "4px",
                      textTransform: "uppercase",
                    }}
                  >
                    {userRole}
                  </span>
                </div>
              </div>
              <div style={{ padding: "8px" }}>
                <button
                  style={{ ...baseMenuButtonStyle, color: "var(--text-primary)" }}
                  onClick={onSettings}
                  onMouseOver={(e) => {
                    e.currentTarget.style.background = menuHoverColor;
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.background = "transparent";
                  }}
                >
                  <span style={{ color: "var(--text-secondary)" }}>{iconSet.settings}</span>
                  Settings
                </button>
                <button
                  style={{ ...baseMenuButtonStyle, color: "var(--text-primary)", marginTop: "2px" }}
                  onClick={onEditProfile}
                  onMouseOver={(e) => {
                    e.currentTarget.style.background = menuHoverColor;
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.background = "transparent";
                  }}
                >
                  <span style={{ color: "var(--text-secondary)" }}>{iconSet.editProfile}</span>
                  Edit Profile
                </button>
              </div>
              <div style={{ padding: "8px", borderTop: isDark ? "1px solid rgba(255,255,255,0.05)" : "1px solid #f1f5f9" }}>
                <button
                  onClick={onLogout}
                  style={{ ...baseMenuButtonStyle, color: "#e74c3c", fontWeight: "bold" }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.background = "rgba(231, 76, 60, 0.1)";
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.background = "transparent";
                  }}
                >
                  {iconSet.logout}
                  Logout
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminTopBar;
