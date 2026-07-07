import React, { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';

// --- MAIN PORTFOLIO COMPONENT ---
export default function App() {
  const [activeTab, setActiveTab] = useState('all');
  const [menuOpen, setMenuOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', subject: '', message: '' });
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  // Stats Counters
  const [leadsCount, setLeadsCount] = useState(0);
  const [campaignsCount, setCampaignsCount] = useState(0);
  const [improvementsCount, setImprovementsCount] = useState(0);

  // Cursor State
  const [mousePos, setMousePos] = useState({ x: -100, y: -100 });
  const [ringPos, setRingPos] = useState({ x: -100, y: -100 });
  const [cursorHovered, setCursorHovered] = useState(false);
  const [sparks, setSparks] = useState([]);

  // --- GEMINI API INTEGRATION STATES ---
  const [aiMode, setAiMode] = useState('strategy'); // 'strategy' or 'twin'
  const [businessNiche, setBusinessNiche] = useState('');
  const [businessTarget, setBusinessTarget] = useState('leads');
  const [strategyOutput, setStrategyOutput] = useState('');
  const [isGeneratingStrategy, setIsGeneratingStrategy] = useState(false);
  const [strategyError, setStrategyError] = useState('');

  // AI Twin States
  const [twinQuery, setTwinQuery] = useState('');
  const [twinChat, setTwinChat] = useState([
    { role: 'assistant', text: 'Greetings! I am Satyam Shukla\'s digital double. Ask me about my BBA management focus, O-level programming expertise, or how I drove marketing and development for industrial operations!' }
  ]);
  const [isTwinTyping, setIsTwinTyping] = useState(false);

  // Copy success indicator
  const [copiedSuccess, setCopiedSuccess] = useState(false);

  // Refs for Scroll Animations
  const heroRef = useRef(null);
  const aboutRef = useRef(null);
  const eduRef = useRef(null);
  const expRef = useRef(null);
  const skillsRef = useRef(null);
  const aiRef = useRef(null);
  const projectsRef = useRef(null);
  const contactRef = useRef(null);

  // Active section tracking for navbar highlight
  const [activeSection, setActiveSection] = useState('hero');

  // Spark Generation Helper
  const triggerSparks = (e) => {
    const newSparks = Array.from({ length: 8 }).map((_, i) => ({
      id: Date.now() + i,
      x: e.clientX,
      y: e.clientY,
      angle: (i * Math.PI) / 4 + (Math.random() - 0.5) * 0.5,
      speed: 2 + Math.random() * 4,
      size: 3 + Math.random() * 4
    }));
    setSparks((prev) => [...prev, ...newSparks]);
    setTimeout(() => {
      setSparks((prev) => prev.filter(s => !newSparks.find(ns => ns.id === s.id)));
    }, 800);
  };

  // --- EXPONENTIAL BACKOFF GEMINI CALL ---
  const callGeminiAPI = async (prompt, systemInstruction = "") => {
    const apiKey = ""; // Environment handles the runtime key injection
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`;
    
    const payload = {
      contents: [{ parts: [{ text: prompt }] }],
      systemInstruction: systemInstruction ? { parts: [{ text: systemInstruction }] } : undefined
    };

    let delay = 1000;
    const maxRetries = 5;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (response.ok) {
          const data = await response.json();
          const generatedText = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (generatedText) return generatedText;
          throw new Error("Invalid structure returned from API");
        }

        // If rate limited or server error, trigger backoff
        if (response.status === 429 || (response.status >= 500 && response.status < 600)) {
          await new Promise((resolve) => setTimeout(resolve, delay));
          delay *= 2;
          continue;
        }

        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `HTTP error! status: ${response.status}`);
      } catch (err) {
        if (attempt === maxRetries - 1) {
          throw err;
        }
        await new Promise((resolve) => setTimeout(resolve, delay));
        delay *= 2;
      }
    }
  };

  // --- TRIGGER: AI STRATEGY GENERATION ---
  const handleGenerateStrategy = async (e) => {
    e.preventDefault();
    if (!businessNiche.trim()) return;

    setIsGeneratingStrategy(true);
    setStrategyError('');
    setStrategyOutput('');

    const systemPrompt = `You are Satyam Shukla's Digital Strategist Double, a commerce graduate, technical O-Level developer, and BBA student. 
    Maintain a sharp, authoritative, premium, and corporate tone. Use industry-standard business and marketing vocabulary. 
    Analyze the business niche and growth targets, then formulate an actionable digital playbook. 
    Structure your answer cleanly using clear bullet points. Start with a premium header detailing the core strategic angle. 
    Do not suggest things out of Satyam's scope—keep the solutions focused on: website development architecture, localized digital marketing, SEO, Google Business profiles, and customer relationship strategies.`;

    const userPrompt = `Draft an advanced growth roadmap for a business in the "${businessNiche}" sector trying to maximize "${businessTarget}". Provide:
    1. Modern Website Tech Stack & UX Enhancements (aligned with Satyam's O-Level web capabilities).
    2. Local Lead Generation & SEO Blueprint (inspired by Satyam's successful localized marketing campaigns).
    3. Management & Growth Action Plan (applying strategic BBA and commerce methodologies).`;

    try {
      const result = await callGeminiAPI(userPrompt, systemPrompt);
      setStrategyOutput(result);
    } catch (err) {
      setStrategyError("Unable to compute strategy at this moment. The encrypted uplink failed. Please try again.");
    } finally {
      setIsGeneratingStrategy(false);
    }
  };

  // --- TRIGGER: AI DIGITAL TWIN DIALOGUE ---
  const handleTwinSubmit = async (e) => {
    e.preventDefault();
    if (!twinQuery.trim()) return;

    const userMsg = twinQuery;
    setTwinChat((prev) => [...prev, { role: 'user', text: userMsg }]);
    setTwinQuery('');
    setIsTwinTyping(true);

    const systemPrompt = `You are "Satyam's Digital Twin", a premium conversational representative for Satyam Shukla. 
    Satyam is:
    - A BBA Student studying leadership, entrepreneurship, and strategy.
    - A NIELIT O-Level certified developer with expert practical knowledge of computer networks, databases, and web technology.
    - A 12th Commerce Graduate with outstanding knowledge of business operations, economics, and accounting models.
    - An experienced digital support developer who built corporate sites and delivered 250+ targeted leads for construction and local operations.
    
    Answer the user's questions confidently, professionally, and creatively in 2-4 sentences. Do not hallucinate false qualifications. Focus on your unique intersection of commerce, modern management, and technical coding.`;

    try {
      const response = await callGeminiAPI(userMsg, systemPrompt);
      setTwinChat((prev) => [...prev, { role: 'assistant', text: response }]);
    } catch (err) {
      setTwinChat((prev) => [...prev, { role: 'assistant', text: "Systems offline. My neural link was temporarily disrupted. Let us try reconnecting!" }]);
    } finally {
      setIsTwinTyping(false);
    }
  };

  const handleCopy = (text) => {
    const tempTextArea = document.createElement("textarea");
    tempTextArea.value = text;
    document.body.appendChild(tempTextArea);
    tempTextArea.select();
    document.execCommand('copy');
    document.body.removeChild(tempTextArea);
    setCopiedSuccess(true);
    setTimeout(() => setCopiedSuccess(false), 2000);
  };

  // Cursor and Scroll Tracking
  useEffect(() => {
    const handleMouseMove = (e) => {
      setMousePos({ x: e.clientX, y: e.clientY });
    };

    const handleScroll = () => {
      const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (totalHeight > 0) {
        setScrollProgress((window.scrollY / totalHeight) * 100);
      }

      // Check active sections
      const sections = [
        { id: 'hero', ref: heroRef },
        { id: 'about', ref: aboutRef },
        { id: 'education', ref: eduRef },
        { id: 'experience', ref: expRef },
        { id: 'skills', ref: skillsRef },
        { id: 'ai-hub', ref: aiRef },
        { id: 'projects', ref: projectsRef },
        { id: 'contact', ref: contactRef }
      ];

      const scrollPosition = window.scrollY + window.innerHeight / 3;
      for (const section of sections) {
        if (section.ref.current) {
          const top = section.ref.current.offsetTop;
          const height = section.ref.current.offsetHeight;
          if (scrollPosition >= top && scrollPosition < top + height) {
            setActiveSection(section.id);
          }
        }
      }

      // Trigger Experience Counter Animations when in viewport
      if (expRef.current) {
        const expTop = expRef.current.getBoundingClientRect().top;
        if (expTop < window.innerHeight * 0.8) {
          animateCounters();
        }
      }
    };

    const handleClick = (e) => {
      triggerSparks(e);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('scroll', handleScroll);
    window.addEventListener('click', handleClick);

    // Custom Ring follow animation (delayed)
    let animationFrameId;
    const updateRing = () => {
      setRingPos((prev) => {
        const dx = mousePos.x - prev.x;
        const dy = mousePos.y - prev.y;
        return {
          x: prev.x + dx * 0.15,
          y: prev.y + dy * 0.15
        };
      });
      animationFrameId = requestAnimationFrame(updateRing);
    };
    animationFrameId = requestAnimationFrame(updateRing);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('click', handleClick);
      cancelAnimationFrame(animationFrameId);
    };
  }, [mousePos]);

  // Animate counters function
  const animateCounters = () => {
    if (leadsCount === 0) {
      let l = 0, c = 0, i = 0;
      const interval = setInterval(() => {
        if (l < 250) l += 5;
        if (c < 15) c += 1;
        if (i < 45) i += 2;

        setLeadsCount(Math.min(l, 250));
        setCampaignsCount(Math.min(c, 15));
        setImprovementsCount(Math.min(i, 45));

        if (l >= 250 && c >= 15 && i >= 45) {
          clearInterval(interval);
        }
      }, 30);
    }
  };

  // Custom Spark particle motion
  useEffect(() => {
    if (sparks.length === 0) return;
    const interval = setInterval(() => {
      setSparks((prev) =>
        prev.map((s) => ({
          ...s,
          x: s.x + Math.cos(s.angle) * s.speed,
          y: s.y + Math.sin(s.angle) * s.speed + 1.2, // slight gravity
          size: Math.max(0, s.size - 0.15),
          speed: s.speed * 0.95
        })).filter(s => s.size > 0)
      );
    }, 16);
    return () => clearInterval(interval);
  }, [sparks]);

  const handleContactSubmit = (e) => {
    e.preventDefault();
    if (formData.name && formData.email) {
      setFormSubmitted(true);
      setTimeout(() => {
        setFormSubmitted(false);
        setFormData({ name: '', email: '', subject: '', message: '' });
      }, 5000);
    }
  };

  const scrollTo = (ref) => {
    ref.current?.scrollIntoView({ behavior: 'smooth' });
    setMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white font-sans selection:bg-[#00ff88]/30 selection:text-[#00ff88] relative overflow-x-hidden">
      
      {/* Scroll Progress Bar */}
      <div 
        className="fixed top-0 left-0 h-1 bg-gradient-to-r from-[#00ff88] to-emerald-500 z-50 transition-all duration-100 ease-out"
        style={{ width: `${scrollProgress}%` }}
      />

      {/* Futuristic Mouse Cursor Custom Effect */}
      <div 
        className={`hidden md:block fixed w-3 h-3 rounded-full bg-[#00ff88] pointer-events-none z-[9999] -translate-x-1/2 -translate-y-1/2 mix-blend-difference transition-transform duration-100 ${cursorHovered ? 'scale-150' : ''}`}
        style={{ left: `${mousePos.x}px`, top: `${mousePos.y}px` }}
      />
      <div 
        className={`hidden md:block fixed w-10 h-10 rounded-full border-2 border-[#00ff88]/50 pointer-events-none z-[9998] -translate-x-1/2 -translate-y-1/2 transition-all duration-300 ${cursorHovered ? 'w-16 h-16 border-[#00ff88] bg-[#00ff88]/10' : ''}`}
        style={{ left: `${ringPos.x}px`, top: `${ringPos.y}px` }}
      />

      {/* Spark particles from clicking */}
      {sparks.map((s) => (
        <div
          key={s.id}
          className="fixed rounded-full bg-[#00ff88] pointer-events-none z-[9999] shadow-[0_0_10px_#00ff88]"
          style={{
            left: `${s.x}px`,
            top: `${s.y}px`,
            width: `${s.size}px`,
            height: `${s.size}px`,
            opacity: s.size / 6
          }}
        />
      ))}

      {/* Premium Ambient Background Canvas (Three.js) */}
      <ThreeBackground />

      {/* Glass Header / Navigation */}
      <header className="fixed top-0 left-0 w-full z-40 backdrop-blur-md bg-[#0a0a0a]/70 border-b border-white/5 transition-all duration-300">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div 
            onClick={() => scrollTo(heroRef)}
            className="flex items-center space-x-2 cursor-pointer group"
            onMouseEnter={() => setCursorHovered(true)}
            onMouseLeave={() => setCursorHovered(false)}
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#00ff88] to-emerald-600 flex items-center justify-center font-bold text-black shadow-[0_0_15px_rgba(0,255,136,0.3)] transition-transform duration-300 group-hover:rotate-12">
              S
            </div>
            <span className="font-mono text-lg font-bold tracking-widest text-white group-hover:text-[#00ff88] transition-colors">
              SATYAM<span className="text-[#00ff88]">.</span>
            </span>
          </div>

          {/* Desktop Nav Items */}
          <nav className="hidden md:flex items-center space-x-8">
            {[
              { id: 'hero', label: 'Home', ref: heroRef },
              { id: 'about', label: 'About', ref: aboutRef },
              { id: 'education', label: 'Education', ref: eduRef },
              { id: 'experience', label: 'Experience', ref: expRef },
              { id: 'skills', label: 'Skills', ref: skillsRef },
              { id: 'ai-hub', label: '✨ AI Twin', ref: aiRef },
              { id: 'projects', label: 'Projects', ref: projectsRef },
              { id: 'contact', label: 'Contact', ref: contactRef }
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => scrollTo(item.ref)}
                onMouseEnter={() => setCursorHovered(true)}
                onMouseLeave={() => setCursorHovered(false)}
                className={`font-mono text-sm tracking-wider uppercase transition-all duration-300 relative py-1 hover:text-[#00ff88] ${
                  activeSection === item.id ? 'text-[#00ff88]' : 'text-neutral-400'
                }`}
              >
                {item.label}
                {activeSection === item.id && (
                  <span className="absolute bottom-0 left-0 w-full h-[2px] bg-[#00ff88] animate-pulse" />
                )}
              </button>
            ))}
            <button 
              onClick={() => scrollTo(contactRef)}
              onMouseEnter={() => setCursorHovered(true)}
              onMouseLeave={() => setCursorHovered(false)}
              className="px-5 py-2.5 rounded-full border border-[#00ff88]/30 text-white bg-gradient-to-r from-transparent to-[#00ff88]/5 hover:border-[#00ff88] hover:shadow-[0_0_15px_rgba(0,255,136,0.2)] transition-all duration-300 font-mono text-xs uppercase"
            >
              Let's Connect
            </button>
          </nav>

          {/* Mobile menu trigger */}
          <button 
            onClick={() => setMenuOpen(!menuOpen)}
            className="md:hidden text-white hover:text-[#00ff88] transition-colors focus:outline-none"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {menuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16m-7 6h7" />
              )}
            </svg>
          </button>
        </div>

        {/* Mobile Navigation Panel */}
        {menuOpen && (
          <div className="md:hidden bg-[#0d0d0d]/95 backdrop-blur-lg border-b border-white/5 absolute top-20 left-0 w-full py-8 px-6 space-y-4 flex flex-col items-center">
            {[
              { id: 'hero', label: 'Home', ref: heroRef },
              { id: 'about', label: 'About', ref: aboutRef },
              { id: 'education', label: 'Education', ref: eduRef },
              { id: 'experience', label: 'Experience', ref: expRef },
              { id: 'skills', label: 'Skills', ref: skillsRef },
              { id: 'ai-hub', label: '✨ AI Twin', ref: aiRef },
              { id: 'projects', label: 'Projects', ref: projectsRef },
              { id: 'contact', label: 'Contact', ref: contactRef }
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => scrollTo(item.ref)}
                className={`text-lg font-mono uppercase tracking-widest ${
                  activeSection === item.id ? 'text-[#00ff88]' : 'text-neutral-300'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section 
        id="hero"
        ref={heroRef}
        className="min-h-screen flex items-center justify-center relative pt-20 px-6 overflow-hidden"
      >
        <div className="max-w-6xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative z-10">
          
          {/* Hero Left Info */}
          <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center space-x-2 bg-white/5 border border-white/10 px-4 py-1.5 rounded-full text-[#00ff88] font-mono text-xs uppercase tracking-widest">
              <span className="w-2 h-2 rounded-full bg-[#00ff88] animate-ping" />
              <span>Available for immediate projects</span>
            </div>

            <div className="space-y-2">
              <p className="text-[#00ff88] font-mono text-lg tracking-widest">HELLO, I'M</p>
              <h1 className="text-5xl md:text-7xl xl:text-8xl font-black tracking-tighter text-white leading-none">
                SATYAM <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-[#00ff88] to-emerald-400">
                  SHUKLA
                </span>
              </h1>
            </div>

            {/* Typewriter text alternative */}
            <div className="h-16 flex items-center justify-center lg:justify-start">
              <TypewriterText />
            </div>

            <p className="text-neutral-400 text-lg max-w-xl mx-auto lg:mx-0 font-light leading-relaxed">
              "I transform ideas into digital experiences through business strategy, marketing, and technology."
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-4">
              <button
                onClick={() => scrollTo(projectsRef)}
                onMouseEnter={() => setCursorHovered(true)}
                onMouseLeave={() => setCursorHovered(false)}
                className="w-full sm:w-auto px-8 py-4 rounded-xl bg-[#00ff88] text-black font-semibold tracking-wide hover:shadow-[0_0_30px_rgba(0,255,136,0.5)] transition-all duration-300 transform hover:-translate-y-1"
              >
                View Portfolio
              </button>
              <button
                onClick={() => scrollTo(aiRef)}
                onMouseEnter={() => setCursorHovered(true)}
                onMouseLeave={() => setCursorHovered(false)}
                className="w-full sm:w-auto px-8 py-4 rounded-xl border border-[#00ff88]/30 bg-[#00ff88]/5 text-white hover:bg-[#00ff88]/10 transition-all duration-300 font-semibold transform hover:-translate-y-1 flex items-center justify-center gap-2"
              >
                Test AI Co-Pilot ✨
              </button>
            </div>
          </div>

          {/* Hero Right: Premium Visual Glass Deck */}
          <div className="lg:col-span-5 flex justify-center items-center">
            <div className="relative w-72 h-72 md:w-96 md:h-96 group">
              <div className="absolute inset-0 bg-gradient-to-tr from-[#00ff88]/20 to-transparent rounded-full blur-3xl animate-pulse" />
              
              {/* Glass Interface Deck */}
              <div className="absolute inset-0 rounded-2xl border border-white/10 bg-[#0a0a0a]/40 backdrop-blur-md p-6 flex flex-col justify-between shadow-[0_8px_32px_0_rgba(0,255,136,0.05)] transform group-hover:rotate-1 group-hover:scale-[1.02] transition-all duration-500">
                
                {/* Visual Header */}
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div className="flex space-x-2">
                    <div className="w-3 h-3 rounded-full bg-rose-500/80" />
                    <div className="w-3 h-3 rounded-full bg-amber-500/80" />
                    <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
                  </div>
                  <span className="text-xs font-mono text-neutral-500">SatyamOS_v2.0.sh</span>
                </div>

                {/* Main Digital Core UI */}
                <div className="py-6 space-y-4">
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono text-[#00ff88] tracking-widest block uppercase">CURRENT STATE</span>
                    <h3 className="text-xl font-bold tracking-tight">Strategy + Engineering</h3>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-white/5 border border-white/5 rounded-xl p-3">
                      <span className="text-[10px] text-neutral-400 font-mono block">BBA PURSUING</span>
                      <span className="text-sm font-bold text-white">Management Core</span>
                    </div>
                    <div className="bg-white/5 border border-white/5 rounded-xl p-3">
                      <span className="text-[10px] text-neutral-400 font-mono block">NIELIT CERTIFIED</span>
                      <span className="text-sm font-bold text-white">O Level Systems</span>
                    </div>
                  </div>

                  {/* Micro-interaction Line */}
                  <div className="h-[2px] bg-gradient-to-r from-transparent via-[#00ff88]/50 to-transparent w-full animate-pulse" />
                </div>

                {/* Footer Meta */}
                <div className="flex items-center justify-between text-[11px] font-mono text-neutral-400">
                  <span>LATENCY: 12ms</span>
                  <span className="text-[#00ff88]">STATUS: SYSTEM ACTIVE</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Floating background decorative coordinates */}
        <div className="absolute bottom-10 left-10 hidden xl:block font-mono text-xs text-neutral-600 space-y-1">
          <p>LOC: 25.4358° N, 81.8463° E</p>
          <p>SYS_ALTITUDE: 104m</p>
        </div>
      </section>

      {/* About Me Section */}
      <section 
        id="about"
        ref={aboutRef}
        className="py-32 px-6 border-t border-white/5 bg-gradient-to-b from-transparent to-[#0d0d0d]/50 relative"
      >
        <div className="max-w-6xl mx-auto">
          
          {/* Section Title */}
          <div className="flex flex-col mb-16 space-y-2">
            <span className="text-[#00ff88] font-mono text-xs tracking-widest uppercase">01 // IDENTITY</span>
            <h2 className="text-3xl md:text-5xl font-black tracking-tight">ARCHITECTING INNOVATION</h2>
            <div className="w-16 h-1 bg-[#00ff88] mt-2 rounded-full" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-start">
            
            {/* Split layout: Text info Left */}
            <div className="lg:col-span-7 space-y-6 text-neutral-300 leading-relaxed text-lg font-light">
              <p>
                My name is <span className="text-white font-semibold">Satyam Shukla</span>, a strategic thinker positioned at the intersection of business intelligence, marketing analytics, and modern technology.
              </p>
              <p>
                I completed my <span className="text-[#00ff88] font-medium">12th education with Commerce</span>, developing an intuitive foundation in core business logic, finance models, accounting, and systematic organizational principles.
              </p>
              <p>
                To secure a hard technological edge, I successfully completed the <span className="text-[#00ff88] font-medium">O Level Course from NIELIT</span>. This program unlocked practical capability across computational web systems, programming architecture, and foundational digital utilities.
              </p>
              <p>
                Currently, I am pursuing my <span className="text-white font-semibold">Bachelor of Business Administration (BBA)</span> to supercharge my understanding of advanced leadership, growth marketing structures, organizational behaviors, and growth-oriented entrepreneurship.
              </p>
              <p>
                I thrive on translating complex enterprise challenges into high-yielding digital growth engines.
              </p>
            </div>

            {/* Split layout: Stats Cards Right */}
            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { title: "Academic Background", value: "12th Commerce", detail: "Business & Accountancy core" },
                { title: "Technical Certification", value: "O Level", detail: "NIELIT Verified Systems" },
                { title: "Management Focus", value: "BBA Degree", detail: "Strategic Business Leadership" },
                { title: "Practical Application", value: "Marketing & Web Dev", detail: "Direct industry execution" }
              ].map((stat, i) => (
                <div 
                  key={i}
                  className="bg-white/5 border border-white/5 p-6 rounded-2xl relative hover:border-[#00ff88]/40 transition-all duration-300 group hover:-translate-y-1"
                >
                  <div className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-[#00ff88]/10 text-[#00ff88] flex items-center justify-center text-xs font-mono font-bold opacity-0 group-hover:opacity-100 transition-opacity">
                    ✓
                  </div>
                  <span className="text-[10px] font-mono text-[#00ff88] uppercase block mb-1 tracking-widest">{stat.title}</span>
                  <h4 className="text-xl font-bold text-white mb-2">{stat.value}</h4>
                  <p className="text-xs text-neutral-400 leading-snug">{stat.detail}</p>
                </div>
              ))}
            </div>

          </div>
        </div>
      </section>

      {/* Education Timeline Section */}
      <section 
        id="education"
        ref={eduRef}
        className="py-32 px-6 border-t border-white/5 bg-[#0a0a0a] relative"
      >
        <div className="max-w-4xl mx-auto">
          
          {/* Section Title */}
          <div className="flex flex-col items-center text-center mb-20 space-y-2">
            <span className="text-[#00ff88] font-mono text-xs tracking-widest uppercase">02 // ACADEMIC ROADMAP</span>
            <h2 className="text-3xl md:text-5xl font-black tracking-tight">KNOWLEDGE PIPELINE</h2>
            <div className="w-16 h-1 bg-[#00ff88] mt-2 rounded-full" />
          </div>

          {/* Animated Timeline */}
          <div className="relative border-l border-white/10 ml-4 md:ml-32 space-y-12">
            
            {/* Timeline Item 1 */}
            <div className="relative pl-8 group">
              <div className="absolute -left-[9px] top-1.5 w-4 h-4 rounded-full bg-[#00ff88] group-hover:scale-125 transition-transform shadow-[0_0_10px_#00ff88]" />
              <div className="absolute -left-[140px] top-0 hidden md:block text-right w-24">
                <span className="text-sm font-mono text-[#00ff88]">FOUNDATIONAL</span>
              </div>
              <div className="bg-[#0e0e0e] border border-white/5 p-6 rounded-2xl group-hover:border-[#00ff88]/30 transition-colors">
                <span className="text-xs font-mono text-[#00ff88] uppercase tracking-wider block mb-1">Commerce stream</span>
                <h3 className="text-xl font-bold">12th Commerce Graduate</h3>
                <p className="text-neutral-400 mt-2 text-sm leading-relaxed">
                  Established robust capabilities in organizational principles, bookkeeping models, market dynamics, and statistical mathematical modeling.
                </p>
              </div>
            </div>

            {/* Timeline Item 2 */}
            <div className="relative pl-8 group">
              <div className="absolute -left-[9px] top-1.5 w-4 h-4 rounded-full bg-[#00ff88] group-hover:scale-125 transition-transform shadow-[0_0_10px_#00ff88]" />
              <div className="absolute -left-[140px] top-0 hidden md:block text-right w-24">
                <span className="text-sm font-mono text-[#00ff88]">TECHNICAL</span>
              </div>
              <div className="bg-[#0e0e0e] border border-white/5 p-6 rounded-2xl group-hover:border-[#00ff88]/30 transition-colors">
                <span className="text-xs font-mono text-[#00ff88] uppercase tracking-wider block mb-1">NIELIT ACCREDITED</span>
                <h3 className="text-xl font-bold">O Level Course</h3>
                <p className="text-neutral-400 mt-2 text-sm leading-relaxed">
                  Deep dived into functional systems architecture, advanced database management, structural web design, algorithms, and computational tools.
                </p>
              </div>
            </div>

            {/* Timeline Item 3 */}
            <div className="relative pl-8 group">
              <div className="absolute -left-[9px] top-1.5 w-4 h-4 rounded-full bg-emerald-500 animate-pulse group-hover:scale-125 transition-transform" />
              <div className="absolute -left-[140px] top-0 hidden md:block text-right w-24">
                <span className="text-sm font-mono text-[#00ff88]">MANAGEMENT</span>
              </div>
              <div className="bg-[#0e0e0e] border border-[#00ff88]/20 p-6 rounded-2xl group-hover:border-[#00ff88] transition-colors relative overflow-hidden">
                <div className="absolute top-0 right-0 bg-[#00ff88]/10 text-[#00ff88] text-[10px] font-mono px-3 py-1 rounded-bl-xl uppercase tracking-widest font-bold">
                  In Progress
                </div>
                <span className="text-xs font-mono text-emerald-400 uppercase tracking-wider block mb-1">University Level</span>
                <h3 className="text-xl font-bold">Bachelor of Business Administration (BBA)</h3>
                <p className="text-neutral-400 mt-2 text-sm leading-relaxed">
                  Acquiring elite skills in modern leadership theory, strategic corporate governance, digital-first business modeling, operations management, and market scaling strategies.
                </p>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Experience Section */}
      <section 
        id="experience"
        ref={expRef}
        className="py-32 px-6 border-t border-white/5 bg-gradient-to-b from-[#0a0a0a] to-[#0d0d0d] relative"
      >
        <div className="max-w-6xl mx-auto">
          
          {/* Section Title */}
          <div className="flex flex-col mb-16 space-y-2">
            <span className="text-[#00ff88] font-mono text-xs tracking-widest uppercase">03 // FIELD OPERATION</span>
            <h2 className="text-3xl md:text-5xl font-black tracking-tight">EXPERIENCE & METRICS</h2>
            <div className="w-16 h-1 bg-[#00ff88] mt-2 rounded-full" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            {/* Experience Card */}
            <div className="lg:col-span-7">
              <div className="bg-gradient-to-br from-[#0e0e0e] to-[#121212] border border-white/10 rounded-3xl p-8 shadow-[0_10px_40px_rgba(0,0,0,0.5)] hover:border-[#00ff88]/30 transition-all duration-300 relative group">
                <div className="absolute top-8 right-8 bg-white/5 border border-white/10 rounded-xl px-4 py-1.5 text-xs font-mono text-neutral-400">
                  Part-Time / Project-Based
                </div>

                <div className="space-y-4">
                  <span className="text-sm font-mono text-[#00ff88] uppercase tracking-widest block">CONSTRUCTION ENTERPRISE</span>
                  <h3 className="text-2xl md:text-3xl font-black text-white">Website Development & Digital Marketing</h3>
                  
                  <p className="text-neutral-400 font-light text-base leading-relaxed">
                    Designed and launched high-performance online systems for local industrial leaders to capturing enterprise interest, scaling digital brand awareness, and optimizing customer interactions.
                  </p>

                  <div className="pt-4 border-t border-white/5 space-y-3">
                    <h4 className="text-xs font-mono uppercase tracking-wider text-white">KEY RESPONSIBILITIES & OUTCOMES:</h4>
                    <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {[
                        "Co-engineered intuitive, customer-centric corporate web spaces.",
                        "Optimized digital search footprints for targeted lead captures.",
                        "Administered online advertising platforms and marketing systems.",
                        "Engineered clear, premium corporate asset layouts.",
                        "Developed regional marketing funnels, driving high response ratios."
                      ].map((resp, idx) => (
                        <li key={idx} className="flex items-start space-x-2 text-sm text-neutral-400">
                          <span className="text-[#00ff88] font-bold mt-0.5">•</span>
                          <span>{resp}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            {/* Premium Animated Counters */}
            <div className="lg:col-span-5 space-y-6">
              {[
                { count: leadsCount, suffix: "+", title: "Targeted Leads Generated", desc: "Digital campaign strategies capture maximum localized intent." },
                { count: campaignsCount, suffix: "+", title: "Marketing Campaigns Administered", desc: "Successful multi-channel execution." },
                { count: improvementsCount, suffix: "%", title: "Digital Visibility Boost", desc: "Enhanced brand footprint and accessibility metrics." }
              ].map((metric, idx) => (
                <div 
                  key={idx}
                  className="bg-white/5 border border-white/5 p-6 rounded-2xl relative overflow-hidden group hover:border-[#00ff88]/30 transition-colors"
                >
                  <div className="absolute right-4 bottom-2 text-9xl font-black text-white/[0.02] font-mono select-none pointer-events-none">
                    0{idx + 1}
                  </div>
                  <div className="flex items-baseline space-x-2">
                    <span className="text-4xl md:text-5xl font-black text-[#00ff88] font-mono tracking-tight">
                      {metric.count}{metric.suffix}
                    </span>
                  </div>
                  <h4 className="text-md font-bold mt-2 text-white">{metric.title}</h4>
                  <p className="text-xs text-neutral-400 mt-1 max-w-sm">{metric.desc}</p>
                </div>
              ))}
            </div>

          </div>
        </div>
      </section>

      {/* Interactive Skills Section */}
      <section 
        id="skills"
        ref={skillsRef}
        className="py-32 px-6 border-t border-white/5 bg-[#0a0a0a] relative"
      >
        <div className="max-w-6xl mx-auto">
          
          {/* Section Title */}
          <div className="flex flex-col items-center text-center mb-20 space-y-2">
            <span className="text-[#00ff88] font-mono text-xs tracking-widest uppercase">04 // CAPABILITY INDEX</span>
            <h2 className="text-3xl md:text-5xl font-black tracking-tight">THE SKILLS SPHERE</h2>
            <div className="w-16 h-1 bg-[#00ff88] mt-2 rounded-full" />
            <p className="text-neutral-400 max-w-xl text-sm font-light mt-4">
              Hover over categories to dynamically isolate distinct tactical domains. Satyam thrives in cross-discipline execution.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Category 1: Business Operations */}
            <div className="bg-[#0e0e0e] border border-white/5 rounded-3xl p-8 hover:border-[#00ff88]/40 transition-all duration-300 relative group overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-2xl group-hover:bg-[#00ff88]/10 transition-all" />
              <div className="w-12 h-12 rounded-2xl bg-[#00ff88]/10 flex items-center justify-center text-xl text-[#00ff88] font-bold mb-6">
                💼
              </div>
              <h3 className="text-2xl font-bold tracking-tight mb-4">Business Skills</h3>
              <p className="text-sm text-neutral-400 mb-6 leading-relaxed">
                Strategic foundational knowledge driven by commerce principles and refined by advanced management theory.
              </p>
              <div className="space-y-3">
                {[
                  "Business Communication",
                  "Growth Marketing",
                  "Direct Lead Generation",
                  "CRM & Customer Relations"
                ].map((skill, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/5 hover:border-[#00ff88]/20 transition-all">
                    <span className="text-sm font-medium text-neutral-300">{skill}</span>
                    <span className="text-xs font-mono text-[#00ff88]">ADVANCED</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Category 2: Tech Implementations */}
            <div className="bg-[#0e0e0e] border border-white/5 rounded-3xl p-8 hover:border-[#00ff88]/40 transition-all duration-300 relative group overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-[#00ff88]/5 rounded-full blur-2xl group-hover:bg-[#00ff88]/10 transition-all" />
              <div className="w-12 h-12 rounded-2xl bg-[#00ff88]/10 flex items-center justify-center text-xl text-[#00ff88] font-bold mb-6">
                ⚡
              </div>
              <h3 className="text-2xl font-bold tracking-tight mb-4">Technical Execution</h3>
              <p className="text-sm text-neutral-400 mb-6 leading-relaxed">
                Functional core digital architecture capabilities acquired via intensive formal computer certification.
              </p>
              <div className="space-y-3">
                {[
                  "Website Development",
                  "Digital Marketing Systems",
                  "MS Office & Analytics Suite",
                  "Advanced Data Management"
                ].map((skill, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/5 hover:border-[#00ff88]/20 transition-all">
                    <span className="text-sm font-medium text-neutral-300">{skill}</span>
                    <span className="text-xs font-mono text-[#00ff88]">NIELIT LEVEL</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Category 3: Human Dynamics */}
            <div className="bg-[#0e0e0e] border border-white/5 rounded-3xl p-8 hover:border-[#00ff88]/40 transition-all duration-300 relative group overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-2xl group-hover:bg-[#00ff88]/10 transition-all" />
              <div className="w-12 h-12 rounded-2xl bg-[#00ff88]/10 flex items-center justify-center text-xl text-[#00ff88] font-bold mb-6">
                🔥
              </div>
              <h3 className="text-2xl font-bold tracking-tight mb-4">Personal Skills</h3>
              <p className="text-sm text-neutral-400 mb-6 leading-relaxed">
                Key leadership values that drive synergy across operations, collaborative workspaces, and high-growth objectives.
              </p>
              <div className="space-y-3">
                {[
                  "Direct Leadership",
                  "Team Synergy & Alignment",
                  "Analytical Problem Solving",
                  "Creative Visual Direction"
                ].map((skill, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/5 hover:border-[#00ff88]/20 transition-all">
                    <span className="text-sm font-medium text-neutral-300">{skill}</span>
                    <span className="text-xs font-mono text-[#00ff88]">CORE VALUE</span>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* --- NEW SECTION: ✨ AI CO-PILOT & DIGITAL TWIN HUB --- */}
      <section 
        id="ai-hub"
        ref={aiRef}
        className="py-32 px-6 border-t border-white/5 bg-gradient-to-b from-[#0a0a0a] to-[#0d0d0d] relative"
      >
        <div className="max-w-6xl mx-auto relative z-10">
          
          {/* Section Title */}
          <div className="flex flex-col items-center text-center mb-16 space-y-2">
            <span className="text-[#00ff88] font-mono text-xs tracking-widest uppercase">05 // NEURAL CORE DECK</span>
            <h2 className="text-3xl md:text-5xl font-black tracking-tight">AI DIGITAL TWIN PLAYGROUND</h2>
            <div className="w-16 h-1 bg-[#00ff88] mt-2 rounded-full" />
            <p className="text-neutral-400 max-w-xl text-sm font-light mt-4">
              Unlock strategic business insight powered directly by Gemini LLM technology, modeled on Satyam's multi-disciplinary skillset.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            
            {/* Interactive Control Deck */}
            <div className="lg:col-span-5 flex flex-col justify-between bg-[#0e0e0e] border border-white/10 rounded-3xl p-6 shadow-[0_15px_40px_rgba(0,0,0,0.6)]">
              <div className="space-y-6">
                <div>
                  <span className="text-xs font-mono text-neutral-500 uppercase block mb-1">SELECT MODE</span>
                  <div className="flex bg-[#070707] rounded-xl p-1 border border-white/5">
                    <button 
                      onClick={() => setAiMode('strategy')}
                      className={`flex-1 py-2 rounded-lg font-mono text-xs uppercase tracking-wider transition-all duration-300 ${aiMode === 'strategy' ? 'bg-[#00ff88] text-black font-bold shadow-[0_0_15px_rgba(0,255,136,0.3)]' : 'text-neutral-400 hover:text-white'}`}
                    >
                      ✨ Strategic Advisor
                    </button>
                    <button 
                      onClick={() => setAiMode('twin')}
                      className={`flex-1 py-2 rounded-lg font-mono text-xs uppercase tracking-wider transition-all duration-300 ${aiMode === 'twin' ? 'bg-[#00ff88] text-black font-bold shadow-[0_0_15px_rgba(0,255,136,0.3)]' : 'text-neutral-400 hover:text-white'}`}
                    >
                      ✨ Recruiter Q&A Twin
                    </button>
                  </div>
                </div>

                {aiMode === 'strategy' ? (
                  <form onSubmit={handleGenerateStrategy} className="space-y-4">
                    <p className="text-xs text-neutral-400 font-light leading-relaxed">
                      Enter your market sector or company profile. The AI will cross-reference Satyam's technical and commerce logic to compile a personalized digital blueprint.
                    </p>
                    <div className="space-y-2">
                      <label className="text-[10px] font-mono text-neutral-500 uppercase tracking-widest block">BUSINESS PROFILE / NICHE</label>
                      <input 
                        type="text" 
                        required
                        value={businessNiche}
                        onChange={(e) => setBusinessNiche(e.target.value)}
                        placeholder="e.g., Local Real Estate, Boutique Café, Tech Startup"
                        className="w-full bg-[#070707] border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#00ff88] transition-colors text-sm"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-mono text-neutral-500 uppercase tracking-widest block">PRIMARY SCALE GOAL</label>
                      <select 
                        value={businessTarget}
                        onChange={(e) => setBusinessTarget(e.target.value)}
                        className="w-full bg-[#070707] border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#00ff88] transition-colors text-sm"
                      >
                        <option value="leads">Optimize Lead Capture & Funnels</option>
                        <option value="seo">Boost Organic Search & Regional SEO</option>
                        <option value="brand">Establish Modern Visual Authority</option>
                        <option value="crm">Streamline Data & CRM Management</option>
                      </select>
                    </div>

                    <button 
                      type="submit"
                      disabled={isGeneratingStrategy}
                      className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-600 to-[#00ff88] text-black font-mono font-bold text-xs uppercase tracking-widest hover:shadow-[0_0_20px_rgba(0,255,136,0.4)] disabled:opacity-50 transition-all"
                    >
                      {isGeneratingStrategy ? 'ENGINEERING STRATEGY...' : '✨ RUN STRATEGIC ADVISOR'}
                    </button>
                  </form>
                ) : (
                  <div className="space-y-4">
                    <p className="text-xs text-neutral-400 font-light leading-relaxed">
                      Directly query Satyam's synthetic twin model. Test his knowledge in commerce, modern administration, systems, or projects.
                    </p>
                    <div className="flex flex-col gap-2">
                      <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-widest">SUGGESTED QUERIES</span>
                      <div className="flex flex-wrap gap-2">
                        {[
                          "Why hire a BBA student with coding skills?",
                          "Tell me about your construction marketing project.",
                          "What web technologies are you certified in?",
                        ].map((prompt, index) => (
                          <button 
                            key={index}
                            onClick={() => setTwinQuery(prompt)}
                            className="bg-[#070707] border border-white/5 hover:border-[#00ff88]/50 text-left text-xs px-3 py-2 rounded-xl text-neutral-300 hover:text-[#00ff88] transition-all"
                          >
                            {prompt}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-6 border-t border-white/5 mt-6 flex items-center justify-between text-xs text-neutral-500 font-mono">
                <span>MODEL: GEMINI 2.5 FLASH</span>
                <span className="text-[#00ff88]">● ENCRYPTED LINK</span>
              </div>
            </div>

            {/* AI Console Screen Output */}
            <div className="lg:col-span-7 flex flex-col bg-[#070707] border border-white/10 rounded-3xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.8)] relative min-h-[400px]">
              
              {/* Console Topbar */}
              <div className="bg-[#0d0d0d] px-6 py-4 border-b border-white/5 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className="w-3.5 h-3.5 rounded-full bg-emerald-500/20 text-[#00ff88] flex items-center justify-center text-[8px] font-bold">
                    ▲
                  </div>
                  <span className="font-mono text-xs text-neutral-400">SatyamAI_Terminal.exe</span>
                </div>

                {aiMode === 'strategy' && strategyOutput && (
                  <button 
                    onClick={() => handleCopy(strategyOutput)}
                    className="text-xs font-mono text-neutral-400 hover:text-[#00ff88] transition-colors border border-white/10 px-3 py-1 rounded-lg bg-white/5"
                  >
                    {copiedSuccess ? 'COPIED!' : 'COPY PLAYBOOK'}
                  </button>
                )}
              </div>

              {/* Console Body */}
              <div className="flex-1 p-6 font-mono text-sm overflow-y-auto max-h-[380px] space-y-4 text-neutral-300">
                {aiMode === 'strategy' ? (
                  // Strategy Advisor Output
                  <div className="space-y-4 leading-relaxed">
                    {isGeneratingStrategy ? (
                      <div className="flex flex-col items-center justify-center py-20 space-y-4">
                        <div className="w-10 h-10 border-2 border-[#00ff88] border-t-transparent rounded-full animate-spin" />
                        <p className="text-xs text-[#00ff88] tracking-widest animate-pulse">COMPILING DIGITAL BLUEPRINT...</p>
                      </div>
                    ) : strategyError ? (
                      <p className="text-rose-500 text-xs">{strategyError}</p>
                    ) : strategyOutput ? (
                      <div className="whitespace-pre-line text-xs md:text-sm bg-[#0e0e0e] border border-white/5 p-4 rounded-xl shadow-inner text-emerald-100">
                        {strategyOutput}
                      </div>
                    ) : (
                      <div className="text-center py-24 text-neutral-500 text-xs">
                        <p className="mb-2">⚡ SYSTEM STANDBY</p>
                        <p>Fill out the profile on the left and hit "Run Strategic Advisor" to construct your personalized marketing blueprint.</p>
                      </div>
                    )}
                  </div>
                ) : (
                  // Twin Chat Thread
                  <div className="flex flex-col h-full justify-between">
                    <div className="space-y-3 flex-1 overflow-y-auto">
                      {twinChat.map((msg, index) => (
                        <div 
                          key={index} 
                          className={`flex flex-col max-w-[85%] ${msg.role === 'user' ? 'ml-auto items-end' : 'mr-auto items-start'}`}
                        >
                          <span className="text-[9px] text-neutral-500 mb-1">
                            {msg.role === 'user' ? 'YOU / VISITOR' : '✨ SATYAM_TWIN'}
                          </span>
                          <p className={`p-3 rounded-2xl text-xs leading-relaxed ${msg.role === 'user' ? 'bg-[#00ff88]/10 text-[#00ff88] border border-[#00ff88]/20 rounded-tr-none' : 'bg-white/5 text-neutral-100 border border-white/5 rounded-tl-none'}`}>
                            {msg.text}
                          </p>
                        </div>
                      ))}
                      {isTwinTyping && (
                        <div className="mr-auto items-start max-w-[85%] flex flex-col">
                          <span className="text-[9px] text-[#00ff88] mb-1">✨ SATYAM_TWIN IS THINKING...</span>
                          <div className="bg-white/5 border border-white/5 p-3 rounded-2xl rounded-tl-none flex space-x-1">
                            <span className="w-1.5 h-1.5 bg-[#00ff88] rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                            <span className="w-1.5 h-1.5 bg-[#00ff88] rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                            <span className="w-1.5 h-1.5 bg-[#00ff88] rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                          </div>
                        </div>
                      )}
                    </div>

                    <form onSubmit={handleTwinSubmit} className="mt-4 flex gap-2 border-t border-white/5 pt-4">
                      <input 
                        type="text" 
                        required
                        value={twinQuery}
                        onChange={(e) => setTwinQuery(e.target.value)}
                        placeholder="Ask the twin a question..."
                        className="flex-1 bg-[#0e0e0e] border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-neutral-600 text-xs focus:outline-none focus:border-[#00ff88]"
                      />
                      <button 
                        type="submit"
                        className="bg-[#00ff88] text-black px-4 py-2.5 rounded-xl text-xs font-bold font-mono tracking-widest uppercase hover:shadow-[0_0_10px_#00ff88]"
                      >
                        ✨ SEND
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Projects Showcase Section */}
      <section 
        id="projects"
        ref={projectsRef}
        className="py-32 px-6 border-t border-white/5 bg-gradient-to-b from-[#0a0a0a] to-[#0e0e0e] relative"
      >
        <div className="max-w-6xl mx-auto">
          
          {/* Section Title */}
          <div className="flex flex-col mb-16 space-y-2">
            <span className="text-[#00ff88] font-mono text-xs tracking-widest uppercase">06 // COMPLETED ENGAGEMENTS</span>
            <h2 className="text-3xl md:text-5xl font-black tracking-tight">PROJECT PORTFOLIO</h2>
            <div className="w-16 h-1 bg-[#00ff88] mt-2 rounded-full" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-stretch">
            
            {/* Project 1 Details */}
            <div className="md:col-span-7 flex">
              <div className="bg-[#121212] border border-white/10 rounded-3xl p-8 flex flex-col justify-between hover:border-[#00ff88]/40 transition-all duration-300 relative group overflow-hidden shadow-[0_15px_50px_rgba(0,0,0,0.4)] w-full">
                
                {/* Visual Accent */}
                <div className="absolute top-0 right-0 w-48 h-48 bg-[#00ff88]/5 rounded-full blur-3xl group-hover:bg-[#00ff88]/10 transition-all duration-300" />
                
                <div className="space-y-6 relative z-10">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-[#00ff88] tracking-widest uppercase bg-[#00ff88]/10 px-3 py-1 rounded-full">DIGITAL TRANSFORMATION</span>
                    <span className="text-xs font-mono text-neutral-500">2025</span>
                  </div>

                  <h3 className="text-3xl font-black tracking-tight leading-tight">
                    Construction Enterprise Digital Growth Strategy
                  </h3>

                  <p className="text-neutral-400 font-light">
                    An end-to-end modernization roadmap designed for a leading regional industrial developer, focusing on local audience traction, visual credibility, and efficient online lead capture mechanisms.
                  </p>

                  <div className="space-y-3">
                    <h4 className="text-xs font-mono uppercase tracking-wider text-white">STRATEGIC HIGHLIGHTS:</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-neutral-300">
                      <div className="flex items-center space-x-2">
                        <span className="text-[#00ff88]">⚡</span>
                        <span>Responsive Layout Solutions</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-[#00ff88]">⚡</span>
                        <span>Organic Search Optimization</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-[#00ff88]">⚡</span>
                        <span>High-Yield Social Pipeline</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-[#00ff88]">⚡</span>
                        <span>Structured Contact Engine</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-8 border-t border-white/5 mt-8 flex flex-wrap gap-2">
                  {["Digital Marketing", "Lead Capture", "Web Optimization", "Brand Building"].map((tag, idx) => (
                    <span key={idx} className="bg-white/5 text-neutral-400 text-xs font-mono px-3 py-1 rounded-lg">
                      {tag}
                    </span>
                  ))}
                </div>

              </div>
            </div>

            {/* Project Callout Panel (Complementary Info) */}
            <div className="md:col-span-5 flex">
              <div className="bg-[#0e0e0e] border border-white/5 rounded-3xl p-8 flex flex-col justify-between w-full relative group">
                <div className="space-y-6">
                  <h4 className="text-lg font-mono text-[#00ff88] uppercase tracking-wider">PROJECT ETHOS</h4>
                  <blockquote className="text-2xl font-light italic text-white/90 leading-normal">
                    "Web presence is the front-line of commerce. It is the initial handshake that determines whether capital flows."
                  </blockquote>
                  <p className="text-neutral-400 text-sm leading-relaxed">
                    By blending core corporate principles from Commerce study with technical NIELIT foundations, I build designs that are not just beautiful, but deliver measurable lead conversions and trust metrics.
                  </p>
                </div>

                <div className="pt-6 border-t border-white/5 space-y-2">
                  <span className="text-xs font-mono text-neutral-500 block">DESIGNED & DEPLOYED BY</span>
                  <span className="text-sm font-bold text-white tracking-widest uppercase">SATYAM SHUKLA</span>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Achievements Gallery */}
      <section 
        className="py-32 px-6 border-t border-white/5 bg-[#0a0a0a]"
      >
        <div className="max-w-6xl mx-auto">
          
          {/* Section Title */}
          <div className="flex flex-col items-center text-center mb-20 space-y-2">
            <span className="text-[#00ff88] font-mono text-xs tracking-widest uppercase">07 // RECOGNITIONS</span>
            <h2 className="text-3xl md:text-5xl font-black tracking-tight">MILESTONES & ACHIEVEMENTS</h2>
            <div className="w-16 h-1 bg-[#00ff88] mt-2 rounded-full" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: "🎓",
                title: "Commerce Core Background",
                desc: "Secured strong performance in foundational financial management, market principles, and microeconomics."
              },
              {
                icon: "💻",
                title: "O Level Certification",
                desc: "Formally certified in high-level programming tools, application development, and interactive database structures by NIELIT."
              },
              {
                icon: "🚀",
                title: "BBA Business Path",
                desc: "Currently executing complex projects covering digital scalability, enterprise leadership models, and corporate structure."
              }
            ].map((achievement, idx) => (
              <div 
                key={idx}
                className="bg-[#0e0e0e] border border-white/5 p-8 rounded-3xl relative group hover:border-[#00ff88]/40 hover:-translate-y-1 transition-all duration-300"
              >
                <span className="text-4xl block mb-6">{achievement.icon}</span>
                <h3 className="text-xl font-bold mb-3 text-white group-hover:text-[#00ff88] transition-colors">{achievement.title}</h3>
                <p className="text-neutral-400 text-sm leading-relaxed">{achievement.desc}</p>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* Premium Contact Section */}
      <section 
        id="contact"
        ref={contactRef}
        className="py-32 px-6 border-t border-white/5 bg-gradient-to-b from-[#0a0a0a] to-[#0c0c0c] relative"
      >
        <div className="max-w-6xl mx-auto">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-start">
            
            {/* Contact Information Column */}
            <div className="lg:col-span-5 space-y-8">
              <div className="space-y-2">
                <span className="text-[#00ff88] font-mono text-xs tracking-widest uppercase">08 // LET'S TALK BUSINESS</span>
                <h2 className="text-3xl md:text-5xl font-black tracking-tight">SECURE YOUR OPPORTUNITY</h2>
                <div className="w-16 h-1 bg-[#00ff88] mt-2" />
              </div>

              <p className="text-neutral-400 font-light text-base leading-relaxed">
                I am actively seeking strategic growth roles, collaborative initiatives, corporate positions, and technical projects. Reach out via the secure connection portal.
              </p>

              <div className="space-y-6 pt-4">
                <div className="flex items-center space-x-4 group">
                  <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center border border-white/10 group-hover:border-[#00ff88]/40 transition-colors">
                    📧
                  </div>
                  <div>
                    <span className="text-xs text-neutral-500 font-mono block">SECURE EMAIL</span>
                    <a href="mailto:satyam@example.com" className="text-base font-semibold hover:text-[#00ff88] transition-colors">
                      satyam.shukla@student.bba
                    </a>
                  </div>
                </div>

                <div className="flex items-center space-x-4 group">
                  <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center border border-white/10 group-hover:border-[#00ff88]/40 transition-colors">
                    📱
                  </div>
                  <div>
                    <span className="text-xs text-neutral-500 font-mono block">MOBILE PHONE</span>
                    <a href="tel:+919999999999" className="text-base font-semibold hover:text-[#00ff88] transition-colors">
                      +91 (Active upon request)
                    </a>
                  </div>
                </div>

                <div className="flex items-center space-x-4 group">
                  <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center border border-white/10 group-hover:border-[#00ff88]/40 transition-colors">
                    📍
                  </div>
                  <div>
                    <span className="text-xs text-neutral-500 font-mono block">LOCATION FOOTPRINT</span>
                    <span className="text-base font-semibold text-white">
                      Prayagraj, Uttar Pradesh, India
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Premium Interactive Contact Form */}
            <div className="lg:col-span-7">
              <div className="bg-[#0e0e0e] border border-white/10 rounded-3xl p-8 shadow-[0_20px_50px_rgba(0,0,0,0.5)] relative">
                
                {formSubmitted ? (
                  <div className="py-12 flex flex-col items-center justify-center text-center space-y-4 animate-fadeIn">
                    <div className="w-16 h-16 rounded-full bg-[#00ff88]/10 text-[#00ff88] flex items-center justify-center text-3xl shadow-[0_0_20px_rgba(0,255,136,0.3)] border border-[#00ff88]/30">
                      ✓
                    </div>
                    <h3 className="text-2xl font-black">TRANSMISSION SECURED</h3>
                    <p className="text-neutral-400 text-sm max-w-md">
                      Thank you for reaching out, Satyam Shukla will respond to your business proposal within 24 standard business hours.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleContactSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-xs font-mono text-neutral-400 uppercase tracking-wider block">Your Name</label>
                        <input 
                          type="text" 
                          required
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-neutral-500 focus:outline-none focus:border-[#00ff88]/60 focus:bg-white/[0.08] transition-all text-sm"
                          placeholder="Your professional identity"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-mono text-neutral-400 uppercase tracking-wider block">Your Email</label>
                        <input 
                          type="email" 
                          required
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-neutral-500 focus:outline-none focus:border-[#00ff88]/60 focus:bg-white/[0.08] transition-all text-sm"
                          placeholder="professional@domain.com"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-mono text-neutral-400 uppercase tracking-wider block">Subject</label>
                      <input 
                        type="text" 
                        required
                        value={formData.subject}
                        onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-neutral-500 focus:outline-none focus:border-[#00ff88]/60 focus:bg-white/[0.08] transition-all text-sm"
                        placeholder="Partnership, Job Offer, Collaboration request"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-mono text-neutral-400 uppercase tracking-wider block">Message</label>
                      <textarea 
                        rows="4"
                        required
                        value={formData.message}
                        onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-neutral-500 focus:outline-none focus:border-[#00ff88]/60 focus:bg-white/[0.08] transition-all text-sm resize-none"
                        placeholder="Write down your business proposals, career offers, or project specs here..."
                      />
                    </div>

                    <button 
                      type="submit"
                      onMouseEnter={() => setCursorHovered(true)}
                      onMouseLeave={() => setCursorHovered(false)}
                      className="w-full py-4 rounded-xl bg-gradient-to-r from-emerald-600 to-[#00ff88] text-black font-bold tracking-widest uppercase text-xs hover:shadow-[0_0_25px_rgba(0,255,136,0.3)] transition-all duration-300"
                    >
                      SEND SECURE ENCRYPTED MESSAGE
                    </button>
                  </form>
                )}

              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Premium Footer */}
      <footer className="py-12 border-t border-white/5 bg-[#070707] text-neutral-500 text-sm">
        <div className="max-w-6xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
          <div className="space-y-1">
            <span className="font-mono text-white font-bold tracking-widest text-base">SATYAM SHUKLA</span>
            <p className="text-xs text-neutral-400">Business, Marketing, and Technology Solutions.</p>
          </div>
          <div className="flex space-x-6 text-xs font-mono">
            <a href="#" className="hover:text-[#00ff88] transition-colors">PRIVACY POLICY</a>
            <a href="#" className="hover:text-[#00ff88] transition-colors">SECURITY PORTAL</a>
            <a href="#" className="hover:text-[#00ff88] transition-colors">TERMS OF USE</a>
          </div>
          <p className="text-xs font-mono">
            © 2026 SATYAM SHUKLA. ALL RIGHTS RESERVED.
          </p>
        </div>
      </footer>

    </div>
  );
}

// --- TYPEWRITER SUBHEADING COMPONENT ---
function TypewriterText() {
  const words = [
    "Business & Marketing Enthusiast.",
    "Commerce Student & Thinker.",
    "Digital Problem Solver.",
    "Future Entrepreneur."
  ];
  
  const [currentWordIdx, setCurrentWordIdx] = useState(0);
  const [currentText, setCurrentText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let timer;
    const fullWord = words[currentWordIdx];
    const typingSpeed = isDeleting ? 30 : 60;

    const handleType = () => {
      if (!isDeleting) {
        setCurrentText(fullWord.substring(0, currentText.length + 1));
        if (currentText === fullWord) {
          // Pause before deleting
          timer = setTimeout(() => setIsDeleting(true), 2000);
          return;
        }
      } else {
        setCurrentText(fullWord.substring(0, currentText.length - 1));
        if (currentText === '') {
          setIsDeleting(false);
          setCurrentWordIdx((prev) => (prev + 1) % words.length);
          return;
        }
      }
      timer = setTimeout(handleType, typingSpeed);
    };

    timer = setTimeout(handleType, typingSpeed);
    return () => clearTimeout(timer);
  }, [currentText, isDeleting, currentWordIdx]);

  return (
    <h3 className="text-xl md:text-2xl font-mono text-[#00ff88] flex items-center justify-center lg:justify-start">
      <span>{currentText}</span>
      <span className="ml-1 w-2 h-6 bg-[#00ff88] animate-pulse" />
    </h3>
  );
}

// --- THREE.JS BACKGROUND COMPONENT ---
// This standalone container loads an interactive canvas with a beautiful particles network, grid floor, and mouse following light spotlight.
function ThreeBackground() {
  const containerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Standard Setup
    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;
    
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0a0a0a, 0.015);

    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 100);
    camera.position.set(0, 5, 20);
    camera.lookAt(0, 2, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    containerRef.current.appendChild(renderer.domElement);

    // Grid Floor
    const gridHelper = new THREE.GridHelper(80, 40, 0x00ff88, 0x1a1a1a);
    gridHelper.position.y = -2;
    scene.add(gridHelper);

    // Floating Particles Starfield
    const particlesCount = 200;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particlesCount * 3);
    const colors = new Float32Array(particlesCount * 3);

    for (let i = 0; i < particlesCount * 3; i += 3) {
      positions[i] = (Math.random() - 0.5) * 50; // x
      positions[i + 1] = Math.random() * 20 - 5; // y
      positions[i + 2] = (Math.random() - 0.5) * 50; // z

      // Premium Neon green to emerald colors
      colors[i] = 0.0; // r
      colors[i + 1] = Math.random() * 0.5 + 0.5; // g
      colors[i + 2] = Math.random() * 0.3 + 0.2; // b
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: 0.15,
      vertexColors: true,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending
    });

    const starfield = new THREE.Points(geometry, material);
    scene.add(starfield);

    // Premium Floating geometric 3D elements
    const shapes = [];
    const shapesCount = 8;
    const shapeColors = [0x00ff88, 0x0ea5e9, 0x10b981];

    for (let i = 0; i < shapesCount; i++) {
      const isSphere = Math.random() > 0.5;
      const geom = isSphere 
        ? new THREE.SphereGeometry(Math.random() * 0.6 + 0.3, 16, 16) 
        : new THREE.IcosahedronGeometry(Math.random() * 0.8 + 0.4);

      const mat = new THREE.MeshBasicMaterial({
        color: shapeColors[Math.floor(Math.random() * shapeColors.length)],
        wireframe: true,
        transparent: true,
        opacity: 0.2
      });

      const mesh = new THREE.Mesh(geom, mat);
      mesh.position.set(
        (Math.random() - 0.5) * 20,
        Math.random() * 8 + 2,
        (Math.random() - 0.5) * 20
      );
      mesh.userData = {
        rotX: Math.random() * 0.01,
        rotY: Math.random() * 0.01,
        speedY: Math.random() * 0.005 + 0.002
      };
      scene.add(mesh);
      shapes.push(mesh);
    }

    // Dynamic Spotlight following Mouse
    const spotlight = new THREE.SpotLight(0x00ff88, 5, 40, Math.PI / 4, 0.5, 1);
    spotlight.position.set(0, 15, 0);
    scene.add(spotlight);

    // Track mouse coordinates for background subtle movement
    let mouseX = 0;
    let mouseY = 0;

    const handleMouseMove = (event) => {
      mouseX = (event.clientX / window.innerWidth) * 2 - 1;
      mouseY = -(event.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener('mousemove', handleMouseMove);

    // Resize Handler
    const handleResize = () => {
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Animation Loop
    let clock = new THREE.Clock();
    let animId;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // Dynamic rotation of background elements
      starfield.rotation.y = elapsedTime * 0.02;

      // Rotate shapes
      shapes.forEach((s) => {
        s.rotation.x += s.userData.rotX;
        s.rotation.y += s.userData.rotY;
        s.position.y += Math.sin(elapsedTime + s.position.x) * 0.003;
      });

      // Target Spotlight using mouse positions
      spotlight.position.x = mouseX * 15;
      spotlight.position.z = -mouseY * 15 + 5;

      // Soft camera lag follow mouse
      camera.position.x += (mouseX * 3 - camera.position.x) * 0.05;
      camera.position.y += (-mouseY * 2 + 4 - camera.position.y) * 0.05;
      camera.lookAt(0, 2, 0);

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);
      if (containerRef.current) {
        containerRef.current.innerHTML = '';
      }
    };
  }, []);

  return (
    <div 
      ref={containerRef} 
      className="absolute inset-0 pointer-events-none z-0" 
      style={{ opacity: 0.8 }}
    />
  );
}