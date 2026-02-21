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

// Drifting gradient orbs background (Apple-style)
const GradientOrbs = () => {
  const orb1Ref = useRef(null);
  const orb2Ref = useRef(null);
  const orb3Ref = useRef(null);

  useEffect(() => {
    const orbs = [orb1Ref.current, orb2Ref.current, orb3Ref.current];
    const tweens = [];

    orbs.forEach((orb, i) => {
      const xRange = 200 + i * 80;
      const yRange = 150 + i * 60;

      const tween = gsap.to(orb, {
        x: `+=${(Math.random() - 0.5) * xRange}`,
        y: `+=${(Math.random() - 0.5) * yRange}`,
        duration: 12 + i * 5,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
      tweens.push(tween);
    });

    return () => tweens.forEach(t => t.kill());
  }, []);

  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
      <div
        ref={orb1Ref}
        className="absolute rounded-full"
        style={{
          width: '600px',
          height: '600px',
          top: '-10%',
          left: '10%',
          background: 'radial-gradient(circle, rgba(147, 51, 234, 0.15) 0%, transparent 70%)',
          filter: 'blur(60px)',
        }}
      />
      <div
        ref={orb2Ref}
        className="absolute rounded-full"
        style={{
          width: '500px',
          height: '500px',
          top: '40%',
          right: '-5%',
          background: 'radial-gradient(circle, rgba(59, 130, 246, 0.12) 0%, transparent 70%)',
          filter: 'blur(60px)',
        }}
      />
      <div
        ref={orb3Ref}
        className="absolute rounded-full"
        style={{
          width: '450px',
          height: '450px',
          bottom: '-5%',
          left: '30%',
          background: 'radial-gradient(circle, rgba(236, 72, 153, 0.1) 0%, transparent 70%)',
          filter: 'blur(60px)',
        }}
      />
    </div>
  );
};

// Elegant section divider
const SectionDivider = () => (
  <div className="w-full flex justify-center py-12">
    <div
      className="w-full max-w-xl h-[1px]"
      style={{
        background: 'linear-gradient(90deg, transparent, rgba(147, 51, 234, 0.3), rgba(59, 130, 246, 0.3), rgba(147, 51, 234, 0.3), transparent)',
      }}
    />
  </div>
);

const App = () => {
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
    const gradientText = gradientTextRef.current;

    // Blur-to-clear entrance
    const tl = gsap.timeline({ delay: 0.1 });

    if (contentRef.current) {
      gsap.set(contentRef.current, { filter: 'blur(12px)', opacity: 0 });
      tl.to(contentRef.current, {
        filter: 'blur(0px)',
        opacity: 1,
        duration: 1.2,
        ease: 'power2.out',
      }, 0);
    }

    // Photo entrance
    if (photoRef.current) {
      gsap.set(photoRef.current, { opacity: 0, y: 30 });
      tl.to(photoRef.current, {
        opacity: 1,
        y: 0,
        duration: 1,
        ease: 'power3.out',
      }, 0.3);
    }

    // Text content entrance
    if (textContentRef.current) {
      const lines = textContentRef.current.querySelectorAll('.hero-text-line');
      gsap.set(lines, { opacity: 0, y: 20 });
      tl.to(lines, {
        opacity: 1,
        y: 0,
        duration: 0.8,
        stagger: 0.12,
        ease: 'power2.out',
      }, 0.4);
    }

    // Social links slide up
    if (socialLinksRef.current) {
      const links = socialLinksRef.current.querySelectorAll('a, button');
      gsap.set(links, { opacity: 0, y: 16 });
      tl.to(links, {
        opacity: 1,
        y: 0,
        duration: 0.5,
        stagger: 0.08,
        ease: 'power2.out',
      }, 0.7);
    }

    // Gradient text mouse tracking
    const handleMouseMove = (e) => {
      if (gradientText) {
        const x = (e.clientX / window.innerWidth) * 100;
        const y = (e.clientY / window.innerHeight) * 100;
        const angle = Math.atan2(y - 50, x - 50) * (180 / Math.PI);
        gsap.to(gradientText, {
          "--gradient-angle": `${angle}deg`,
          duration: 0.5,
          ease: "power2.out",
        });
      }
    };

    window.addEventListener("mousemove", handleMouseMove);

    return () => {
      tl.kill();
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, []);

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
  }, [isOrbActive]);

  return (
    <div className="min-h-screen w-full relative bg-gray-900 text-white overflow-x-hidden">
      <PDFViewer
        isOpen={isPDFOpen}
        onClose={() => setIsPDFOpen(false)}
        pdfUrl={resumePDF}
      />

      <GradientOrbs />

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
                  className="p-3 rounded-lg backdrop-blur-sm bg-gray-800/80 hover:bg-gray-700/80 hover:scale-105 transition-all duration-300"
                >
                  <Linkedin className="w-6 h-6" />
                </a>
                <a
                  href="https://github.com/Jheathc1"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-3 rounded-lg backdrop-blur-sm bg-gray-800/80 hover:bg-gray-700/80 hover:scale-105 transition-all duration-300"
                >
                  <GitHub className="w-6 h-6" />
                </a>
                <a
                  href="mailto:jh.heathcoat@gmail.com"
                  className="p-3 rounded-lg backdrop-blur-sm bg-gray-800/80 hover:bg-gray-700/80 hover:scale-105 transition-all duration-300"
                >
                  <Mail className="w-6 h-6" />
                </a>
                <button
                  onClick={() => setIsPDFOpen(true)}
                  className="p-3 rounded-lg backdrop-blur-sm bg-gray-800/80 hover:bg-gray-700/80 hover:scale-105 transition-all duration-300"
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

        {/* Section Divider */}
        <SectionDivider />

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
