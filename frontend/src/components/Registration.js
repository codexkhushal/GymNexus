import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api"; 
import Sidebar from "./Sidebar";
import StatusBanner from "./StatusBanner";
import InlineFieldError from "./InlineFieldError";
import { sanitizeNameInput, sanitizePhoneInput, isValidName, isValidEmail, isValidPhone } from "../utils/formValidation";
import "../styles/Dashboard.css"; 

const Registration = () => {
  const [theme, setTheme] = useState(localStorage.getItem('gymTheme') || 'light');
  const navigate = useNavigate();
  const [plans, setPlans] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  
  const [imagePreview, setImagePreview] = useState(null);
  
  // UPDATED: Added paymentMethod to formData
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    gender: "Male",
    planId: "",
    paymentMethod: "Cash", // Default value
    registrationDate: new Date().toISOString().split('T')[0] 
  });

  useEffect(() => {
    const handleThemeUpdate = () => {
      setTheme(localStorage.getItem('gymTheme') || 'light');
    };
    
    window.addEventListener('themeChanged', handleThemeUpdate);
    return () => window.removeEventListener('themeChanged', handleThemeUpdate);
  }, []);

  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const res = await api.get("/plans");
        setPlans(res.data);
        if (res.data.length > 0) {
          setFormData(prev => ({ ...prev, planId: res.data[0].id })); 
        }
      } catch (error) {
        console.error("Error loading plans", error);
      }
    };
    fetchPlans();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "fullName") {
      setFormData({ ...formData, fullName: sanitizeNameInput(value) });
      setFieldErrors((prev) => ({ ...prev, fullName: "" }));
      return;
    }
    if (name === "phone") {
      setFormData({ ...formData, phone: sanitizePhoneInput(value) });
      setFieldErrors((prev) => ({ ...prev, phone: "" }));
      return;
    }
    setFormData({ ...formData, [name]: value });
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 200; 
          const scaleSize = MAX_WIDTH / img.width;
          canvas.width = MAX_WIDTH;
          canvas.height = img.height * scaleSize;

          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

          const compressedBase64 = canvas.toDataURL('image/jpeg', 0.6); 
          setImagePreview(compressedBase64);
        };
        img.src = event.target.result;
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitMessage(null);
    const nextErrors = {};

    if (!isValidName(formData.fullName)) {
      nextErrors.fullName = "Full name must contain letters only.";
    }
    if (!isValidEmail(formData.email)) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (!isValidPhone(formData.phone)) {
      nextErrors.phone = "Phone number must be exactly 10 digits.";
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setSubmitMessage({ type: "error", text: "Please fix the highlighted fields." });
      setIsSubmitting(false);
      return;
    }
    setFieldErrors({});
    try {
      const memberPayload = {
        fullName: formData.fullName,
        email: formData.email,
        phone: formData.phone,
        gender: formData.gender,
        registrationDate: formData.registrationDate,
        photoBase64: imagePreview 
      };
      
      const memberRes = await api.post("/members", memberPayload);
      const newMemberId = memberRes.data.id;

      if (formData.planId) {
        await api.post(`/members/${newMemberId}/assign-plan/${formData.planId}`, {
          paymentMethod: formData.paymentMethod
        });
      }

      setSubmitMessage({ type: "success", text: "Member created successfully. Redirecting to the member list..." });
      navigate("/members"); 
      
    } catch (error) {
      console.error("Registration failed", error);
      setSubmitMessage({ type: "error", text: "Registration could not be completed. Please verify the backend connection and try again." });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={`admin-layout ${theme === 'light' ? 'light' : ''}`}>
      <Sidebar />
      <div className="dashboard-container">
        <div className="dashboard-header">
          <h2>Member <span>Registration</span></h2>
          <p>Onboard a new client and assign their membership plan.</p>
        </div>

        <div className="main-grid">
          <div className="content-card glass-panel" style={{ gridColumn: '1 / -1', maxWidth: '800px', margin: '0 auto', width: '100%' }}>
            <div className="card-header">
              <h3>Registration Form</h3>
            </div>

            <StatusBanner
              message={submitMessage?.text}
              tone={submitMessage?.type}
              style={{ margin: '20px 20px 0' }}
            />
            
            <form onSubmit={handleSubmit} style={{ padding: '20px' }}>
              
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '30px' }}>
                <div style={{
                  width: '120px', height: '120px', borderRadius: '50%', background: 'var(--input-bg)',
                  border: '2px dashed var(--border-color)', display: 'flex', justifyContent: 'center',
                  alignItems: 'center', overflow: 'hidden', marginBottom: '15px'
                }}>
                  {imagePreview ? (
                    <img src={imagePreview} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <span style={{ fontSize: '3rem', color: 'var(--text-secondary)' }}>📷</span>
                  )}
                </div>
                <label className="btn-secondary glass-panel-soft" style={{ cursor: 'pointer', padding: '8px 16px', fontSize: '0.9rem', borderRadius: '8px' }}>
                  Upload / Take Photo
                  <input type="file" accept="image/*" capture="user" onChange={handleImageChange} style={{ display: 'none' }} />
                </label>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
                <div>
                  <label style={{ display: 'block', color: 'var(--text-secondary)', marginBottom: '8px', fontSize: '0.9rem' }}>Full Name</label>
                  <input 
                    name="fullName" 
                    value={formData.fullName} 
                    onChange={handleChange} 
                    required 
                    placeholder="e.g. John Doe" 
                    inputMode="text"
                    autoComplete="name"
                    className="date-select glass-panel-soft"
                    style={{ width: '100%', padding: '12px', color: 'var(--text-primary)' }}
                  />
                  <InlineFieldError message={fieldErrors.fullName} />
                </div>
                <div>
                  <label style={{ display: 'block', color: 'var(--text-secondary)', marginBottom: '8px', fontSize: '0.9rem' }}>Date of Registration</label>
                  <input 
                    type="date"
                    name="registrationDate" 
                    value={formData.registrationDate} 
                    onChange={handleChange} 
                    required 
                    className="date-select glass-panel-soft"
                    style={{ width: '100%', padding: '12px', color: 'var(--text-primary)' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
                <div>
                  <label style={{ display: 'block', color: 'var(--text-secondary)', marginBottom: '8px', fontSize: '0.9rem' }}>Email Address</label>
                  <input 
                    name="email" 
                    type="email" 
                    value={formData.email} 
                    onChange={handleChange} 
                    required 
                    placeholder="john@example.com" 
                    inputMode="email"
                    autoComplete="email"
                    className="date-select glass-panel-soft"
                    style={{ width: '100%', padding: '12px', color: 'var(--text-primary)' }}
                  />
                  <InlineFieldError message={fieldErrors.email} />
                </div>
                <div>
                  <label style={{ display: 'block', color: 'var(--text-secondary)', marginBottom: '8px', fontSize: '0.9rem' }}>Phone Number</label>
                  <input 
                    name="phone" 
                    value={formData.phone} 
                    onChange={handleChange} 
                    required 
                    placeholder="9876543210" 
                    inputMode="numeric"
                    maxLength="10"
                    className="date-select glass-panel-soft"
                    style={{ width: '100%', padding: '12px', color: 'var(--text-primary)' }}
                  />
                  <InlineFieldError message={fieldErrors.phone} />
                </div>
              </div>

              {/*  NEW: The row with Gender, Plan, and Payment Method */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr 1fr', gap: '15px', marginBottom: '30px' }}>
                <div>
                  <label style={{ display: 'block', color: 'var(--text-secondary)', marginBottom: '8px', fontSize: '0.9rem' }}>Gender</label>
                  <select 
                    name="gender" 
                    value={formData.gender} 
                    onChange={handleChange}
                    className="date-select glass-panel-soft"
                    style={{ width: '100%', padding: '12px', color: 'var(--text-primary)' }}
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                
                <div>
                  <label style={{ display: 'block', color: 'var(--text-secondary)', marginBottom: '8px', fontSize: '0.9rem' }}>Select Membership Plan</label>
                  <select 
                    name="planId" 
                    value={formData.planId} 
                    onChange={handleChange}
                    className="date-select glass-panel-soft"
                    style={{ width: '100%', padding: '12px', color: 'var(--text-primary)' }}
                  >
                     {plans.map(plan => (
                       <option key={plan.id} value={plan.id}>
                         {plan.planName} - ₹{plan.amount}
                       </option>
                     ))}
                  </select>
                </div>

                {/* THE NEW DROPDOWN */}
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', color: 'var(--accent-blue)', fontWeight: 'bold' }}>Payment Method</label>
                  <select 
                    name="paymentMethod" 
                    value={formData.paymentMethod} 
                    onChange={handleChange}
                    className="date-select glass-panel-soft"
                    style={{ width: '100%', padding: '12px', color: 'var(--text-primary)', border: '1px solid var(--accent-blue)' }}
                  >
                    <option value="Cash">💵 Cash</option>
                    <option value="UPI">📱 UPI / PhonePe</option>
                    <option value="Card">💳 Credit / Debit Card</option>
                  </select>
                </div>
              </div>

              <button type="submit" className="btn-primary" style={{ width: '100%', padding: '15px', fontSize: '1.1rem' }} disabled={isSubmitting}>
                {isSubmitting ? "Registering..." : "Register Member"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Registration;
