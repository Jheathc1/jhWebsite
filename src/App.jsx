import React, { useRef, useEffect, useState } from "react";
import Lenis from '@studio-freight/lenis'
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./styles/App.css";
import portPhoto from "./assets/portPhoto.jpeg";
import { GitHub, Linkedin, Mail, FileText } from "react-feather";
import resumePDF from "./assets/jacob_heathcoat_resume.pdf";
import PDFViewer from "./components/PDFViewer";
import CareerSection from "./components/CareerSection";
import SkillsSection from "./components/SkillsSection";
import Footer from "./components/Footer";
import ProjectsSection from "./components/ProjectCard";

// Register GSAP plugins
gsap.registerPlugin(ScrollTrigger);

// Floating particle component
const FloatingParticles = () => {
  const containerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const particles = containerRef.current.querySelectorAll('.floating-particle');
    const tweens = [];

    particles.forEach((particle, i) => {
      // Random starting position
      gsap.set(particle, {
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        opacity: 0.15 + Math.random() * 0.35,
      });

      // Continuous floating animation
      const tween = gsap.to(particle, {
        y: `+=${-80 - Math.random() * 120}`,
        x: `+=${(Math.random() - 0.5) * 100}`,
        duration: 6 + Math.random() * 8,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        delay: Math.random() * 4,
      });
      tweens.push(tween);

      // Subtle pulsing opacity
      const opacityTween = gsap.to(particle, {
        opacity: 0.1 + Math.random() * 0.2,
        duration: 3 + Math.random() * 4,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
      tweens.push(opacityTween);
    });

    return () => tweens.forEach(t => t.kill());
  }, []);

  return (
    <div ref={containerRef} className="fixed inset-0 pointer-events-none z-[1]">
      {Array.from({ length: 10 }).map((_, i) => (
        <div
          key={i}
          className="floating-particle absolute rounded-full"
          style={{
            width: `${2 + Math.random() * 3}px`,
            height: `${2 + Math.random() * 3}px`,
            background: i % 3 === 0
              ? 'rgba(192, 132, 252, 0.6)'
              : i % 3 === 1
                ? 'rgba(96, 165, 250, 0.5)'
                : 'rgba(255, 255, 255, 0.4)',
            boxShadow: '0 0 6px currentColor',
          }}
        />
      ))}
    </div>
  );
};

// Scroll divider that draws from center outward
const ScrollDivider = () => {
  const lineRef = useRef(null);

  useEffect(() => {
    if (!lineRef.current) return;

    gsap.set(lineRef.current, { scaleX: 0 });

    const st = ScrollTrigger.create({
      trigger: lineRef.current,
      start: 'top 85%',
      end: 'top 50%',
      scrub: 0.5,
      onUpdate: (self) => {
        gsap.set(lineRef.current, { scaleX: self.progress });
      },
    });

    return () => st.kill();
  }, []);

  return (
    <div className="w-full flex justify-center py-8">
      <div
        ref={lineRef}
        className="w-full max-w-2xl h-[1px]"
        style={{
          background: 'linear-gradient(90deg, transparent, rgba(147, 51, 234, 0.5), rgba(96, 165, 250, 0.5), rgba(147, 51, 234, 0.5), transparent)',
          transformOrigin: 'center',
        }}
      />
    </div>
  );
};

