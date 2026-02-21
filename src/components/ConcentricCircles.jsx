import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

const ConcentricCircles = ({ isActive, isTransitioning, tabDirection }) => {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const particlesRef = useRef([]);
  const animationRef = useRef(null);
  const timelineRef = useRef(null);
  const scrollSpeedRef = useRef(1);
  const burstActiveRef = useRef(false);

  useEffect(() => {
    if (!isActive || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const size = 400;
    canvas.width = size;
    canvas.height = size;
    const center = size / 2;

    // Color palettes
    const colors = [
      'rgba(255, 255, 255, 0.9)',
      'rgba(192, 200, 255, 0.85)',
      'rgba(147, 197, 253, 0.8)',   // blue-300
      'rgba(96, 165, 250, 0.75)',    // blue-400
      'rgba(192, 132, 252, 0.8)',    // purple-400
      'rgba(167, 139, 250, 0.75)',   // violet-400
      'rgba(139, 92, 246, 0.7)',     // violet-500
      'rgba(34, 211, 238, 0.6)',     // cyan-400
      'rgba(6, 182, 212, 0.5)',      // cyan-500
    ];

    // Orbital ring configuration
    const rings = [
      { radius: 30, count: 6, speed: 0.8, direction: 1, sizeRange: [1.5, 2.5] },
      { radius: 55, count: 10, speed: 0.6, direction: -1, sizeRange: [1, 2] },
      { radius: 80, count: 14, speed: 0.45, direction: 1, sizeRange: [1, 2.5] },
      { radius: 108, count: 18, speed: 0.35, direction: -1, sizeRange: [0.8, 2] },
      { radius: 135, count: 22, speed: 0.25, direction: 1, sizeRange: [0.8, 3] },
      { radius: 165, count: 25, speed: 0.18, direction: -1, sizeRange: [0.5, 2.5] },
    ];

    // Create particles
    const particles = [];
    rings.forEach((ring, ringIndex) => {
      for (let i = 0; i < ring.count; i++) {
        const angle = (Math.PI * 2 * i) / ring.count + Math.random() * 0.3;
        const radiusOffset = (Math.random() - 0.5) * 8;
        particles.push({
          angle,
          baseAngle: angle,
          radius: ring.radius + radiusOffset,
          baseRadius: ring.radius + radiusOffset,
          size: ring.sizeRange[0] + Math.random() * (ring.sizeRange[1] - ring.sizeRange[0]),
          speed: ring.speed * (0.8 + Math.random() * 0.4),
          direction: ring.direction,
          color: colors[Math.floor(Math.random() * colors.length)],
          ringIndex,
          opacity: 0.4 + Math.random() * 0.6,
          glowSize: 2 + Math.random() * 4,
          phase: Math.random() * Math.PI * 2,
        });
      }
    });
    particlesRef.current = particles;

    // Center star state
    const centerStar = { scale: 1, glowOpacity: 0.6 };

    // Center star pulsing animation
    const starTl = gsap.timeline({ repeat: -1, yoyo: true });
    starTl.to(centerStar, {
      scale: 1.3,
      glowOpacity: 0.9,
      duration: 2,
      ease: 'sine.inOut',
    });

    // ScrollTrigger for speed enhancement
    const st = ScrollTrigger.create({
      trigger: containerRef.current,
      start: 'top bottom',
      end: 'bottom top',
      onUpdate: (self) => {
        scrollSpeedRef.current = 1 + self.progress * 2;
      },
    });

    // Animation loop
    let lastTime = performance.now();
    const animate = (currentTime) => {
      const delta = (currentTime - lastTime) / 1000;
      lastTime = currentTime;

      ctx.clearRect(0, 0, size, size);

      // Draw subtle ring guides
      rings.forEach((ring) => {
        ctx.beginPath();
        ctx.arc(center, center, ring.radius, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(139, 92, 246, 0.04)';
        ctx.lineWidth = 0.5;
        ctx.stroke();
      });

      // Draw center star
      const starRadius = 6 * centerStar.scale;
      const starGlow = ctx.createRadialGradient(center, center, 0, center, center, starRadius * 5);
      starGlow.addColorStop(0, `rgba(255, 255, 255, ${centerStar.glowOpacity})`);
      starGlow.addColorStop(0.2, `rgba(192, 132, 252, ${centerStar.glowOpacity * 0.6})`);
      starGlow.addColorStop(0.5, `rgba(96, 165, 250, ${centerStar.glowOpacity * 0.2})`);
      starGlow.addColorStop(1, 'rgba(96, 165, 250, 0)');

      ctx.beginPath();
      ctx.arc(center, center, starRadius * 5, 0, Math.PI * 2);
      ctx.fillStyle = starGlow;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(center, center, starRadius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${0.8 + centerStar.glowOpacity * 0.2})`;
      ctx.fill();

      // Update and draw particles
      const scrollMult = scrollSpeedRef.current;
      particles.forEach((p) => {
        if (!burstActiveRef.current) {
          p.angle += p.speed * p.direction * delta * scrollMult;
        }

        // Soft oscillation for organic feel
        const wobble = Math.sin(currentTime * 0.001 + p.phase) * 3;
        const currentRadius = p.radius + wobble;

        const x = center + Math.cos(p.angle) * currentRadius;
        const y = center + Math.sin(p.angle) * currentRadius;

        // Glow
        const glow = ctx.createRadialGradient(x, y, 0, x, y, p.glowSize);
        glow.addColorStop(0, p.color);
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.beginPath();
        ctx.arc(x, y, p.glowSize, 0, Math.PI * 2);
        ctx.fillStyle = glow;
        ctx.fill();

        // Core particle
        ctx.beginPath();
        ctx.arc(x, y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.opacity;
        ctx.fill();
        ctx.globalAlpha = 1;
      });

      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);

    timelineRef.current = starTl;

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      starTl.kill();
      st.kill();
    };
  }, [isActive]);

  // Burst effect on tab change
  useEffect(() => {
    if (!isTransitioning || !particlesRef.current.length) return;

    burstActiveRef.current = true;
    const particles = particlesRef.current;

    // Scatter particles outward
    particles.forEach((p) => {
      const burstRadius = p.baseRadius + 40 + Math.random() * 30;
      gsap.to(p, {
        radius: burstRadius,
        duration: 0.4,
        ease: 'power2.out',
        onComplete: () => {
          // Reform back into orbit
          gsap.to(p, {
            radius: p.baseRadius,
            duration: 0.6,
            ease: 'elastic.out(1, 0.5)',
            onComplete: () => {
              burstActiveRef.current = false;
            },
          });
        },
      });
    });

    // Spin acceleration during burst
    const spinDirection = tabDirection === 'career' ? 1 : -1;
    particles.forEach((p) => {
      gsap.to(p, {
        angle: p.angle + spinDirection * Math.PI * 0.5,
        duration: 1,
        ease: 'power2.inOut',
      });
    });
  }, [isTransitioning, tabDirection]);

  return (
    <div
      className="w-full h-full flex items-center justify-center overflow-hidden"
      ref={containerRef}
    >
      <canvas
        ref={canvasRef}
        style={{
          width: '100%',
          height: '100%',
          maxWidth: '400px',
          maxHeight: '400px',
          aspectRatio: '1/1',
        }}
      />
    </div>
  );
};

export default ConcentricCircles;
