import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';

const AnimatedText = ({ text, isActive, delay = 0 }) => {
  const containerRef = useRef(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const chars = el.querySelectorAll('.anim-char');

    if (isActive) {
      gsap.set(chars, { opacity: 0, y: 10 });
      const tween = gsap.to(chars, {
        opacity: 1,
        y: 0,
        duration: 0.03,
        stagger: 0.02,
        delay: delay / 1000,
        ease: 'power2.out',
      });
      return () => tween.kill();
    } else {
      gsap.set(chars, { opacity: 0, y: 10 });
    }
  }, [isActive, delay, text]);

  return (
    <span ref={containerRef} className="inline">
      {text.split('').map((char, i) => (
        <span
          key={`${i}-${char}`}
          className="anim-char inline-block"
          style={{ opacity: 0, whiteSpace: char === ' ' ? 'pre' : 'normal' }}
        >
          {char === ' ' ? '\u00A0' : char}
        </span>
      ))}
    </span>
  );
};

export default AnimatedText;