const App = () => {
  const gridRef = useRef(null);
  const contentRef = useRef(null);
  const gradientTextRef = useRef(null);
  const orbGlowRef = useRef(null);
  const orbInnerRef = useRef(null);
  const photoRef = useRef(null);
  const textContentRef = useRef(null);
  const socialLinksRef = useRef(null);
  const [isOrbActive, setIsOrbActive] = useState(true);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isPDFOpen, setIsPDFOpen] = useState(false);

  const gradients = [
    { from: "#FF6B6B", to: "#4ECDC4" },
    { from: "#A78BFA", to: "#EC4899" },
    { from: "#60A5FA", to: "#34D399" },
    { from: "#F59E0B", to: "#EC4899" },
  ];

  // Initialize Lenis smooth scroll
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      direction: 'vertical',
      smooth: true,
      smoothTouch: false,
      touchMultiplier: 2,
    });

    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }

    requestAnimationFrame(raf);

    lenis.on('scroll', ScrollTrigger.update);

    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });

    return () => {
      lenis.destroy();
      gsap.ticker.remove(lenis.raf);
    };
  }, []);

  useEffect(() => {
    setIsLoaded(true);
    const grid = gridRef.current;
    const gradientText = gradientTextRef.current;

    // Staggered hero entrance
    const tl = gsap.timeline({ delay: 0.2 });

    // Photo slides in from left
    if (photoRef.current) {
      gsap.set(photoRef.current, { opacity: 0, x: -60 });
      tl.to(photoRef.current, {
        opacity: 1,
        x: 0,
        duration: 1,
        ease: 'power3.out',
      }, 0);
    }

    // Text content staggers in from right
    if (textContentRef.current) {
      const textElements = textContentRef.current.querySelectorAll('.hero-text-line');
      gsap.set(textElements, { opacity: 0, x: 40 });
      tl.to(textElements, {
        opacity: 1,
        x: 0,
        duration: 0.8,
        stagger: 0.15,
        ease: 'power3.out',
      }, 0.2);
    }

    // Social links slide up with stagger
    if (socialLinksRef.current) {
      const links = socialLinksRef.current.querySelectorAll('a, button');
      gsap.set(links, { opacity: 0, y: 20 });
      tl.to(links, {
        opacity: 1,
        y: 0,
        duration: 0.6,
        stagger: 0.1,
        ease: 'power2.out',
      }, 0.6);
    }

    // Mouse tracking for grid and gradient
    const handleMouseMove = (e) => {
      const rect = grid.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;

      gsap.to(grid, {
        "--mouse-x": `${x}%`,
        "--mouse-y": `${y}%`,
        "--gradient-angle": `${Math.atan2(y - 50, x - 50) * (180 / Math.PI)}deg`,
        duration: 0.5,
        ease: "power2.out",
      });

      if (gradientText) {
        const gradientAngle = Math.atan2(y - 50, x - 50) * (180 / Math.PI);
        gsap.to(gradientText, {
          "--gradient-angle": `${gradientAngle}deg`,
          duration: 0.5,
          ease: "power2.out",
        });
      }
    };

    const handleMouseLeave = () => {
      gsap.to(grid, {
        "--mouse-x": "50%",
        "--mouse-y": "50%",
        "--gradient-angle": "0deg",
        duration: 0.6,
        ease: "power2.out",
      });

      if (gradientText) {
        gsap.to(gradientText, {
          "--gradient-angle": "0deg",
          duration: 0.6,
          ease: "power2.out",
        });
      }
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      tl.kill();
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, []);

  // Orb animations - continuous pulse + active state
  useEffect(() => {
    if (!orbGlowRef.current || !orbInnerRef.current) return;

    // Active state toggle
    gsap.to(orbGlowRef.current, {
      background: isOrbActive
        ? "linear-gradient(to right, rgb(192, 132, 252), rgb(236, 72, 153))"
        : "rgb(75, 85, 99)",
      opacity: isOrbActive ? 0.5 : 0,
      scale: isOrbActive ? 1 : 0.95,
      duration: 1,
      ease: "power2.inOut",
    });

    gsap.to(orbInnerRef.current, {
      background: isOrbActive
        ? "linear-gradient(to right, rgb(192, 132, 252), rgb(236, 72, 153))"
        : "rgb(55, 65, 81)",
      scale: isOrbActive ? 1 : 0.95,
      duration: 1,
      ease: "power2.inOut",
    });

    // Continuous pulse when active
    let pulseTween;
    if (isOrbActive) {
      pulseTween = gsap.to(orbGlowRef.current, {
        opacity: 0.8,
        scale: 1.2,
        duration: 1.5,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
    }

    return () => {
      if (pulseTween) pulseTween.kill();
    };
  }, [isOrbActive]);

  return (
    <div className="min-h-screen w-full relative bg-gray-900 text-white overflow-x-hidden">
      {/* Fixed background elements */}
      <PDFViewer
        isOpen={isPDFOpen}
        onClose={() => setIsPDFOpen(false)}
        pdfUrl={resumePDF}
      />

      <FloatingParticles />

      <div className="fixed inset-0">
        {/* Grid with mouse interaction */}
        <div
          ref={gridRef}
          className="absolute inset-0 bg-grid opacity-90 transition-opacity duration-500 z-0"
          style={{
            backgroundImage: `
              linear-gradient(rgba(255, 255, 255, 0.1) 1px, transparent 1px),
              linear-gradient(90deg, rgba(255, 255, 255, 0.1) 1px, transparent 1px)
            `,
            backgroundSize: "40px 40px",
            mask: "radial-gradient(circle at var(--mouse-x) var(--mouse-y), black 20%, transparent 60%)",
            WebkitMask:
              "radial-gradient(circle at var(--mouse-x) var(--mouse-y), black 20%, transparent 60%)",
          }}
        />

        {/* Background gradient */}
        <div
          className="absolute inset-0 opacity-30 z-0"
          style={{
            background: `linear-gradient(var(--gradient-angle, 0deg),
              rgba(147, 51, 234, 0.5),
              rgba(59, 130, 246, 0.5),
              rgba(236, 72, 153, 0.5)
            )`,
          }}
        />
      </div>

      {/* Scrollable content */}
      <div className="relative z-10">
        {/* Hero Section */}
        <div
          ref={contentRef}
          className={`container mx-auto px-6 py-32 transition-opacity duration-500 ${
            isLoaded ? "opacity-100" : "opacity-0"
          }`}
        >
          <div className="flex flex-col md:flex-row items-center md:items-start gap-8 md:gap-16 max-w-6xl mx-auto">
            {/* Text Content */}
            <div ref={textContentRef} className="flex-1 text-center md:text-left space-y-8 order-first md:order-last">
              <div className="space-y-4">
                <h2 className="hero-text-line text-2xl text-white">
                  I'm Jacob Heathcoat, and I enjoy
                </h2>
                <h1 className="hero-text-line text-5xl md:text-7xl font-bold leading-tight">
                  creating digital <br />
                  <span
                    ref={gradientTextRef}
                    className={`gradient-text transition-colors duration-300 ${
                      isOrbActive ? "text-transparent" : "text-white"
                    }`}
                    style={{
                      background: `linear-gradient(var(--gradient-angle, 45deg), ${gradients[0].from}, ${gradients[0].to})`,
                      WebkitBackgroundClip: "text",
                      backgroundClip: "text",
                    }}
                  >
                    experiences
                  </span>{" "}
                  <button
                    onClick={() => setIsOrbActive(!isOrbActive)}
                    className="relative inline-flex items-center justify-center w-10 h-10 focus:outline-none transform-gpu"
                  >
                    <div className="absolute w-full h-full">
                      <div
                        ref={orbGlowRef}
                        className="absolute inset-0 rounded-full blur-lg"
                      />
                      <div
                        ref={orbInnerRef}
                        className="absolute inset-2 rounded-full"
                      />
                    </div>
                  </button>
                </h1>
                <p className="hero-text-line text-2xl md:text-3xl text-white font-medium mt-6">
                  Full-Stack Developer
                </p>
              </div>

              {/* Social Links */}
              <div ref={socialLinksRef} className="flex justify-center md:justify-start gap-6 pt-8 relative z-10">
                <a
                  href="https://www.linkedin.com/in/jacob-heathcoat-3b1627343/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-3 rounded-lg backdrop-blur-sm bg-gray-800/80 hover:bg-gray-700/80 hover:scale-110 transition-all duration-300"
                >
                  <Linkedin className="w-6 h-6" />
                </a>
                <a
                  href="https://github.com/Jheathc1"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-3 rounded-lg backdrop-blur-sm bg-gray-800/80 hover:bg-gray-700/80 hover:scale-110 transition-all duration-300"
                >
                  <GitHub className="w-6 h-6" />
                </a>
                <a
                  href="mailto:jh.heathcoat@gmail.com"
                  className="p-3 rounded-lg backdrop-blur-sm bg-gray-800/80 hover:bg-gray-700/80 hover:scale-110 transition-all duration-300"
                >
                  <Mail className="w-6 h-6" />
                </a>
                <button
                  onClick={() => setIsPDFOpen(true)}
                  className="p-3 rounded-lg backdrop-blur-sm bg-gray-800/80 hover:bg-gray-700/80 hover:scale-110 transition-all duration-300"
                >
                  <FileText className="w-6 h-6" />
                </button>
              </div>
            </div>

            {/* Image */}
            <div ref={photoRef} className="order-last md:order-first">
              <div className="relative">
                <img
                  src={portPhoto}
                  alt="Portrait"
                  className="w-64 md:w-96 h-[350px] md:h-[500px] object-cover rounded-2xl shadow-xl"
                />
                <div className="absolute inset-0 rounded-2xl ring-1 ring-white/20" />
              </div>
            </div>
          </div>
        </div>

        {/* Career Section */}
        <CareerSection />

        {/* Scroll Divider */}
        <ScrollDivider />

        {/* Skills Section */}
        <SkillsSection />
        <ProjectsSection />
        <div className="h-[300px]" />
        {/* Footer */}
        <Footer />
      </div>
    </div>
  );
};

export default App;
