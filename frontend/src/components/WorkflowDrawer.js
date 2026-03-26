import React, { useState, useEffect } from 'react';
import '../styles/Dashboard.css'; 

const WorkflowDrawer = ({ isOpen, onClose, onSave, editData }) => {
  const [theme, setTheme] = useState(localStorage.getItem('gymTheme') || 'light');
  const isDark = theme === 'dark';

  const [step, setStep] = useState(1);
  const [error, setError] = useState('');
  
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    triggerEvent: 'PAYMENT_OVERDUE',
    triggerDays: 1,
    channel: 'WHATSAPP',
    messageTemplate: '',
    isActive: true
  });

  // Sync theme with parent
  useEffect(() => {
    const handleThemeUpdate = () => setTheme(localStorage.getItem('gymTheme') || 'light');
    window.addEventListener('themeChanged', handleThemeUpdate);
    return () => window.removeEventListener('themeChanged', handleThemeUpdate);
  }, []);

  //  PRE-FILL DATA WHEN EDITING
  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setError('');
      if (editData) {
        setFormData({
          id: editData.id,
          name: editData.name || '',
          description: editData.description || '',
          triggerEvent: editData.triggerEvent || 'PAYMENT_OVERDUE',
          triggerDays: editData.triggerDays !== undefined ? editData.triggerDays : 1,
          channel: editData.channel || 'WHATSAPP',
          messageTemplate: editData.messageTemplate || '',
          isActive: editData.isActive !== undefined ? editData.isActive : (editData.active !== undefined ? editData.active : true)
        });
      } else {
        // Reset form for "New Workflow"
        setFormData({
          name: '', description: '', triggerEvent: 'PAYMENT_OVERDUE',
          triggerDays: 1, channel: 'WHATSAPP', messageTemplate: '', isActive: true
        });
      }
    }
  }, [isOpen, editData]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    setError(''); // Clear error when user starts typing
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const insertVariable = (variable) => {
    setError('');
    setFormData({ ...formData, messageTemplate: formData.messageTemplate + `{${variable}}` });
  };

  //  STRICT VALIDATION LOGIC
  const validateStep = () => {
    if (step === 1) {
      if (!formData.name.trim()) { setError('Workflow Name is required.'); return false; }
      if (!formData.description.trim()) { setError('Description is required.'); return false; }
    } else if (step === 2) {
      if (!formData.triggerEvent) { setError('Please select a trigger event.'); return false; }
      if (formData.triggerDays === '' || formData.triggerDays < 0) { setError('Timeframe must be 0 or greater.'); return false; }
    } else if (step === 3) {
      if (!formData.messageTemplate.trim()) { setError('Message template cannot be empty.'); return false; }
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep()) setStep(step + 1);
  };

  const handleSave = () => {
    if (validateStep()) {
      onSave(formData);
    }
  };

  // Dynamic Dark Mode Styles
  const bgMain = isDark ? '#1e293b' : '#ffffff';
  const bgSecondary = isDark ? 'rgba(0,0,0,0.2)' : '#f8fafc';
  const borderCol = isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0';
  const textPrimary = isDark ? '#f8fafc' : '#0f172a';
  const textSecondary = isDark ? '#94a3b8' : '#64748b';

  const inputStyle = {
    width: '100%', padding: '12px 15px', borderRadius: '10px', 
    border: `1px solid ${borderCol}`, background: bgSecondary, color: textPrimary,
    marginBottom: '20px', fontSize: '0.95rem', outline: 'none', transition: '0.2s'
  };

  return (
    <>
      {/* Dark Overlay */}
      <div 
        onClick={onClose} 
        style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 9999, backdropFilter: 'blur(3px)' }}
      ></div>

      {/* Slide-out Drawer */}
      <div style={{
        position: 'fixed', top: 0, right: 0, width: '480px', maxWidth: '100vw', height: '100vh',
        background: bgMain, zIndex: 10000, boxShadow: '-10px 0 30px rgba(0,0,0,0.3)', borderLeft: `1px solid ${borderCol}`,
        display: 'flex', flexDirection: 'column', animation: 'slideInRight 0.3s cubic-bezier(0.25, 1, 0.5, 1) forwards'
      }}>
        
        {/* Drawer Header */}
        <div style={{ padding: '25px 30px', borderBottom: `1px solid ${borderCol}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: bgSecondary }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.4rem', color: textPrimary, fontWeight: '800' }}>
              {editData ? 'Edit Automation' : 'New Workflow'}
            </h2>
            <p style={{ margin: '5px 0 0 0', fontSize: '0.85rem', color: textSecondary, fontWeight: 'bold' }}>Step {step} of 3</p>
          </div>
          <button onClick={onClose} style={{ background: isDark ? 'rgba(255,255,255,0.05)' : '#e2e8f0', border: 'none', width: '36px', height: '36px', borderRadius: '50%', fontSize: '1.2rem', cursor: 'pointer', color: textSecondary, display: 'flex', justifyContent: 'center', alignItems: 'center', transition: '0.2s' }} onMouseOver={(e)=>e.currentTarget.style.background='#e74c3c'} onMouseOut={(e)=>e.currentTarget.style.background=isDark?'rgba(255,255,255,0.05)':'#e2e8f0'}>
            ✕
          </button>
        </div>

        {/*  Validation Error Banner */}
        {error && (
          <div style={{ background: 'rgba(231,76,60,0.1)', color: '#e74c3c', padding: '12px 25px', fontSize: '0.85rem', fontWeight: 'bold', borderBottom: '1px solid rgba(231,76,60,0.2)', display: 'flex', alignItems: 'center', gap: '10px' }}>
            ⚠️ {error}
          </div>
        )}

        {/* Drawer Content */}
        <div style={{ padding: '30px', flex: 1, overflowY: 'auto' }}>
          
          {/* STEP 1: Basic Info */}
          {step === 1 && (
            <div className="fade-in">
              <h3 style={{ marginBottom: '25px', color: textPrimary, fontSize: '1.2rem' }}>1. Basic Information</h3>
              
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 'bold', marginBottom: '8px', color: textSecondary }}>Rule Name *</label>
              <input type="text" name="name" value={formData.name} onChange={handleChange} placeholder="e.g., Overdue Payment Reminder" style={inputStyle} />
              
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 'bold', marginBottom: '8px', color: textSecondary }}>Description *</label>
              <textarea name="description" value={formData.description} onChange={handleChange} placeholder="What does this rule do?" rows="3" style={{...inputStyle, resize: 'none'}} />
            </div>
          )}

          {/* STEP 2: Trigger Condition */}
          {step === 2 && (
            <div className="fade-in">
              <h3 style={{ marginBottom: '25px', color: textPrimary, fontSize: '1.2rem' }}>2. When should this fire?</h3>
              
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 'bold', marginBottom: '8px', color: textSecondary }}>Trigger Event *</label>
              <select name="triggerEvent" value={formData.triggerEvent} onChange={handleChange} style={inputStyle}>
                <option value="PAYMENT_OVERDUE" style={{color: 'black'}}>Invoice is Overdue</option>
                <option value="PAYMENT_RECEIVED" style={{color: 'black'}}>Payment Successfully Received</option>
                <option value="MEMBERSHIP_EXPIRING" style={{color: 'black'}}>Membership Expiring Soon</option>
                <option value="MEMBERSHIP_EXPIRED" style={{color: 'black'}}>Membership Has Expired</option>
                <option value="MISSED_CHECKIN" style={{color: 'black'}}>Member Missed Check-ins (Low Attendance)</option>
                <option value="NEW_MEMBER" style={{color: 'black'}}>New Member Registered (Welcome)</option>
                <option value="BIRTHDAY_WISH" style={{color: 'black'}}>Member Birthday</option>
              </select>

              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 'bold', marginBottom: '8px', color: textSecondary }}>Timeframe (Days) *</label>
              <input type="number" name="triggerDays" value={formData.triggerDays} onChange={handleChange} min="0" placeholder="e.g., 2" style={inputStyle} />
              
              <div style={{ background: isDark ? 'rgba(52, 152, 219, 0.1)' : '#e0f2fe', padding: '15px', borderRadius: '10px', border: `1px solid ${isDark ? 'rgba(52,152,219,0.2)' : '#bae6fd'}`, display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                <span style={{ fontSize: '1.2rem' }}>💡</span>
                <p style={{ fontSize: '0.85rem', color: isDark ? '#bae6fd' : '#0284c7', margin: 0, lineHeight: 1.5 }}>
                  This automation will trigger exactly <strong>{formData.triggerDays || '0'} days</strong> relative to the event. (e.g., 3 days before expiry, or 1 day after payment).
                </p>
              </div>
            </div>
          )}

          {/* STEP 3: Message Template */}
          {step === 3 && (
            <div className="fade-in">
              <h3 style={{ marginBottom: '25px', color: textPrimary, fontSize: '1.2rem' }}>3. What should it say?</h3>
              
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 'bold', marginBottom: '8px', color: textSecondary }}>Delivery Channel *</label>
              <select name="channel" value={formData.channel} onChange={handleChange} style={inputStyle}>
                <option value="WHATSAPP" style={{color: 'black'}}>WhatsApp Message</option>
                <option value="EMAIL" style={{color: 'black'}}>Email Alert</option>
                <option value="SMS" style={{color: 'black'}}>SMS Text Message</option>
              </select>

              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 'bold', marginBottom: '8px', color: textSecondary }}>Message Template *</label>
              
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '15px' }}>
                {['Member_Name', 'Plan_Name', 'Amount_Due', 'Due_Date', 'Coach_Name', 'Gym_Name'].map(variable => (
                  <span 
                    key={variable} 
                    onClick={() => insertVariable(variable)}
                    style={{ background: 'rgba(241,196,15,0.1)', color: '#f1c40f', padding: '6px 12px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 'bold', cursor: 'pointer', border: '1px solid rgba(241,196,15,0.3)', transition: '0.2s' }}
                    onMouseOver={(e)=>e.currentTarget.style.background='rgba(241,196,15,0.2)'}
                    onMouseOut={(e)=>e.currentTarget.style.background='rgba(241,196,15,0.1)'}
                  >
                    +{variable}
                  </span>
                ))}
              </div>

              <textarea name="messageTemplate" value={formData.messageTemplate} onChange={handleChange} placeholder="Hi {Member_Name}, your {Plan_Name} bill is due..." rows="8" style={{...inputStyle, resize: 'none', fontFamily: 'monospace', lineHeight: '1.5'}} />
            </div>
          )}

        </div>

        {/* Drawer Footer / Navigation Buttons */}
        <div style={{ padding: '20px 30px', borderTop: `1px solid ${borderCol}`, display: 'flex', justifyContent: 'space-between', background: bgSecondary }}>
          <button 
            onClick={() => { setError(''); setStep(step - 1); }} 
            disabled={step === 1}
            style={{ padding: '12px 25px', background: 'transparent', border: `2px solid ${borderCol}`, borderRadius: '10px', color: textPrimary, cursor: step === 1 ? 'not-allowed' : 'pointer', opacity: step === 1 ? 0.4 : 1, fontWeight: 'bold', fontSize: '0.9rem' }}
          >
            Back
          </button>
          
          {step < 3 ? (
            <button onClick={handleNext} className="btn-primary" style={{ padding: '12px 25px', borderRadius: '10px', fontSize: '0.9rem', fontWeight: 'bold' }}>
              Next Step
            </button>
          ) : (
            <button onClick={handleSave} className="btn-primary" style={{ padding: '12px 25px', borderRadius: '10px', fontSize: '0.9rem', fontWeight: 'bold', background: '#2ecc71', boxShadow: '0 4px 15px rgba(46,204,113,0.3)' }}>
              {editData ? 'Update Workflow' : 'Save & Activate'}
            </button>
          )}
        </div>
      </div>

      <style>{`
        @keyframes slideInRight { from { transform: translateX(100%); } to { transform: translateX(0); } }
        .fade-in { animation: fadeIn 0.3s ease forwards; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </>
  );
};

export default WorkflowDrawer;
