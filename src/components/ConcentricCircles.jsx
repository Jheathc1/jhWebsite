import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';

const ConcentricCircles = ({ isActive, isTransitioning, tabDirection }) => {
  const svgRef = useRef(null);
  const containerRef = useRef(null);
  const tweensRef = useRef([]);
  const pingTlRef = useRef(null);

  useEffect(() => {
    if (!isActive || !svgRef.current) return;

    const tweens = [];

    // Ring configuration: 6 concentric dashed rings with nodes
    const rings = [
      { radius: 25, nodes: 2, speed: 12, dash: '4 8', color: 'rgba(255,255,255,0.7)', nodeSize: 4 },
      { radius: 45, nodes: 3, speed: 16, dash: '6 10', color: 'rgba(192,132,252,0.6)', nodeSize: 5 },
      { radius: 65, nodes: 3, speed: 20, dash: '3 12', color: 'rgba(167,139,250,0.5)', nodeSize: 4 },
      { radius: 88, nodes: 4, speed: 25, dash: '8 14', color: 'rgba(139,92,246,0.4)', nodeSize: 5 },
      { radius: 115, nodes: 3, speed: 30, dash: '5 16', color: 'rgba(107,114,128,0.35)', nodeSize: 3 },
      { radius: 145, nodes: 4, speed: 36, dash: '10 18', color: 'rgba(107,114,128,0.25)', nodeSize: 3 },
    ];

    const SVG_CENTER = 200;

    // Animate each ring group rotation
    const ringGroups = svgRef.current.querySelectorAll('.ring-group');
    ringGroups.forEach((group, i) => {
      const direction = i % 2 === 0 ? 360 : -360;
      const tween = gsap.to(group, {
        rotation: direction,
        transformOrigin: `${SVG_CENTER}px ${SVG_CENTER}px`,
        duration: rings[i].speed,
        repeat: -1,
        ease: 'none',
      });
      tweens.push(tween);
    });

    // Node glow pulsing
    const nodes = svgRef.current.querySelectorAll('.ring-node');
    nodes.forEach((node, i) => {
      const tween = gsap.to(node, {
        opacity: 0.4 + Math.random() * 0.3,
        duration: 1.5 + Math.random(),
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        delay: Math.random() * 2,
      });
      tweens.push(tween);
    });

    // Center pulse
    const centerDot = svgRef.current.querySelector('.center-dot');
    if (centerDot) {
      const pulseTween = gsap.to(centerDot, {
        scale: 1.3,
        opacity: 0.9,
        transformOrigin: 'center',
        duration: 1.5,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
      tweens.push(pulseTween);
    }

    // Radar ping every 3s
    const pingCircle = svgRef.current.querySelector('.radar-ping');
    if (pingCircle) {
      const pingTl = gsap.timeline({ repeat: -1, repeatDelay: 2 });
      pingTl.set(pingCircle, { attr: { r: 5 }, opacity: 0.6 })
        .to(pingCircle, {
          attr: { r: 60 },
          opacity: 0,
          duration: 1.5,
          ease: 'power2.out',
        });
      tweens.push(pingTl);
      pingTlRef.current = pingTl;
    }

    tweensRef.current = tweens;

    return () => {
      tweens.forEach(t => t.kill());
    };
  }, [isActive]);

  // Tab change: reverse briefly then accelerate
  useEffect(() => {
    if (!isTransitioning || !svgRef.current) return;

    const ringGroups = svgRef.current.querySelectorAll('.ring-group');
    ringGroups.forEach((group, i) => {
      const reverseDir = i % 2 === 0 ? -60 : 60;
      gsap.to(group, {
        rotation: `+=${reverseDir}`,
        duration: 0.3,
        ease: 'power2.in',
        onComplete: () => {
          gsap.to(group, {
            rotation: `+=${-reverseDir * 3}`,
            duration: 0.8,
            ease: 'power2.out',
          });
        },
      });
    });
  }, [isTransitioning, tabDirection]);

  const SVG_CENTER = 200;
  const rings = [
    { radius: 25, nodes: 2, dash: '4 8', color: 'rgba(255,255,255,0.7)', nodeSize: 4, nodeColor: '#fff' },
    { radius: 45, nodes: 3, dash: '6 10', color: 'rgba(192,132,252,0.6)', nodeSize: 5, nodeColor: '#C084FC' },
    { radius: 65, nodes: 3, dash: '3 12', color: 'rgba(167,139,250,0.5)', nodeSize: 4, nodeColor: '#A78BFA' },
    { radius: 88, nodes: 4, dash: '8 14', color: 'rgba(139,92,246,0.4)', nodeSize: 5, nodeColor: '#8B5CF6' },
    { radius: 115, nodes: 3, dash: '5 16', color: 'rgba(107,114,128,0.35)', nodeSize: 3, nodeColor: '#6B7280' },
    { radius: 145, nodes: 4, dash: '10 18', color: 'rgba(107,114,128,0.25)', nodeSize: 3, nodeColor: '#6B7280' },
  ];

  return (
    <div className="w-full h-full flex items-center justify-center overflow-hidden" ref={containerRef}>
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
        {/* Radar ping */}
        <circle
          className="radar-ping"
          cx={SVG_CENTER}
          cy={SVG_CENTER}
          r="5"
          fill="none"
          stroke="rgba(167, 139, 250, 0.4)"
          strokeWidth="1"
          opacity="0"
        />

        {/* Rings with nodes */}
        {rings.map((ring, i) => (
          <g key={i} className="ring-group">
            <circle
              cx={SVG_CENTER}
              cy={SVG_CENTER}
              r={ring.radius}
              fill="none"
              stroke={ring.color}
              strokeWidth="1"
              strokeDasharray={ring.dash}
            />
            {Array.from({ length: ring.nodes }).map((_, j) => {
              const angle = (j / ring.nodes) * Math.PI * 2;
              const x = SVG_CENTER + ring.radius * Math.cos(angle);
              const y = SVG_CENTER + ring.radius * Math.sin(angle);
              return (
                <circle
                  key={j}
                  className="ring-node"
                  cx={x}
                  cy={y}
                  r={ring.nodeSize}
                  fill={ring.nodeColor}
                  opacity="0.7"
                  style={{ filter: 'brightness(1.3) blur(0.3px)' }}
                />
              );
            })}
          </g>
        ))}

        {/* Center dot */}
        <circle
          className="center-dot"
          cx={SVG_CENTER}
          cy={SVG_CENTER}
          r="6"
          fill="white"
          opacity="0.8"
          style={{ filter: 'brightness(1.5) blur(0.5px)' }}
        />
      </svg>
    </div>
  );
};

export default ConcentricCircles;
