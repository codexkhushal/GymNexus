import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import AdminTopBar from "./AdminTopBar";
import Sidebar from "./Sidebar";
import StatusBanner from "./StatusBanner";
import InlineFieldError from "./InlineFieldError";
import { sendWhatsAppMessage } from "../utils/whatsapp";
import { sanitizeNameInput, sanitizePhoneInput, isValidName, isValidEmail, isValidPhone } from "../utils/formValidation";
import "../styles/Dashboard.css"; 

const Members = () => {
  const [theme, setTheme] = useState(localStorage.getItem('gymTheme') || 'light');
  const isDark = theme === 'dark';
  const navigate = useNavigate();

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  
  const searchInputRef = useRef(null);

  const rawEmail = localStorage.getItem('userEmail') || 'admin@gymnexus.com';
  const userName = rawEmail.split('@')[0];
  const userRole = localStorage.getItem('userRole') || 'ADMIN';
  
  const [members, setMembers] = useState([]);
  const [plans, setPlans] = useState([]); 
  const [coaches, setCoaches] = useState([]); 
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [filterPlan, setFilterPlan] = useState("All"); 
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 7; 
  const [showActive, setShowActive] = useState(true); 
  
  const [selectedMember, setSelectedMember] = useState(null); 
  const [paymentInput, setPaymentInput] = useState(''); 
  const [activeDropdown, setActiveDropdown] = useState(null); 
  const [fieldErrors, setFieldErrors] = useState({});
  
  const [freezeModal, setFreezeModal] = useState({ open: false, memberId: null, days: 7 });
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef(null); 

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [editMember, setEditMember] = useState({
    id: '', fullName: '', email: '', phone: '', assignedCoachName: 'Unassigned'
  });

  const [newMember, setNewMember] = useState({
    fullName: '', email: '', phone: '', photoBase64: '', 
    planId: '', totalFee: '', paymentType: 'Full', 
    paidAmount: '', paymentMethod: 'UPI', assignedCoachName: 'Unassigned'
  });

  const Icons = {
    Search: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
    Filter: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>,
    MoreVertical: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/></svg>,
    Phone: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>,
    Mail: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>,
    ChevronLeft: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>,
    ChevronRight: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>,
    Plus: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>,
    Upload: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>,
    Users: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>,
    TrendingUp: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline><polyline points="17 6 23 6 23 12"></polyline></svg>,
    Archive: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="21 8 21 21 3 21 3 8"></polyline><rect x="1" y="3" width="22" height="5"></rect><line x1="10" y1="12" x2="14" y2="12"></line></svg>,
    AlertCircle: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>,
    Eye: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>,
    Snowflake: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="2" y1="12" x2="22" y2="12"></line><line x1="12" y1="2" x2="12" y2="22"></line><path d="M20 16l-4-4 4-4"></path><path d="M4 8l4 4-4 4"></path><path d="M16 4l-4 4-4-4"></path><path d="M8 20l4-4 4 4"></path></svg>,
    Bell: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>,
    ChevronDown: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>,
    Settings: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>,
    EditProfile: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>,
    LogOut: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>,
    UserPlus: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>,
    CreditCard: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>,
    QrCode: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>,
    MapPin: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 0-18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>,
    WhatsApp: <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>
  };

  useEffect(() => {
    document.title = "Member Directory — NEXUS";
    const handleThemeUpdate = () => setTheme(localStorage.getItem('gymTheme') || 'light');
    window.addEventListener('themeChanged', handleThemeUpdate);
    const handleClickOutside = (e) => {
      if (!e.target.closest('.dropdown-container')) setActiveDropdown(null);
    };
    document.addEventListener('click', handleClickOutside);
    return () => {
      window.removeEventListener('themeChanged', handleThemeUpdate);
      document.removeEventListener('click', handleClickOutside);
    };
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

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [membersRes, plansRes, coachesRes] = await Promise.all([
        api.get("/members"),
        api.get("/plans").catch(() => ({ data: [] })),
        api.get("/trainers").catch(() => ({ data: [] }))
      ]);
      setMembers(membersRes.data || []);
      setPlans(plansRes.data || []);
      setCoaches((coachesRes.data || []).filter(c => c.status === 'Active' || !c.status));
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handlePhotoCapture = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewMember({ ...newMember, photoBase64: reader.result });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleNewMemberChange = (e) => {
    const { name, value } = e.target;
    let normalizedValue = value;
    if (name === 'fullName') {
      normalizedValue = sanitizeNameInput(value);
    }
    if (name === 'phone') {
      normalizedValue = sanitizePhoneInput(value);
    }
    let updatedMember = { ...newMember, [name]: normalizedValue };
    if (name === 'planId') {
      const selectedPlan = plans.find(p => p.id.toString() === value);
      if (selectedPlan) {
        updatedMember.totalFee = selectedPlan.amount;
        if (updatedMember.paymentType === 'Full') {
          updatedMember.paidAmount = selectedPlan.amount;
        }
      } else {
        updatedMember.totalFee = '';
        updatedMember.paidAmount = '';
      }
    }
    if (name === 'paymentType') {
      if (value === 'Full') updatedMember.paidAmount = updatedMember.totalFee;
      else updatedMember.paidAmount = ''; 
    }
    if (name === 'totalFee' && updatedMember.paymentType === 'Full') {
      updatedMember.paidAmount = value; 
    }
    setNewMember(updatedMember);
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleAddNewMember = async (e) => {
    e.preventDefault();
    setFeedback(null);
    const nextErrors = {};
    if (newMember.paymentType === 'Partial' && Number(newMember.paidAmount) > Number(newMember.totalFee)) {
      nextErrors.paidAmount = "Paid amount cannot be higher than the total fee.";
    }
    if (!isValidName(newMember.fullName)) {
      nextErrors.fullName = "Name must contain letters only.";
    }
    if (!isValidEmail(newMember.email)) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (!isValidPhone(newMember.phone)) {
      nextErrors.phone = "Phone number must be exactly 10 digits.";
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setFeedback({ type: 'error', text: "Please fix the highlighted fields." });
      return;
    }
    setFieldErrors({});
    try {
      setIsSubmitting(true);
      const payload = {
        fullName: newMember.fullName,
        email: newMember.email,
        phone: newMember.phone,
        active: true,
        totalFee: Number(newMember.totalFee),
        paidAmount: Number(newMember.paidAmount),
        paymentMethod: newMember.paymentMethod,
        photoBase64: newMember.photoBase64,
        assignedCoachName: newMember.assignedCoachName !== 'Unassigned' ? newMember.assignedCoachName : null,
        membershipType: { id: newMember.planId } 
      };
      await api.post('/members', payload);
      setIsAddModalOpen(false);
      fetchData(); 
      setNewMember({ fullName: '', email: '', phone: '', photoBase64: '', planId: '', totalFee: '', paymentType: 'Full', paidAmount: '', paymentMethod: 'UPI', assignedCoachName: 'Unassigned' });
      setFeedback({ type: 'success', text: "Member added successfully." });
    } catch (error) {
      setFeedback({ type: 'error', text: "Could not add this member. Please check the details and try again." });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogPayment = async (e) => {
    e.preventDefault();
    const amountToPay = parseFloat(paymentInput);
    if (!amountToPay || amountToPay <= 0) {
      setFeedback({ type: 'error', text: "Enter a valid payment amount." });
      return;
    }

    const currentTotal = selectedMember.totalFee || 0;
    const currentPaid = selectedMember.paidAmount || 0;
    const outstanding = currentTotal - currentPaid;

    if (amountToPay > outstanding) {
      setFeedback({ type: 'error', text: "Payment cannot be higher than the outstanding balance." });
      return;
    }

    try {
      await api.post('/payments', {
        memberId: selectedMember.id,
        planId: selectedMember.membershipType?.id,
        amount: amountToPay,
        paymentDate: new Date().toISOString(),
        paymentMethod: selectedMember.paymentMethod || 'UPI',
        status: 'Completed'
      });
      await fetchData();
      setPaymentInput('');
      setFeedback({ type: 'success', text: `Payment of ₹${amountToPay.toLocaleString('en-IN')} logged successfully.` });
    } catch (error) {
      setFeedback({ type: 'error', text: "Payment could not be recorded." });
    }
  };

  const handleWhatsAppNudge = () => {
    if (!selectedMember || !selectedMember.phone) return alert("This member does not have a phone number saved.");
    const balance = (selectedMember.totalFee || 0) - (selectedMember.paidAmount || 0);
    let message = balance > 0 
      ? `Hi ${selectedMember.fullName}, this is NEXUS Gym. You have an outstanding balance of ₹${balance.toLocaleString()} for your ${selectedMember.membershipType?.planName || 'membership'}. Please clear it at your earliest convenience. Thank you!`
      : `Hi ${selectedMember.fullName}, this is NEXUS Gym. Just checking in! We hope you're enjoying your ${selectedMember.membershipType?.planName || 'membership'}. Keep up the great work! 💪`;
    sendWhatsAppMessage(selectedMember.phone, message);
  };

  const handleEmailNudge = () => {
    if (!selectedMember || !selectedMember.email) return alert("This member does not have an email address saved.");
    const balance = (selectedMember.totalFee || 0) - (selectedMember.paidAmount || 0);
    const subject = encodeURIComponent("Update from NEXUS Gym");
    let body = balance > 0 
      ? `Hi ${selectedMember.fullName},\n\nThis is NEXUS Gym. You have an outstanding balance of ₹${balance.toLocaleString()} for your ${selectedMember.membershipType?.planName || 'membership'}. Please clear it at your earliest convenience.\n\nThank you!\nNEXUS Gym Team`
      : `Hi ${selectedMember.fullName},\n\nJust checking in! We hope you're enjoying your ${selectedMember.membershipType?.planName || 'membership'} at NEXUS Gym. Keep up the great work! 💪\n\nBest,\nNEXUS Gym Team`;
    window.location.href = `mailto:${selectedMember.email}?subject=${subject}&body=${encodeURIComponent(body)}`;
  };

  const handleSystemReminder = async () => {
    if (!selectedMember || !selectedMember.email) {
      setFeedback({ type: 'error', text: "This member does not have an email address saved." });
      return;
    }
    try {
      const response = await api.post(`/members/${selectedMember.id}/remind`);
      setFeedback({ type: 'success', text: response.data || "Official reminder sent." });
    } catch (error) {
      setFeedback({ type: 'error', text: error.response?.data || "System reminder could not be sent." });
    }
  };

  const openEditModal = (memberToEdit = selectedMember) => {
    setEditMember({
      id: memberToEdit.id,
      fullName: memberToEdit.fullName || '',
      email: memberToEdit.email || '',
      phone: memberToEdit.phone || '',
      assignedCoachName: memberToEdit.assignedCoachName || 'Unassigned'
    });
    setIsEditModalOpen(true);
    setActiveDropdown(null);
  };

  const handleUpdateMember = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!isValidName(editMember.fullName)) {
      nextErrors.fullName = "Name must contain letters only.";
    }
    if (!isValidEmail(editMember.email)) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (!isValidPhone(editMember.phone)) {
      nextErrors.phone = "Phone number must be exactly 10 digits.";
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setFeedback({ type: 'error', text: "Please fix the highlighted fields." });
      return;
    }
    setFieldErrors({});
    try {
      setIsUpdating(true);
      await api.put(`/members/${editMember.id}`, {
        fullName: editMember.fullName,
        email: editMember.email,
        phone: editMember.phone,
        assignedCoachName: editMember.assignedCoachName !== 'Unassigned' ? editMember.assignedCoachName : null
      });
      setIsEditModalOpen(false);
      fetchData(); 
      if (selectedMember && selectedMember.id === editMember.id) {
        setSelectedMember(prev => ({
          ...prev,
          fullName: editMember.fullName,
          email: editMember.email,
          phone: editMember.phone,
          assignedCoachName: editMember.assignedCoachName !== 'Unassigned' ? editMember.assignedCoachName : null
        }));
      }
      setFeedback({ type: 'success', text: "Member details updated." });
    } catch (error) {
      setFeedback({ type: 'error', text: "Member details could not be updated." });
    } finally {
      setIsUpdating(false);
    }
  };

  const submitFreeze = async () => {
    try {
      await api.put(`/members/${freezeModal.memberId}/status`, {
        active: false,
        freezeDays: Number(freezeModal.days)
      });
      await fetchData();
      setFreezeModal({ open: false, memberId: null, days: 7 });
      setFeedback({ type: 'success', text: `Membership frozen for ${freezeModal.days} days.` });
      setShowActive(false); 
    } catch (error) { setFeedback({ type: 'error', text: error.response?.data || "Membership could not be frozen." }); }
  };

  const handleUnfreeze = async (id) => {
    try {
      await api.put(`/members/${id}/status`, { active: true });
      await fetchData();
      setFeedback({ type: 'success', text: "Membership reactivated." });
    } catch (error) { setFeedback({ type: 'error', text: "Membership could not be reactivated." }); }
  };

  const handleArchive = async (id) => {
    if (window.confirm("Move this member to the Archives? Their data will be saved safely.")) {
      try {
        await api.delete(`/members/${id}`); 
        setSelectedMember(null); 
        fetchData(); 
        setFeedback({ type: 'success', text: "Member moved to the archive." });
      } catch (error) { setFeedback({ type: 'error', text: "Member could not be archived." }); }
    }
  };

  const handlePermanentDelete = async (id) => {
    if (window.confirm("WARNING: This will permanently wipe this member and all their payment history from the database. This cannot be undone!")) {
      try {
        await api.delete(`/members/${id}/permanent`); 
        setSelectedMember(null); 
        fetchData(); 
        setFeedback({ type: 'success', text: "Member permanently deleted." });
      } catch (error) { setFeedback({ type: 'error', text: "Member could not be permanently deleted." }); }
    }
  };

  const getAvatarColor = (name) => {
    if (!name) return { bg: '#e0f2fe', text: '#3498db', border: 'rgba(52, 152, 219, 0.3)' };
    const colors = [
      { bg: '#e0f2fe', text: '#3498db', border: 'rgba(52, 152, 219, 0.3)' }, 
      { bg: '#dcfce7', text: '#16a34a', border: 'rgba(22, 163, 74, 0.3)' },  
      { bg: '#fef3c7', text: '#d97706', border: 'rgba(217, 119, 6, 0.3)' },  
      { bg: '#f3e8ff', text: '#9333ea', border: 'rgba(147, 51, 234, 0.3)' }, 
      { bg: '#ffe4e6', text: '#e11d48', border: 'rgba(225, 29, 72, 0.3)' }   
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
  };

  const filteredMembers = members.filter(member => {
    const matchesSearch = member.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) || member.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesPlan = filterPlan === 'All' || member.membershipType?.planName === filterPlan;
    const isArchived = !member.active; 
    return matchesSearch && matchesPlan && (showActive ? !isArchived : isArchived);
  });

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentMembers = filteredMembers.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.max(1, Math.ceil(filteredMembers.length / itemsPerPage));

  useEffect(() => { setCurrentPage(1); }, [searchTerm, filterPlan, showActive]);

  const totalActiveCount = members.filter(m => m.active).length;
  const archivedCount = members.filter(m => !m.active).length;
  const outstandingRevenue = members.reduce((sum, m) => sum + ((m.totalFee || 0) - (m.paidAmount || 0)), 0);
  const thirtyDaysAgo = new Date(); thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const newSignupsCount = members.filter(m => m.joinDate && new Date(m.joinDate) >= thirtyDaysAgo).length;

  const planCounts = plans.reduce((acc, plan) => {
    acc[plan.planName] = members.filter(m => m.membershipType?.planName === plan.planName).length;
    return acc;
  }, {});

  const inputBg = isDark ? 'rgba(0,0,0,0.2)' : '#ffffff';
  const inputBorder = isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #cbd5e1';

  const searchLinks = [
    { name: 'Dashboard Overview', path: '/dashboard', category: 'Overview', icon: Icons.TrendingUp, keywords: 'home main stats' },
    { name: 'Add New Member', path: '/members', category: 'Members', icon: Icons.UserPlus, keywords: 'create client new person' },
    { name: 'Member Directory', path: '/members', category: 'Members', icon: Icons.Users, keywords: 'list clients people everyone' },
    { name: 'Membership Plans', path: '/plans', category: 'Members', icon: Icons.Plus, keywords: 'pricing packages tiers' },
    { name: 'Front Desk QR Scanner', path: '/scanner', category: 'Members', icon: Icons.QrCode, keywords: 'check-in checkin scan camera' },
    { name: 'Record Payment', path: '/finance', category: 'Finance', icon: Icons.CreditCard, keywords: 'collect fee cash dues' },
    { name: 'Revenue Analytics', path: '/revenue', category: 'Finance', icon: Icons.TrendingUp, keywords: 'money chart graphs profit' },
    { name: 'Attendance Logs', path: '/attendance-logs', category: 'Automation', icon: Icons.MapPin, keywords: 'history past checkins' },
    { name: 'System Alerts', path: '/alerts', category: 'Automation', icon: Icons.Bell, notifications: 'logs errors issues' },
    { name: 'Coaches Management', path: '/coaches', category: 'Operations', icon: Icons.Users, keywords: 'staff trainers employees' },
    { name: 'Inventory Hub', path: '/inventory', category: 'Operations', icon: Icons.AlertCircle, keywords: 'stock assets equipment whey' },
    { name: 'System Settings', path: '/settings', category: 'Admin', icon: Icons.Settings, keywords: 'preferences configure' },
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
    <div className={`admin-layout ${theme === 'light' ? 'light' : ''}`} style={{ overflowX: 'hidden' }}>
      <Sidebar />
      
      <style>{`
        @keyframes pulseDot {
          0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(46, 204, 113, 0.7); }
          70% { transform: scale(1); box-shadow: 0 0 0 6px rgba(46, 204, 113, 0); }
          100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(46, 204, 113, 0); }
        }
        @keyframes slideDownFaded {
          0% { opacity: 0; transform: translateY(-10px) scale(0.98); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>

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
        />

        <div className="dashboard-header" style={{ marginBottom: '30px' }}>
          <h2>Member <span>Directory</span></h2>
          <p>Manage your fitness community, billing, and attendance.</p>
        </div>

        <StatusBanner
          message={feedback?.text}
          tone={feedback?.type}
          style={{ marginBottom: '20px' }}
        />

        <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: '30px' }}>
          <div className="kpi-card glass-panel" style={{ padding: '20px' }}>
            <div className="kpi-header">
              <div className="kpi-text"><span className="kpi-title">Total Active</span><span className="kpi-value">{totalActiveCount}</span></div>
              <div className="kpi-icon blue-glow" style={{ padding: '10px', display: 'flex' }}>{Icons.Users}</div>
            </div>
          </div>
          <div className="kpi-card glass-panel" style={{ padding: '20px' }}>
            <div className="kpi-header">
              <div className="kpi-text"><span className="kpi-title">New Signups (30d)</span><span className="kpi-value">{newSignupsCount}</span></div>
              <div className="kpi-icon emerald-glow" style={{ padding: '10px', display: 'flex' }}>{Icons.TrendingUp}</div>
            </div>
          </div>
          <div className="kpi-card glass-panel" style={{ padding: '20px' }}>
            <div className="kpi-header">
              <div className="kpi-text"><span className="kpi-title">Archived Members</span><span className="kpi-value">{archivedCount}</span></div>
              <div className="kpi-icon" style={{ background: 'rgba(160, 165, 177, 0.15)', color: '#64748b', padding: '10px', display: 'flex', borderRadius: '12px' }}>{Icons.Archive}</div>
            </div>
          </div>
          <div className="kpi-card glass-panel" style={{ padding: '20px' }}>
            <div className="kpi-header">
              <div className="kpi-text"><span className="kpi-title">Pending Revenue</span><span className="kpi-value">₹{outstandingRevenue.toLocaleString()}</span></div>
              <div className={`kpi-icon ${outstandingRevenue > 0 ? 'red-glow' : 'green-glow'}`} style={{ padding: '10px', display: 'flex' }}>{Icons.AlertCircle}</div>
            </div>
          </div>
        </div>

        <div className="main-grid">
          <div className="content-card glass-panel" style={{ gridColumn: '1 / -1', padding: '0' }}>
            
            <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px', padding: '20px', borderBottom: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', gap: '15px', alignItems: 'center', flex: 1 }}>
                <div className="view-toggle glass-panel-soft" style={{ display: 'flex', borderRadius: '10px', padding: '4px' }}>
                  <button onClick={() => setShowActive(true)} style={{ padding: '6px 12px', borderRadius: '8px', border: 'none', cursor: 'pointer', background: showActive ? '#f1c40f' : 'transparent', color: showActive ? '#000' : 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 'bold', transition: '0.2s' }}>Active</button>
                  <button onClick={() => setShowActive(false)} style={{ padding: '6px 12px', borderRadius: '8px', border: 'none', cursor: 'pointer', background: !showActive ? '#f1c40f' : 'transparent', color: !showActive ? '#000' : 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 'bold', transition: '0.2s' }}>Archives</button>
                </div>
                
                <div className="search-shell compact" style={{ width: '300px', opacity: (!showActive && archivedCount === 0) ? 0.5 : 1, pointerEvents: (!showActive && archivedCount === 0) ? 'none' : 'auto' }}>
                  <span className="search-shell-icon">{Icons.Search}</span>
                  <input type="text" placeholder="Search by name or email..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                  <span className="search-shell-meta">CTRL K</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', background: inputBg, border: inputBorder, borderRadius: '10px', padding: '8px 15px', opacity: (!showActive && archivedCount === 0) ? 0.5 : 1, pointerEvents: (!showActive && archivedCount === 0) ? 'none' : 'auto' }}>
                  <span style={{ color: 'var(--text-secondary)', marginRight: '10px', display: 'flex' }}>{Icons.Filter}</span>
                  <select value={filterPlan} onChange={(e) => setFilterPlan(e.target.value)} style={{ background: 'transparent', border: 'none', color: 'var(--text-primary)', outline: 'none', fontSize: '0.9rem', cursor: 'pointer' }}>
                    <option value="All" style={{color: 'black'}}>All Plans ({members.length})</option>
                    {plans.map(p => <option key={p.id} value={p.planName} style={{color: 'black'}}>{p.planName} ({planCounts[p.planName] || 0})</option>)}
                  </select>
                </div>
              </div>

              {userRole === 'ADMIN' && showActive && (
                <button className="btn-primary" onClick={() => setIsAddModalOpen(true)} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>{Icons.Plus} Add Member</button>
              )}
            </div>

            {loading ? (
              <div style={{ padding: '60px 20px', textAlign: 'center' }}>
                <svg className="spin-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#f1c40f" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>
                <p style={{ color: 'var(--text-secondary)', marginTop: '10px' }}>Syncing members...</p>
              </div>
            ) : (
              <>
                <div className="table-responsive" style={{ minHeight: '400px' }}>
                  <table className="saas-table">
                    <thead>
                      <tr>
                        <th>Member Profile</th>
                        <th>Contact Info</th>
                        <th>Plan & Coach</th>
                        <th>Fee Status</th>
                        <th>Status</th>
                        <th style={{ textAlign: 'right', paddingRight: '20px' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {currentMembers.length > 0 ? currentMembers.map((member) => {
                        const balance = (member.totalFee || 0) - (member.paidAmount || 0);
                        const isFullyPaid = balance <= 0;
                        const avatarStyle = getAvatarColor(member.fullName);

                        return (
                          <tr key={member.id} className="hover-row" style={{ transition: 'background-color 0.2s', cursor: 'pointer' }} onClick={(e) => { if(!e.target.closest('button') && !e.target.closest('.dropdown-container')) setSelectedMember(member); }}>
                            <td className="user-cell">
                              <div className="avatar-placeholder" style={{ width: '40px', height: '40px', background: isDark ? 'rgba(255,255,255,0.05)' : avatarStyle.bg, color: avatarStyle.text, border: `1px solid ${avatarStyle.border}` }}>
                                {member.photoBase64 ? <img src={member.photoBase64} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : member.fullName?.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <strong className="bold-cell" style={{ display: 'block', color: 'var(--text-primary)' }}>{member.fullName}</strong>
                                <span className="muted-cell" style={{ fontSize: '0.75rem' }}>ID: MEM-{String(member.id).padStart(4, '0')}</span>
                              </div>
                            </td>
                            <td>
                              <div style={{ fontSize: '0.85rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                                <span style={{ color: 'var(--text-secondary)' }}>{Icons.Mail}</span> {member.email}
                              </div>
                              <div className="muted-cell" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span style={{ color: 'var(--text-secondary)' }}>{Icons.Phone}</span> {member.phone || 'No Phone'}
                              </div>
                            </td>
                            <td>
                              <span className="plan-badge premium" style={{ display: 'inline-block', marginBottom: '5px' }}>{member.membershipType?.planName || "No Plan"}</span>
                              <div className="muted-cell" style={{ fontSize: '0.75rem' }}>Coach: {member.assignedCoachName || 'Self'}</div>
                            </td>
                            <td>
                              {member.totalFee > 0 ? (
                                isFullyPaid ? (
                                  <span className="status-badge paid">● Fully Paid</span>
                                ) : (
                                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                                    <span style={{ color: '#e74c3c', fontWeight: 'bold', fontSize: '0.85rem' }}>Due: ₹{balance.toLocaleString()}</span>
                                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Paid: ₹{member.paidAmount || 0}</span>
                                  </div>
                                )
                              ) : (
                                <span className="status-badge" style={{ background: 'rgba(148, 163, 184, 0.1)', color: '#64748b' }}>No Plan Assigned</span>
                              )}
                            </td>
                            <td>
                              <span className={`status-badge ${member.active ? "paid" : "overdue"}`} style={{ background: 'transparent', padding: 0 }}>
                                ● {member.active ? "Active" : member.requestedFreezeDays ? "Frozen" : "Archived"}
                              </span>
                            </td>
                            <td style={{ textAlign: 'right', paddingRight: '20px', position: 'relative' }} className="dropdown-container">
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '10px' }}>
                                <button onClick={(e) => { e.stopPropagation(); setSelectedMember(member); }} style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'transparent', border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : '#cbd5e1'}`, borderRadius: '6px', padding: '4px 10px', fontSize: '0.75rem', color: 'var(--text-primary)', cursor: 'pointer', transition: '0.2s' }}>
                                  {Icons.Eye} View
                                </button>
                                
                                <button onClick={(e) => { e.stopPropagation(); setActiveDropdown(activeDropdown === member.id ? null : member.id); }} style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: '5px' }}>
                                  {Icons.MoreVertical}
                                </button>
                              </div>
                              
                              {activeDropdown === member.id && (
                                <div style={{ position: 'absolute', top: '100%', right: '20px', width: '160px', background: isDark ? '#1e293b' : '#ffffff', border: inputBorder, borderRadius: '8px', boxShadow: '0 10px 25px rgba(0,0,0,0.2)', zIndex: 10 }}>
                                  <ul style={{ listStyle: 'none', padding: '5px', margin: 0 }}>
                                    <li onClick={(e) => { e.stopPropagation(); openEditModal(member); }} style={{ padding: '8px 12px', fontSize: '0.85rem', color: 'var(--text-primary)', cursor: 'pointer', borderRadius: '5px', textAlign: 'left' }} onMouseOver={(e)=>e.currentTarget.style.background=isDark?'rgba(255,255,255,0.05)':'#f1f5f9'} onMouseOut={(e)=>e.currentTarget.style.background='transparent'}>Edit Details</li>
                                    
                                    <div style={{ height: '1px', background: isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0', margin: '4px 0' }}></div>
                                    
                                    {member.active ? (
                                      <li onClick={(e) => { e.stopPropagation(); handleArchive(member.id); setActiveDropdown(null); }} style={{ padding: '8px 12px', fontSize: '0.85rem', color: '#f59e0b', cursor: 'pointer', borderRadius: '5px', textAlign: 'left', fontWeight: 'bold' }} onMouseOver={(e)=>e.currentTarget.style.background='rgba(245, 158, 11, 0.1)'} onMouseOut={(e)=>e.currentTarget.style.background='transparent'}>Archive Member</li>
                                    ) : (
                                      <li onClick={(e) => { e.stopPropagation(); handlePermanentDelete(member.id); setActiveDropdown(null); }} style={{ padding: '8px 12px', fontSize: '0.85rem', color: '#e74c3c', cursor: 'pointer', borderRadius: '5px', textAlign: 'left', fontWeight: 'bold' }} onMouseOver={(e)=>e.currentTarget.style.background='rgba(231,76,60,0.1)'} onMouseOut={(e)=>e.currentTarget.style.background='transparent'}>Permanently Delete</li>
                                    )}
                                  </ul>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      }) : (
                        <tr>
                          <td colSpan="6" style={{ textAlign: 'center', padding: '80px 20px' }}>
                            {showActive ? (
                              <>
                                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--text-secondary)" strokeWidth="1" style={{ marginBottom: '15px', opacity: 0.5 }}>
                                  <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                                </svg>
                                <h3 style={{ margin: '0 0 5px 0', color: 'var(--text-primary)' }}>No active members found</h3>
                                <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Try adjusting your search or filters.</p>
                              </>
                            ) : (
                              <>
                                <div style={{ display: 'inline-flex', padding: '15px', borderRadius: '50%', background: 'rgba(241,196,15,0.1)', color: '#f1c40f', marginBottom: '20px' }}>
                                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="21 8 21 21 3 21 3 8"></polyline><rect x="1" y="3" width="22" height="5"></rect><line x1="10" y1="12" x2="14" y2="12"></line></svg>
                                </div>
                                <h3 style={{ margin: '0 0 10px 0', color: 'var(--text-primary)' }}>No archived members yet</h3>
                                <p style={{ margin: '0 auto', maxWidth: '400px', color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: '1.5' }}>
                                  Members you archive will appear here. Archiving preserves their history and payment records without affecting your active member count.
                                </p>
                              </>
                            )}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {totalPages > 1 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px', borderTop: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #e2e8f0' }}>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      Showing {indexOfFirstItem + 1} to {Math.min(indexOfLastItem, filteredMembers.length)} of {filteredMembers.length} members
                    </span>
                    <div style={{ display: 'flex', gap: '5px' }}>
                      <button onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))} disabled={currentPage === 1} style={{ background: inputBg, border: inputBorder, color: 'var(--text-primary)', padding: '6px 12px', borderRadius: '8px', cursor: currentPage === 1 ? 'not-allowed' : 'pointer', opacity: currentPage === 1 ? 0.5 : 1, display: 'flex', alignItems: 'center' }}>
                        {Icons.ChevronLeft} Prev
                      </button>
                      <button onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))} disabled={currentPage === totalPages} style={{ background: inputBg, border: inputBorder, color: 'var(--text-primary)', padding: '6px 12px', borderRadius: '8px', cursor: currentPage === totalPages ? 'not-allowed' : 'pointer', opacity: currentPage === totalPages ? 0.5 : 1, display: 'flex', alignItems: 'center' }}>
                        Next {Icons.ChevronRight}
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* --- ADD MEMBER MODAL --- */}
      {isAddModalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)', zIndex: 999999, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
           <div className="fade-in" style={{ width: '100%', maxWidth: '650px', padding: '35px', position: 'relative', borderRadius: '24px', background: isDark ? '#1e293b' : '#ffffff', border: inputBorder, maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 25px 50px rgba(0,0,0,0.5)' }}>
            <button onClick={() => setIsAddModalOpen(false)} style={{ position: 'absolute', top: '25px', right: '25px', background: isDark ? 'rgba(255,255,255,0.05)' : '#f1f5f9', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', justifyContent: 'center', alignItems: 'center', transition: '0.2s' }} onMouseOver={(e)=>e.currentTarget.style.background='#e74c3c'} onMouseOut={(e)=>e.currentTarget.style.background=isDark?'rgba(255,255,255,0.05)':'#f1f5f9'}>✕</button>
            <h3 style={{ margin: '0 0 25px 0', color: 'var(--text-primary)', fontSize: '1.5rem', fontWeight: '800' }}>Add New Member</h3>
            <form onSubmit={handleAddNewMember} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', alignItems: 'center', padding: '30px', background: 'transparent', borderRadius: '16px', border: `2px dashed ${isDark ? 'rgba(255,255,255,0.2)' : '#cbd5e1'}` }}>
                {newMember.photoBase64 ? (
                  <div style={{ position: 'relative' }}>
                    <img src={newMember.photoBase64} alt="Preview" style={{ width: '100px', height: '100px', borderRadius: '50%', objectFit: 'cover', border: '3px solid #f1c40f' }} />
                    <button type="button" onClick={() => setNewMember({...newMember, photoBase64: ''})} style={{ position: 'absolute', top: '-5px', right: '-5px', background: '#e74c3c', color: 'white', border: 'none', borderRadius: '50%', width: '28px', height: '28px', cursor: 'pointer', boxShadow: '0 2px 5px rgba(0,0,0,0.2)' }}>✕</button>
                  </div>
                ) : (
                  <>
                    <div style={{ color: 'var(--text-secondary)' }}>{Icons.Upload}</div>
                    <label style={{ cursor: 'pointer', color: '#3498db', fontWeight: 'bold' }}>Click to upload photo<input type="file" accept="image/*" ref={fileInputRef} onChange={handlePhotoCapture} style={{ display: 'none' }} /></label>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>JPG, PNG up to 2MB</span>
                  </>
                )}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '20px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: 'bold' }}>Full Name *</label>
                <input type="text" name="fullName" required value={newMember.fullName} onChange={handleNewMemberChange} inputMode="text" autoComplete="name" style={{ width: '100%', padding: '14px', borderRadius: '8px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none' }} />
                <InlineFieldError message={fieldErrors.fullName} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: 'bold' }}>Email Address *</label>
                    <input type="email" name="email" required value={newMember.email} onChange={handleNewMemberChange} inputMode="email" autoComplete="email" style={{ width: '100%', padding: '14px', borderRadius: '8px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none' }} />
                    <InlineFieldError message={fieldErrors.email} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: 'bold' }}>Phone Number *</label>
                    <input type="tel" name="phone" required value={newMember.phone} onChange={handleNewMemberChange} inputMode="numeric" maxLength="10" style={{ width: '100%', padding: '14px', borderRadius: '8px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none' }} />
                    <InlineFieldError message={fieldErrors.phone} />
                  </div>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: 'bold' }}>Select Plan *</label>
                  <select name="planId" required value={newMember.planId} onChange={handleNewMemberChange} style={{ width: '100%', padding: '14px', borderRadius: '8px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none' }}>
                    <option value="" style={{color: 'black'}}>Choose a package...</option>
                    {plans.map(plan => <option key={plan.id} value={plan.id} style={{color: 'black'}}>{plan.planName} - ₹{plan.amount?.toLocaleString()}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: 'bold' }}>Assign Coach</label>
                  <select name="assignedCoachName" value={newMember.assignedCoachName} onChange={handleNewMemberChange} style={{ width: '100%', padding: '14px', borderRadius: '8px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none' }}>
                    <option value="Unassigned" style={{color: 'black'}}>No Coach (Self Workout)</option>
                    {coaches.map(coach => <option key={coach.id} value={coach.name} style={{color: 'black'}}>{coach.name}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ borderTop: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #e2e8f0', paddingTop: '20px' }}>
                <h4 style={{ color: 'var(--text-primary)', fontSize: '1rem', marginTop: 0, marginBottom: '20px' }}>Billing & Payments</h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '15px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '5px', fontWeight: 'bold' }}>Total Fee (₹)</label>
                    <input type="number" name="totalFee" required value={newMember.totalFee} onChange={handleNewMemberChange} style={{ width: '100%', padding: '12px', borderRadius: '8px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none', fontWeight: 'bold' }} />
                  </div>
                  <div style={{ gridColumn: 'span 2' }}>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '5px', fontWeight: 'bold' }}>Payment Type</label>
                    <div style={{ display: 'flex', border: inputBorder, borderRadius: '8px', overflow: 'hidden' }}>
                      <div onClick={() => handleNewMemberChange({ target: { name: 'paymentType', value: 'Full' }})} style={{ flex: 1, textAlign: 'center', padding: '12px', cursor: 'pointer', background: newMember.paymentType === 'Full' ? '#f1c40f' : inputBg, color: newMember.paymentType === 'Full' ? '#000' : 'var(--text-secondary)', fontWeight: 'bold', transition: '0.2s' }}>Full</div>
                      <div onClick={() => handleNewMemberChange({ target: { name: 'paymentType', value: 'Partial' }})} style={{ flex: 1, textAlign: 'center', padding: '12px', cursor: 'pointer', background: newMember.paymentType === 'Partial' ? '#f1c40f' : inputBg, color: newMember.paymentType === 'Partial' ? '#000' : 'var(--text-secondary)', fontWeight: 'bold', transition: '0.2s' }}>Partial</div>
                    </div>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '5px', fontWeight: 'bold' }}>Paid Now (₹)</label>
                    <input type="number" name="paidAmount" required disabled={newMember.paymentType === 'Full'} value={newMember.paidAmount} onChange={handleNewMemberChange} style={{ width: '100%', padding: '12px', borderRadius: '8px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none' }} />
                    <InlineFieldError message={fieldErrors.paidAmount} />
                  </div>
                  <div style={{ gridColumn: 'span 2' }}>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '5px', fontWeight: 'bold' }}>Payment Method</label>
                    <select name="paymentMethod" value={newMember.paymentMethod} onChange={handleNewMemberChange} style={{ width: '100%', padding: '12px', borderRadius: '8px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none' }}>
                      <option value="UPI" style={{color: 'black'}}>UPI / QR Code</option>
                      <option value="Cash" style={{color: 'black'}}>Cash</option>
                      <option value="Card" style={{color: 'black'}}>Credit / Debit Card</option>
                    </select>
                  </div>
                </div>
              </div>
              <button type="submit" className="btn-primary" disabled={isSubmitting} style={{ padding: '15px', borderRadius: '12px', fontSize: '1.05rem', fontWeight: 'bold', marginTop: '10px' }}>
                {isSubmitting ? 'Creating Profile...' : 'Complete Registration'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* EDIT PROFILE MODAL */}
      {isEditModalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)', zIndex: 9999999, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <div className="fade-in" style={{ width: '100%', maxWidth: '500px', padding: '35px', position: 'relative', borderRadius: '24px', background: isDark ? '#1e293b' : '#ffffff', border: inputBorder, boxShadow: '0 25px 50px rgba(0,0,0,0.5)' }}>
            <button onClick={() => setIsEditModalOpen(false)} style={{ position: 'absolute', top: '25px', right: '25px', background: isDark ? 'rgba(255,255,255,0.05)' : '#f1f5f9', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', justifyContent: 'center', alignItems: 'center', transition: '0.2s' }}>✕</button>
            <h3 style={{ margin: '0 0 25px 0', color: 'var(--text-primary)', fontSize: '1.5rem', fontWeight: '800' }}>Edit Profile</h3>
            
            <form onSubmit={handleUpdateMember} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: 'bold' }}>Full Name *</label>
                <input type="text" name="fullName" required value={editMember.fullName} onChange={(e) => { setEditMember({...editMember, fullName: sanitizeNameInput(e.target.value)}); setFieldErrors((prev) => ({ ...prev, fullName: "" })); }} inputMode="text" autoComplete="name" style={{ width: '100%', padding: '14px', borderRadius: '8px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none' }} />
                <InlineFieldError message={fieldErrors.fullName} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: 'bold' }}>Email Address *</label>
                <input type="email" name="email" required value={editMember.email} onChange={(e) => { setEditMember({...editMember, email: e.target.value}); setFieldErrors((prev) => ({ ...prev, email: "" })); }} inputMode="email" autoComplete="email" style={{ width: '100%', padding: '14px', borderRadius: '8px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none' }} />
                <InlineFieldError message={fieldErrors.email} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: 'bold' }}>Phone Number *</label>
                <input type="tel" name="phone" required value={editMember.phone} onChange={(e) => { setEditMember({...editMember, phone: sanitizePhoneInput(e.target.value)}); setFieldErrors((prev) => ({ ...prev, phone: "" })); }} inputMode="numeric" maxLength="10" style={{ width: '100%', padding: '14px', borderRadius: '8px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none' }} />
                <InlineFieldError message={fieldErrors.phone} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: 'bold' }}>Assign Coach</label>
                <select name="assignedCoachName" value={editMember.assignedCoachName} onChange={(e) => setEditMember({...editMember, assignedCoachName: e.target.value})} style={{ width: '100%', padding: '14px', borderRadius: '8px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none' }}>
                  <option value="Unassigned" style={{color: 'black'}}>No Coach (Self Workout)</option>
                  {coaches.map(coach => <option key={coach.id} value={coach.name} style={{color: 'black'}}>{coach.name}</option>)}
                </select>
              </div>
              <button type="submit" className="btn-primary" disabled={isUpdating} style={{ padding: '15px', borderRadius: '12px', fontSize: '1.05rem', fontWeight: 'bold', marginTop: '10px' }}>
                {isUpdating ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          </div>
        </div>
      )}

      <div style={{ position: 'fixed', top: 0, right: 0, width: '420px', height: '100vh', background: isDark ? '#1e293b' : '#ffffff', boxShadow: '-10px 0 30px rgba(0,0,0,0.2)', zIndex: 9999, borderLeft: inputBorder, display: 'flex', flexDirection: 'column', transform: selectedMember ? 'translateX(0)' : 'translateX(100%)', transition: 'transform 0.3s cubic-bezier(0.25, 1, 0.5, 1)' }}>
        {selectedMember && (() => {
          const avatarStyle = getAvatarColor(selectedMember.fullName);
          
          let daysRemaining = null;
          let dateStatusColor = '#64748b'; 
          
          if (selectedMember.validUntil) {
            const end = new Date(selectedMember.validUntil);
            const now = new Date();
            const diffTime = end - now;
            daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            
            if (daysRemaining <= 0) dateStatusColor = '#e74c3c'; 
            else if (daysRemaining <= 7) dateStatusColor = '#e74c3c'; 
            else if (daysRemaining <= 15) dateStatusColor = '#f59e0b'; 
            else dateStatusColor = '#2ecc71'; 
          }

          return (
          <>
            <div style={{ flex: 1, padding: '35px', overflowY: 'auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #e2e8f0', paddingBottom: '25px', marginBottom: '25px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                  <div className="avatar-placeholder" style={{ width: '64px', height: '64px', fontSize: '1.8rem', background: isDark ? 'rgba(255,255,255,0.05)' : avatarStyle.bg, color: avatarStyle.text, border: `2px solid ${avatarStyle.border}` }}>
                    {selectedMember.photoBase64 ? <img src={selectedMember.photoBase64} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : selectedMember.fullName?.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 style={{ margin: '0 0 4px 0', color: 'var(--text-primary)', fontSize: '1.5rem', lineHeight: 1.1 }}>{selectedMember.fullName}</h3>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>MEM-{String(selectedMember.id).padStart(4, '0')}</span>
                  </div>
                </div>
                <button onClick={() => setSelectedMember(null)} style={{ background: isDark ? 'rgba(255,255,255,0.05)' : '#f1f5f9', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', borderRadius: '50%', width: '36px', height: '36px', transition: '0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem' }} onMouseOver={(e)=>e.currentTarget.style.background='#e74c3c'} onMouseOut={(e)=>e.currentTarget.style.background=isDark?'rgba(255,255,255,0.05)':'#f1f5f9'}>✕</button>
              </div>

              <div style={{ marginBottom: '25px', padding: '20px', background: isDark ? 'rgba(0,0,0,0.2)' : '#f8fafc', borderRadius: '12px', border: inputBorder }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', textTransform: 'uppercase', fontWeight: 'bold' }}>Membership Status</span>
                    <div style={{ color: 'var(--text-primary)', fontSize: '1.2rem', fontWeight: '800', marginTop: '4px' }}>
                      {selectedMember.validUntil ? new Date(selectedMember.validUntil).toLocaleDateString() : 'No Expiry Date'}
                    </div>
                  </div>
                  {selectedMember.validUntil ? (
                    <div style={{ background: `${dateStatusColor}20`, color: dateStatusColor, padding: '6px 12px', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 'bold', border: `1px solid ${dateStatusColor}40` }}>
                      {daysRemaining > 0 ? `⏳ ${daysRemaining} days left` : '⚠️ Expired'}
                    </div>
                  ) : (
                    <div style={{ background: 'rgba(148, 163, 184, 0.1)', color: '#64748b', padding: '6px 12px', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 'bold' }}>
                      Not Active
                    </div>
                  )}
                </div>
              </div>

              <div style={{ marginBottom: '25px' }}>
                <h4 style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', textTransform: 'uppercase', marginBottom: '10px' }}>Contact Details</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', background: isDark ? 'rgba(0,0,0,0.2)' : '#f8fafc', padding: '15px', borderRadius: '12px', border: inputBorder, color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><span style={{ color: 'var(--text-secondary)', display: 'flex' }}>{Icons.Mail}</span> {selectedMember.email}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><span style={{ color: 'var(--text-secondary)', display: 'flex' }}>{Icons.Phone}</span> {selectedMember.phone || "Not Provided"}</div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '25px' }}>
                <div style={{ background: isDark ? 'rgba(0,0,0,0.2)' : '#f8fafc', padding: '15px', borderRadius: '12px', border: inputBorder }}>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: '5px' }}>🏋️ Coach</div>
                  <strong style={{ color: 'var(--text-primary)', fontSize: '1rem' }}>{selectedMember.assignedCoachName || 'Unassigned'}</strong>
                </div>
                <div style={{ background: isDark ? 'rgba(0,0,0,0.2)' : '#f8fafc', padding: '15px', borderRadius: '12px', border: inputBorder }}>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: '5px' }}>📍 Check-ins</div>
                  <strong style={{ color: 'var(--text-primary)', fontSize: '1rem' }}>{selectedMember.totalCheckins || 0} total</strong>
                </div>
              </div>

              <div style={{ background: isDark ? 'rgba(52, 152, 219, 0.05)' : '#e0f2fe', padding: '25px', borderRadius: '16px', border: `1px solid ${isDark ? 'rgba(52, 152, 219, 0.2)' : '#bae6fd'}` }}>
                <h4 style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', textTransform: 'uppercase', margin: '0 0 15px 0', letterSpacing: '0.5px' }}>Financial Ledger</h4>
                {selectedMember.totalFee > 0 ? (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                      <span style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>Total Fee:</span>
                      <strong style={{ color: 'var(--text-primary)' }}>₹{(selectedMember.totalFee || 0).toLocaleString()}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px', paddingBottom: '15px', borderBottom: isDark ? '1px dashed rgba(255,255,255,0.1)' : '1px dashed #7dd3fc' }}>
                      <span style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>Paid Amount:</span>
                      <strong style={{ color: '#2ecc71' }}>₹{(selectedMember.paidAmount || 0).toLocaleString()}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                      <span style={{ color: 'var(--text-primary)', fontWeight: 'bold' }}>Outstanding:</span>
                      <span style={{ fontSize: '1.4rem', fontWeight: '900', color: ((selectedMember.totalFee || 0) - (selectedMember.paidAmount || 0)) > 0 ? '#e74c3c' : '#2ecc71' }}>
                        ₹{((selectedMember.totalFee || 0) - (selectedMember.paidAmount || 0)).toLocaleString()}
                      </span>
                    </div>

                    {((selectedMember.totalFee || 0) - (selectedMember.paidAmount || 0)) > 0 ? (
                      <form onSubmit={handleLogPayment} style={{ display: 'flex', gap: '10px' }}>
                        <div style={{ position: 'relative', flex: 1 }}>
                          <span style={{ position: 'absolute', left: '15px', top: '12px', color: 'var(--text-secondary)', fontWeight: 'bold' }}>₹</span>
                          <input type="number" required placeholder="Amount" value={paymentInput} onChange={(e) => setPaymentInput(e.target.value)} max={(selectedMember.totalFee || 0) - (selectedMember.paidAmount || 0)} style={{ width: '100%', padding: '12px 15px 12px 30px', borderRadius: '8px', border: `1px solid ${isDark ? 'rgba(52, 152, 219, 0.3)' : '#bae6fd'}`, background: inputBg, color: 'var(--text-primary)', outline: 'none', fontWeight: 'bold' }} />
                        </div>
                        <button type="submit" className="btn-primary" style={{ borderRadius: '8px', fontWeight: 'bold', background: '#3498db', color: '#fff', padding: '0 20px' }}>Pay</button>
                      </form>
                    ) : (
                      <div style={{ textAlign: 'center', padding: '12px', background: 'rgba(46, 204, 113, 0.1)', color: '#2ecc71', borderRadius: '8px', fontWeight: 'bold', border: '1px solid rgba(46, 204, 113, 0.2)' }}>✅ Dues Cleared</div>
                    )}
                  </>
                ) : (
                  <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-secondary)', fontStyle: 'italic' }}>No plan assigned.</div>
                )}
              </div>
            </div>

            <div style={{ padding: '25px', borderTop: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #e2e8f0', background: isDark ? 'rgba(0,0,0,0.2)' : '#f8fafc', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '5px' }}>
                <button onClick={handleEmailNudge} style={{ padding: '12px', borderRadius: '10px', background: '#3498db', border: 'none', color: '#fff', fontWeight: 'bold', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', transition: '0.2s' }} onMouseOver={(e)=>e.currentTarget.style.opacity=0.9} onMouseOut={(e)=>e.currentTarget.style.opacity=1}>
                  <span style={{ display: 'flex' }}>{Icons.Mail}</span> Email App
                </button>
                <button onClick={handleSystemReminder} style={{ padding: '12px', borderRadius: '10px', background: '#8e44ad', border: 'none', color: '#fff', fontWeight: 'bold', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', transition: '0.2s' }} onMouseOver={(e)=>e.currentTarget.style.opacity=0.9} onMouseOut={(e)=>e.currentTarget.style.opacity=1}>
                  <span style={{ display: 'flex' }}>{Icons.Bell}</span> System Alert
                </button>
              </div>

              <button onClick={handleWhatsAppNudge} style={{ width: '100%', padding: '12px', borderRadius: '10px', background: '#25D366', border: 'none', color: '#fff', fontWeight: 'bold', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', transition: '0.2s', marginBottom: '5px' }} onMouseOver={(e)=>e.currentTarget.style.opacity=0.9} onMouseOut={(e)=>e.currentTarget.style.opacity=1}>
                <span style={{ display: 'flex' }}>{Icons.WhatsApp}</span> Send WhatsApp
              </button>

              {selectedMember.active ? (
                <button disabled={(selectedMember.membershipType?.durationDays || 0) < 90} onClick={() => setFreezeModal({ open: true, memberId: selectedMember.id, days: 7 })} style={{ width: '100%', padding: '12px', borderRadius: '10px', background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.4)', color: '#f59e0b', fontWeight: 'bold', cursor: (selectedMember.membershipType?.durationDays || 0) < 90 ? 'not-allowed' : 'pointer', opacity: (selectedMember.membershipType?.durationDays || 0) < 90 ? 0.5 : 1, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', transition: '0.2s' }} onMouseOver={(e)=>{ if ((selectedMember.membershipType?.durationDays || 0) >= 90) e.currentTarget.style.background='rgba(245, 158, 11, 0.2)'; }} onMouseOut={(e)=>e.currentTarget.style.background='rgba(245, 158, 11, 0.1)'}>
                  <span style={{ display: 'flex' }}>{Icons.Snowflake}</span> Freeze Membership
                </button>
              ) : (
                <button onClick={() => handleUnfreeze(selectedMember.id)} style={{ width: '100%', padding: '12px', borderRadius: '10px', background: 'rgba(46, 204, 113, 0.1)', border: '1px solid rgba(46, 204, 113, 0.4)', color: '#2ecc71', fontWeight: 'bold', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', transition: '0.2s' }} onMouseOver={(e)=>e.currentTarget.style.background='rgba(46, 204, 113, 0.2)'} onMouseOut={(e)=>e.currentTarget.style.background='rgba(46, 204, 113, 0.1)'}>
                  <span style={{ display: 'flex' }}>{Icons.TrendingUp}</span> Unfreeze / Activate
                </button>
              )}

              <div style={{ display: 'flex', gap: '10px' }}>
                <button onClick={() => openEditModal(selectedMember)} style={{ flex: 1, padding: '12px', borderRadius: '10px', background: isDark ? 'rgba(255,255,255,0.05)' : '#ffffff', border: inputBorder, color: 'var(--text-primary)', fontWeight: 'bold', cursor: 'pointer' }}>Edit Profile</button>
                
                {selectedMember.active ? (
                  <button onClick={() => handleArchive(selectedMember.id)} style={{ flex: 1, padding: '12px', borderRadius: '10px', background: 'transparent', border: '1px solid #f59e0b', color: '#f59e0b', fontWeight: 'bold', cursor: 'pointer', transition: '0.2s' }} onMouseOver={(e)=> {e.currentTarget.style.background = '#f59e0b'; e.currentTarget.style.color = '#fff'}} onMouseOut={(e)=> {e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#f59e0b'}}>
                    Archive
                  </button>
                ) : (
                  <button onClick={() => handlePermanentDelete(selectedMember.id)} style={{ flex: 1, padding: '12px', borderRadius: '10px', background: 'transparent', border: '1px solid #e74c3c', color: '#e74c3c', fontWeight: 'bold', cursor: 'pointer', transition: '0.2s' }} onMouseOver={(e)=> {e.currentTarget.style.background = '#e74c3c'; e.currentTarget.style.color = '#fff'}} onMouseOut={(e)=> {e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#e74c3c'}}>
                    Delete Forever
                  </button>
                )}
              </div>
            </div>
          </>
        )})()}
      </div>

      {freezeModal.open && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.7)', zIndex: 9999999, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <div className="fade-in" style={{ background: isDark ? '#1e293b' : '#fff', padding: '30px', borderRadius: '16px', width: '100%', maxWidth: '400px', border: inputBorder, boxShadow: '0 20px 40px rgba(0,0,0,0.4)' }}>
            <h3 style={{ marginTop: 0, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ color: '#f59e0b', display: 'flex' }}>{Icons.Snowflake}</span> Freeze Membership
            </h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: '1.5', marginBottom: '20px' }}>
              Pause this membership for 7 to 15 days. Their active days will be pushed forward when unfrozen.
            </p>
            
            <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: 'bold' }}>Days to Freeze (Max 15) *</label>
            <input type="number" min="7" max="15" value={freezeModal.days} onChange={e => setFreezeModal({...freezeModal, days: e.target.value})} style={{ width: '100%', padding: '12px', borderRadius: '8px', border: inputBorder, background: inputBg, color: 'var(--text-primary)', outline: 'none', fontWeight: 'bold', marginBottom: '25px' }} />
            
            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={() => setFreezeModal({open:false, memberId: null, days: 7})} style={{ flex: 1, padding: '12px', background: 'transparent', border: inputBorder, color: 'var(--text-primary)', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>Cancel</button>
              <button onClick={submitFreeze} style={{ flex: 1, padding: '12px', background: '#f59e0b', border: 'none', color: '#fff', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>Confirm Freeze</button>
            </div>
          </div>
        </div>
      )}

      {selectedMember && (
        <div onClick={() => setSelectedMember(null)} style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.4)', zIndex: 9998, transition: 'opacity 0.3s' }}></div>
      )}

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
              <span style={{ color: '#3498db', marginRight: '15px', display: 'flex' }}>{Icons.Search}</span>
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

export default Members;
