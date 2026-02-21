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

gsap.registerPlugin(ScrollTrigger);

// Scroll-triggered vertical connection line
const ConnectionLine = () => {
  const lineRef = useRef(null);
  const dotRef = useRef(null);

  useEffect(() => {
    if (!lineRef.current) return;

    gsap.set(lineRef.current, { scaleY: 0 });
    gsap.set(dotRef.current, { opacity: 0, scale: 0 });

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: lineRef.current.parentElement,
        start: 'top 80%',
        end: 'bottom 60%',
        scrub: 0.5,
      },
    });

    tl.to(lineRef.current, { scaleY: 1, duration: 0.7, ease: 'none' })
      .to(dotRef.current, { opacity: 1, scale: 1, duration: 0.3 }, '-=0.1');

    return () => tl.kill();
  }, []);

  return (
    <div className="flex flex-col items-center py-4 h-24">
      <div
        ref={lineRef}
        className="w-[1px] flex-1"
        style={{
          background: 'linear-gradient(to bottom, rgba(147, 51, 234, 0.4), rgba(96, 165, 250, 0.4))',
          transformOrigin: 'top',
        }}
      />
      <div
        ref={dotRef}
        className="w-2 h-2 rounded-full mt-1"
        style={{
          background: 'rgba(167, 139, 250, 0.8)',
          boxShadow: '0 0 8px rgba(167, 139, 250, 0.5)',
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

    // Dramatic split-screen entrance
    const tl = gsap.timeline({ delay: 0.2 });

    // Photo slides from left with slight rotation
    if (photoRef.current) {
      gsap.set(photoRef.current, { opacity: 0, x: -80, rotation: -3 });
      tl.to(photoRef.current, {
        opacity: 1,
        x: 0,
        rotation: 0,
        duration: 1.2,
        ease: 'power3.out',
      }, 0);
    }

    // Text lines stagger in from right with different easing
    if (textContentRef.current) {
      const lines = textContentRef.current.querySelectorAll('.hero-text-line');
      lines.forEach((line, i) => {
        gsap.set(line, { opacity: 0, x: 60 });
        tl.to(line, {
          opacity: 1,
          x: 0,
          duration: 0.9,
          ease: i === 0 ? 'power2.out' : i === 1 ? 'power3.out' : 'back.out(1.2)',
        }, 0.2 + i * 0.15);
      });

      // Social links stagger
      const links = textContentRef.current.querySelectorAll('.social-link');
      gsap.set(links, { opacity: 0, y: 20 });
      tl.to(links, {
        opacity: 1,
        y: 0,
        duration: 0.5,
        stagger: 0.1,
        ease: 'power2.out',
      }, 0.7);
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
        gsap.to(gradientText, {
          "--gradient-angle": `${Math.atan2(y - 50, x - 50) * (180 / Math.PI)}deg`,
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

  // Orb animation with orbiting dot
  useEffect(() => {
    if (!orbGlowRef.current || !orbInnerRef.current) return;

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

    // Orbiting dot around the orb
    const orbitDot = orbGlowRef.current.parentElement?.querySelector('.orbit-dot');
    let orbitTween;
    if (orbitDot && isOrbActive) {
      orbitTween = gsap.to({}, {
        duration: 3,
        repeat: -1,
        ease: 'none',
        onUpdate: function () {
          const angle = this.progress() * Math.PI * 2;
          const radius = 22;
          const x = Math.cos(angle) * radius;
          const y = Math.sin(angle) * radius;
          orbitDot.style.transform = `translate(${x}px, ${y}px)`;
          orbitDot.style.opacity = '1';
        },
      });
    } else if (orbitDot) {
      orbitDot.style.opacity = '0';
    }

    return () => {
      if (orbitTween) orbitTween.kill();
    };
  }, [isOrbActive]);

  return (
    <div className="min-h-screen w-full relative bg-gray-900 text-white overflow-x-hidden">
      <PDFViewer
        isOpen={isPDFOpen}
        onClose={() => setIsPDFOpen(false)}
        pdfUrl={resumePDF}
      />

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
                      {/* Orbiting dot */}
                      <div
                        className="orbit-dot absolute w-1.5 h-1.5 rounded-full bg-purple-400 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
                        style={{ opacity: 0, boxShadow: '0 0 4px rgba(192, 132, 252, 0.8)' }}
                      />
                    </div>
                  </button>
                </h1>
                <p className="hero-text-line text-2xl md:text-3xl text-white font-medium mt-6">
                  Full-Stack Developer
                </p>
              </div>

              {/* Social Links */}
              <div className="flex justify-center md:justify-start gap-6 pt-8 relative z-10">
                <a
                  href="https://www.linkedin.com/in/jacob-heathcoat-3b1627343/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-link p-3 rounded-lg backdrop-blur-sm bg-gray-800/80 hover:bg-gray-700/80 hover:scale-110 transition-all duration-300"
                >
                  <Linkedin className="w-6 h-6" />
                </a>
                <a
                  href="https://github.com/Jheathc1"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-link p-3 rounded-lg backdrop-blur-sm bg-gray-800/80 hover:bg-gray-700/80 hover:scale-110 transition-all duration-300"
                >
                  <GitHub className="w-6 h-6" />
                </a>
                <a
                  href="mailto:jh.heathcoat@gmail.com"
                  className="social-link p-3 rounded-lg backdrop-blur-sm bg-gray-800/80 hover:bg-gray-700/80 hover:scale-110 transition-all duration-300"
                >
                  <Mail className="w-6 h-6" />
                </a>
                <button
                  onClick={() => setIsPDFOpen(true)}
                  className="social-link p-3 rounded-lg backdrop-blur-sm bg-gray-800/80 hover:bg-gray-700/80 hover:scale-110 transition-all duration-300"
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

        {/* Connection Line */}
        <ConnectionLine />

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
