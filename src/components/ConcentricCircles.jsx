import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';

const ConcentricCircles = ({ isActive, isTransitioning, tabDirection }) => {
  const svgRef = useRef(null);
  const containerRef = useRef(null);
  const mainTlRef = useRef(null);
  const satelliteTlRef = useRef(null);

  useEffect(() => {
    if (!isActive || !svgRef.current) return;

    // Blob path shapes - organic forms
    const blobPaths = [
      'M200,120 C240,120 280,150 280,200 C280,250 240,280 200,280 C160,280 120,250 120,200 C120,150 160,120 200,120Z',
      'M200,115 C250,125 290,160 285,210 C280,260 245,285 195,285 C145,285 115,255 115,205 C115,155 150,105 200,115Z',
      'M200,118 C245,110 285,148 288,198 C291,248 260,288 210,288 C160,288 118,258 112,208 C106,158 155,126 200,118Z',
      'M200,122 C238,115 278,155 282,205 C286,255 252,282 202,285 C152,288 122,252 118,202 C114,152 162,129 200,122Z',
      'M200,116 C248,122 282,158 278,208 C274,258 238,286 188,282 C138,278 112,248 116,198 C120,148 152,110 200,116Z',
    ];

    // Satellite blob paths (smaller, simpler)
    const satellitePaths = [
      'M0,0 C5,-8 15,-8 20,0 C25,8 15,16 10,16 C5,16 -5,8 0,0Z',
      'M0,0 C8,-6 18,-4 20,2 C22,8 14,18 8,16 C2,14 -8,6 0,0Z',
      'M0,0 C6,-7 16,-7 20,1 C24,9 12,17 6,15 C0,13 -6,7 0,0Z',
    ];

    const svg = svgRef.current;

    // Main blob GSAP morphing timeline
    const mainBlob = svg.querySelector('.main-blob');
    const mainTl = gsap.timeline({ repeat: -1, yoyo: true });

    blobPaths.forEach((path, i) => {
      if (i === 0) return;
      mainTl.to(mainBlob, {
        attr: { d: path },
        duration: 3,
        ease: 'sine.inOut',
      });
    });

    // Breathing scale
    const breatheTl = gsap.timeline({ repeat: -1, yoyo: true });
    breatheTl.to(mainBlob, {
      attr: { transform: 'scale(1.05)' },
      transformOrigin: '200px 200px',
      duration: 4,
      ease: 'sine.inOut',
    });

    // Satellite orbit animations
    const satellites = svg.querySelectorAll('.satellite');
    const satTweens = [];
    satellites.forEach((sat, i) => {
      const radius = 130 + i * 20;
      const speed = 8 + i * 4;
      const startAngle = (i * 120) * (Math.PI / 180);

      const anim = gsap.to({}, {
        duration: speed,
        repeat: -1,
        ease: 'none',
        onUpdate: function () {
          const angle = startAngle + this.progress() * Math.PI * 2;
          const x = 200 + radius * Math.cos(angle);
          const y = 200 + radius * Math.sin(angle);
          sat.setAttribute('transform', `translate(${x - 10}, ${y - 8})`);
        },
      });
      satTweens.push(anim);

      // Morph satellite shapes
      const satPath = sat.querySelector('path');
      if (satPath) {
        const satMorphTl = gsap.timeline({ repeat: -1, yoyo: true });
        satellitePaths.forEach((p, j) => {
          if (j === 0) return;
          satMorphTl.to(satPath, {
            attr: { d: p },
            duration: 2,
            ease: 'sine.inOut',
          });
        });
        satTweens.push(satMorphTl);
      }
    });

    mainTlRef.current = mainTl;
    satelliteTlRef.current = satTweens;

    return () => {
      mainTl.kill();
      breatheTl.kill();
      satTweens.forEach(t => t.kill());
    };
  }, [isActive]);

  // Tab change: contract then expand
  useEffect(() => {
    if (!isTransitioning || !svgRef.current) return;

    const mainBlob = svgRef.current.querySelector('.main-blob');
    if (!mainBlob) return;

    gsap.to(mainBlob, {
      attr: { transform: 'scale(0.7)' },
      transformOrigin: '200px 200px',
      duration: 0.3,
      ease: 'power2.in',
      onComplete: () => {
        gsap.to(mainBlob, {
          attr: { transform: 'scale(1.05)' },
          transformOrigin: '200px 200px',
          duration: 0.6,
          ease: 'elastic.out(1, 0.4)',
        });
      },
    });
  }, [isTransitioning, tabDirection]);

  return (
    <div
      className="w-full h-full flex items-center justify-center overflow-hidden"
      ref={containerRef}
    >
      <svg
        ref={svgRef}
        viewBox="0 0 400 400"
        style={{
          width: '100%',
          height: '100%',
          maxWidth: '400px',
          maxHeight: '400px',
          aspectRatio: '1/1',
        }}
      >
        <defs>
          <radialGradient id="blob-gradient" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#7C3AED" stopOpacity="0.6" />
            <stop offset="60%" stopColor="#3B82F6" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.1" />
          </radialGradient>
          <radialGradient id="sat-gradient" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#A78BFA" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.2" />
          </radialGradient>
          <filter id="blob-blur">
            <feGaussianBlur stdDeviation="3" />
          </filter>
          <filter id="sat-blur">
            <feGaussianBlur stdDeviation="1.5" />
          </filter>
        </defs>

        {/* Main morphing blob */}
        <path
          className="main-blob"
          d="M200,120 C240,120 280,150 280,200 C280,250 240,280 200,280 C160,280 120,250 120,200 C120,150 160,120 200,120Z"
          fill="url(#blob-gradient)"
          filter="url(#blob-blur)"
        />

        {/* Satellite blobs */}
        {[0, 1, 2].map((i) => (
          <g key={i} className="satellite">
            <path
              d="M0,0 C5,-8 15,-8 20,0 C25,8 15,16 10,16 C5,16 -5,8 0,0Z"
              fill="url(#sat-gradient)"
              filter="url(#sat-blur)"
            />
          </g>
        ))}
      </svg>
    </div>
  );
};

export default ConcentricCircles;
