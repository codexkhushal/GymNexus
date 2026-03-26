import React from "react";

const tones = {
  success: {
    background: "rgba(46, 204, 113, 0.12)",
    color: "#2ecc71",
    border: "1px solid rgba(46, 204, 113, 0.2)"
  },
  error: {
    background: "rgba(231, 76, 60, 0.12)",
    color: "#e74c3c",
    border: "1px solid rgba(231, 76, 60, 0.2)"
  },
  info: {
    background: "rgba(52, 152, 219, 0.12)",
    color: "#3498db",
    border: "1px solid rgba(52, 152, 219, 0.2)"
  }
};

const StatusBanner = ({ message, tone = "info", style }) => {
  if (!message) return null;

  const palette = tones[tone] || tones.info;

  return (
    <div
      style={{
        padding: "12px 14px",
        borderRadius: "10px",
        background: palette.background,
        color: palette.color,
        border: palette.border,
        ...style
      }}
    >
      {message}
    </div>
  );
};

export default StatusBanner;
