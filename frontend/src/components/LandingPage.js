import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import StatusBanner from "./StatusBanner";
import InlineFieldError from "./InlineFieldError";
import { sanitizeNameInput, sanitizePhoneInput, isValidName, isValidEmail, isValidPhone } from "../utils/formValidation";
import "../styles/LandingPage.css"; 
import richPianaImg from "../assets/richp.png";

//  Fallback Mock Data (Used if database is empty)
const fallbackCoaches = [
  { id: 0, name: 'Coach John', spec: 'General Trainer', img: 'https://randomuser.me/api/portraits/men/32.jpg' },
  { id: 1, name: 'Coach Martell', spec: 'Powerlifting Master', img: 'https://randomuser.me/api/portraits/men/45.jpg' },
  { id: 2, name: 'Coach Ansel', spec: 'Pro Athlete Trainer', img: 'https://randomuser.me/api/portraits/men/22.jpg' },
];

const LandingPage = () => {
  const navigate = useNavigate();
  
  //  Dynamic Coaches State
  const [publicCoaches, setPublicCoaches] = useState(fallbackCoaches);
  const [coachIndex, setCoachIndex] = useState(1);
  
  const [form, setForm] = useState({
    firstName: "", lastName: "", email: "", phone: ""
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formMessage, setFormMessage] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  //  FETCH REAL COACHES ON LOAD
  useEffect(() => {
    const loadPublicCoaches = async () => {
      try {
        const response = await api.get('/trainers');
        
        // Filter for active coaches and format them for the carousel
        const activeCoaches = (response.data || [])
          .filter(c => (c.status || 'Active') === 'Active')
          .map((c, index) => ({
            id: c.id,
            name: c.name,
            spec: c.specialty || 'General Trainer',
            img: c.photo || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(c.name) + '&background=f1c40f&color=0d0d26' // Generates initials if no photo uploaded
          }));

        // If we found real coaches in the DB, replace the mock data!
        if (activeCoaches.length > 0) {
          setPublicCoaches(activeCoaches);
          // Set the middle coach as active in the carousel
          setCoachIndex(Math.floor(activeCoaches.length / 2) || 0);
        }
      } catch (err) {
        console.error("Failed to load real coaches, using fallbacks.", err);
      }
    };
    loadPublicCoaches();
  }, []);

  const handleChange = (e) => { 
    const { name, value } = e.target;

    if (name === "firstName" || name === "lastName") {
      setForm({ ...form, [name]: sanitizeNameInput(value) });
    } else if (name === "phone") {
      setForm({ ...form, [name]: sanitizePhoneInput(value) });
    } else {
      setForm({ ...form, [name]: value }); 
    }
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFormMessage(null);
    const nextErrors = {};

    if (!isValidName(form.firstName) || !isValidName(form.lastName)) {
      nextErrors.firstName = "First name must contain letters only.";
      nextErrors.lastName = "Last name must contain letters only.";
    }
    if (!isValidEmail(form.email)) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (!isValidPhone(form.phone)) {
      nextErrors.phone = "Mobile number must be exactly 10 digits.";
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setFormMessage({ type: "error", text: "Please correct the highlighted fields." });
      setIsSubmitting(false);
      return;
    }
    setFieldErrors({});

    try {
      const response = await fetch("https://formsubmit.co/ajax/codexkhushal@gmail.com", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify({
          Name: `${form.firstName} ${form.lastName}`,
          Email: form.email,
          Phone: form.phone,
          Message: "New Gym Nexus Registration Request!"
        })
      });

      if (response.ok) {
        setFormMessage({
          type: "success",
          text: `Thanks, ${form.firstName}. Your request is on its way to the Gym Nexus team.`
        });
        setForm({ firstName: "", lastName: "", email: "", phone: "" });
      } else {
        setFormMessage({
          type: "error",
          text: "We couldn't send your request right now. Please try again in a moment."
        });
      }
    } catch (error) {
      setFormMessage({
        type: "error",
        text: "Connection error. Check your internet and try again."
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const scrollToRegister = () => {
    const section = document.getElementById("register");
    if (section) section.scrollIntoView({ behavior: 'smooth' });
  };

  const nextCoach = () => {
    if (publicCoaches.length > 0) {
      setCoachIndex((prev) => (prev + 1) % publicCoaches.length);
    }
  };
  const prevCoach = () => {
    if (publicCoaches.length > 0) {
      setCoachIndex((prev) => (prev === 0 ? publicCoaches.length - 1 : prev - 1));
    }
  };

  return (
    <div className="landing-container">
      
      {/* --- NAVBAR --- */}
      <nav className="landing-nav">
        <div className="nav-logo">
          <h2>💪 GYM <span>NEXUS</span></h2>
        </div>
        <ul className="nav-links">
          <li><a href="#about">About</a></li>
          <li><a href="#about">Why Join Us?</a></li>
          <li><a href="#plans">Plans</a></li>
          <li><a href="#coaches">Coaches</a></li>
          <li><a href="#contact">Visit Us</a></li>
        </ul>
        <button className="nav-register-btn" onClick={scrollToRegister}>Register</button>
      </nav>

     {/* --- HERO SECTION --- */}
      <header className="hero-section">
        <div className="hero-content">
          <div className="hero-badge">Build Your Best Self</div>
          <h1>START A BETTER <br/><span className="text-outline">SHAPE</span> OF YOU!</h1>
          <h2 className="highlight-text">Train with structure. Stay for the momentum.</h2>
          
          <div className="hero-buttons">
            <button className="cta-btn primary-btn" onClick={scrollToRegister}>Get Started</button>
            <button className="cta-btn secondary-btn" onClick={() => document.getElementById('plans').scrollIntoView({behavior: 'smooth'})}>View Plans</button>
          </div>
        </div>
        
        <div className="hero-image-container">
           <div className="glow-circle"></div>
           <img src={richPianaImg} alt="Rich Piana" className="hero-athlete" />
           <div className="floating-badge badge-1">🏆 Award Winning Gym</div>
           <div className="floating-badge badge-2">⭐ 5/5 Client Reviews</div>
        </div>
      </header>

      {/* --- ABOUT SECTION --- */}
      <section id="about" className="about-lock-section">
        <div className="about-lock-image">
           <img src="https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?q=80&w=1000&auto=format&fit=crop" alt="Fitness Model" />
        </div>
        <div className="about-lock-content">
           <h3 className="small-about-label">About</h3>
           <h1 className="big-about-title">GYM NEXUS FOR MAN & WOMAN</h1>
           <p className="about-yellow-desc">
             Gym Nexus is built for people who want better coaching, better structure, and a place that makes consistency easier.
           </p>
           <h2 className="what-offer-title">What we offer:</h2>
           <div className="lock-offer-row">
              <div className="lock-card"><h2>24<br/>/7</h2><span>support</span></div>
              <div className="lock-card"><h2>1 <small>on</small> 1</h2><span>Coaching</span></div>
              <div className="lock-card"><div className="lock-icon">🎯</div><span className="nutrition-label">Nutrition<br/>Plan<br/>Guide</span></div>
           </div>
        </div>
      </section>

      {/* --- PLANS SECTION --- */}
      <section id="plans" className="plans-section">
        <div className="plans-content-wrapper">
            <div className="plans-header-container">
                <h3 className="sub-title">Memberships</h3>
                <h2 className="main-title">JOIN OUR MEMBERSHIP</h2>
            </div>
            <div className="plans-grid">
              <div className="plan-card card-standard">
                <div className="plan-content"><h2>7</h2><h3>Days</h3><p>Starter Pass</p></div>
              </div>
              <div className="plan-card card-standard">
                <div className="plan-content"><h2>1</h2><h3>Month</h3><p>Monthly Membership</p></div>
              </div>
              <div className="plan-card card-standard">
                 <div className="plan-content"><h2>3</h2><h3>Months</h3><p>Quarterly Membership</p></div>
              </div>
              <div className="plan-card card-standard">
                 <div className="plan-content"><h2>6</h2><h3>Months</h3><p>Half-Year Membership</p></div>
              </div>
              <div className="plan-card card-yearly">
                 <div className="card-icon-main">♛</div>
                 <div className="plan-content"><h2>1</h2><h3>Year</h3><p>Signature Membership</p></div>
              </div>
            </div>
        </div>
      </section>

      {/* --- COACHES SECTION (3D CAROUSEL) --- */}
      <section id="coaches" className="coaches-section">
        <div className="section-header-center">
            <h2 className="coaches-title">COACHES</h2>
        </div>
        
        <div className="carousel-container">
          {publicCoaches.map((coach, index) => {
            let position = 'hidden';
            if (index === coachIndex) position = 'active';
            else if (index === (coachIndex - 1 + publicCoaches.length) % publicCoaches.length) position = 'prev';
            else if (index === (coachIndex + 1) % publicCoaches.length) position = 'next';

            return (
              <div key={coach.id} className={`coach-card-3d ${position}`} onClick={() => setCoachIndex(index)}>
                <div className="coach-img-circle" style={{backgroundImage: `url('${coach.img}')`}}></div>
                <h3>{coach.name}</h3>
                <div className="coach-badge">{coach.spec}</div>
              </div>
            );
          })}
        </div>

        <div className="carousel-controls">
           <button onClick={prevCoach} className="carousel-btn">❮ Prev</button>
           <button onClick={nextCoach} className="carousel-btn">Next ❯</button>
        </div>
      </section>

     {/* --- VISIT & REGISTER SECTION --- */}
      <section id="contact" className="visit-register-section">
        <div className="visit-header-container">
           <h2 className="visit-title">VISIT OUR GYM</h2>
        </div>

        <div className="map-info-wrapper">
           <div className="map-overlap-box">
             <iframe 
               title="Gym Nexus Location" width="100%" height="100%" style={{border:0}} loading="lazy" allowFullScreen
               src="https://maps.google.com/maps?q=Hope+Fitness+Gym+Bhago+Majra+Kharar+Punjab&t=&z=13&ie=UTF8&iwloc=&output=embed">
             </iframe>
           </div>

           <div className="info-overlap-box">
             <p><span className="info-label">Address:</span> SCO 3-5, Bhago Majra Highway, Kharar, Punjab 140307</p>
             <p><span className="info-label">Email:</span> contact@gymnexus.com</p>
             <p><span className="info-label">Contact Number:</span> +91 98765 43210</p>
             
             <div className="socials-container">
               <h3>OUR SOCIALS:</h3>
               <div className="social-icons">
                 <div className="icon-circle">f</div>
                 <div className="icon-circle">m</div>
                 <div className="icon-circle">ig</div>
               </div>
             </div>
           </div>
        </div>

        {/* --- REGISTER AREA --- */}
        <div className="register-area" id="register">
          <div className="register-form-box">
             <h2>JOIN THE ELITE</h2>
             <form onSubmit={handleSubmit}>
               <StatusBanner
                 message={formMessage?.text}
                 tone={formMessage?.type}
                 style={{ marginBottom: '16px' }}
               />
               
               <div className="input-wrapper">
                 <label>First Name</label>
                 <input type="text" name="firstName" value={form.firstName} onChange={handleChange} required inputMode="text" autoComplete="given-name" />
                 <InlineFieldError message={fieldErrors.firstName} />
               </div>
               
               <div className="input-wrapper">
                 <label>Last Name</label>
                 <input type="text" name="lastName" value={form.lastName} onChange={handleChange} required inputMode="text" autoComplete="family-name" />
                 <InlineFieldError message={fieldErrors.lastName} />
               </div>
               
               <div className="input-wrapper">
                 <label>Email Address</label>
                 <input type="email" name="email" value={form.email} onChange={handleChange} required inputMode="email" autoComplete="email" />
                 <InlineFieldError message={fieldErrors.email} />
               </div>
               
               <div className="input-wrapper">
                 <label>Phone Number</label>
                 <input 
                   type="tel" 
                   name="phone" 
                   value={form.phone} 
                   onChange={handleChange} 
                   maxLength="10" 
                   minLength="10"
                   pattern="[0-9]{10}"
                   inputMode="numeric"
                   title="Please enter exactly 10 digits"
                   required 
                 />
                 <InlineFieldError message={fieldErrors.phone} />
               </div>
               
               <div className="form-buttons">
                 <button type="submit" className="submit-btn" disabled={isSubmitting}>
                   {isSubmitting ? "Sending..." : "Request a Callback"}
                 </button>
                 <button type="button" className="clear-btn" onClick={() => setForm({firstName:'', lastName:'', email:'', phone:''})}>
                   Clear
                 </button>
               </div>

             </form>
          </div>
          
          {/* Interactive Gallery */}
          <div className="progress-gallery">
            <h3>Member Progress</h3>
            <div className="gallery-grid">
               <div className="gallery-item interactive-img" style={{backgroundImage: "url('https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&q=80&w=300')"}}>
                 <div className="gallery-overlay"><span>6 Months</span></div>
               </div>
               <div className="gallery-item interactive-img" style={{backgroundImage: "url('https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&q=80&w=300')"}}>
                 <div className="gallery-overlay"><span>1 Year</span></div>
               </div>
               <div className="gallery-item interactive-img" style={{backgroundImage: "url('https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?auto=format&fit=crop&q=80&w=300')"}}>
                 <div className="gallery-overlay"><span>8 Months</span></div>
               </div>
               <div className="gallery-item interactive-img" style={{backgroundImage: "url('https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&q=80&w=300')"}}>
                 <div className="gallery-overlay"><span>2 Years</span></div>
               </div>
            </div>
          </div>
        </div>
      </section>

      {/* --- FOOTER --- */}
      <footer className="footer">
        <div className="footer-cols">
           <div><h4>GYM NEXUS</h4><p>Why Join Us</p><p>About</p></div>
           <div style={{ cursor: 'pointer' }} onClick={() => navigate("/login")}>
             <h4>ADMIN</h4>
             <p>Admin Login</p>
           </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
