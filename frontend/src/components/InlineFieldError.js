import React from "react";

const InlineFieldError = ({ message }) => {
  if (!message) return null;

  return (
    <div style={{ marginTop: "6px", color: "#e74c3c", fontSize: "0.8rem", fontWeight: 600, lineHeight: 1.4 }}>
      {message}
    </div>
  );
};

export default InlineFieldError;
