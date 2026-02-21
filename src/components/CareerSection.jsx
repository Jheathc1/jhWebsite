import React, { useState, useCallback, useEffect, useRef, memo } from 'react';
import ConcentricCircles from './ConcentricCircles';

const MemoizedConcentricCircles = memo(ConcentricCircles);

const TabButton = ({ isActive, onClick, children }) => (
  <button
    onClick={onClick}
    className={`relative px-3 sm:px-6 py-2 sm:py-3 text-base sm:text-lg font-semibold rounded-t-lg transition-all duration-300
      ${isActive
        ? 'text-white bg-gray-800 border-t border-l border-r border-purple-500/20'
        : 'text-gray-400 hover:text-white bg-gray-800/50 hover:bg-gray-800/100'}`}
  >
    {children}
    {isActive && (
      <div className="absolute bottom-0 left-0 w-full h-0.5 bg-gradient-to-r from-purple-500 to-blue-500" />
    )}
  </button>
);

// Animated text block that fades up when active
const AnimatedBlock = ({ children, isActive, delay = 0 }) => {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (isActive) {
      el.style.opacity = '0';
      el.style.transform = 'translateY(16px)';
      const timeout = setTimeout(() => {
        el.style.transition = 'opacity 0.6s ease-out, transform 0.6s ease-out';
        el.style.opacity = '1';
        el.style.transform = 'translateY(0)';
      }, delay);
      return () => clearTimeout(timeout);
    } else {
      el.style.transition = 'none';
      el.style.opacity = '0';
      el.style.transform = 'translateY(16px)';
    }
  }, [isActive, delay]);

  return <div ref={ref} style={{ opacity: 0, transform: 'translateY(16px)' }}>{children}</div>;
};

const CareerSection = () => {
  const [activeTab, setActiveTab] = useState('education');
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [tabDirection, setTabDirection] = useState('education');

  const handleTabChange = useCallback((tab) => {
    if (tab === activeTab || isTransitioning) return;
    setIsTransitioning(true);
    setTabDirection(tab);
    setActiveTab(tab);
    setTimeout(() => setIsTransitioning(false), 500);
  }, [activeTab, isTransitioning]);

  return (
    <div className="w-full py-12 sm:py-24">
      <div className="w-full relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          {/* Tabs */}
          <div className="flex gap-1 sm:gap-2 mb-[-1px] relative z-10 ml-2 sm:ml-4">
            <TabButton
              isActive={activeTab === 'education'}
              onClick={() => handleTabChange('education')}
            >
              Education
            </TabButton>
            <TabButton
              isActive={activeTab === 'career'}
              onClick={() => handleTabChange('career')}
            >
              Career
            </TabButton>
          </div>

          {/* Content Container */}
          <div
            className="relative rounded-xl bg-gray-800 p-4 sm:p-8 min-h-[400px] overflow-hidden
              border border-purple-500/20 transition-all duration-500"
            style={{
              boxShadow: '0 0 20px rgba(168, 85, 247, 0.15)',
            }}
          >
            {/* Background Decoration */}
            <div className="hidden xl:block absolute right-8 w-64 h-64 top-1/2 -translate-y-1/2 overflow-hidden">
              <MemoizedConcentricCircles
                isActive={true}
                isTransitioning={isTransitioning}
                tabDirection={tabDirection}
              />
            </div>

            {/* Education Content */}
            <div
              className={`transition-all duration-500 absolute inset-4 sm:inset-8
                ${activeTab === 'education'
                  ? 'opacity-100 translate-x-0'
                  : 'opacity-0 -translate-x-8 pointer-events-none'}`}
            >
              <div className="space-y-4 sm:space-y-8 max-w-3xl relative z-10">
                <div className="border-l-2 border-purple-500 pl-4">
                  <AnimatedBlock isActive={activeTab === 'education'} delay={100}>
                    <h3 className="text-base lg:text-xl font-semibold text-white">
                      Arizona State University
                    </h3>
                  </AnimatedBlock>
                  <AnimatedBlock isActive={activeTab === 'education'} delay={200}>
                    <p className="text-sm lg:text-base text-gray-400">
                      Bachelor of Science in Software Engineering
                    </p>
                  </AnimatedBlock>
                  <AnimatedBlock isActive={activeTab === 'education'} delay={300}>
                    <p className="text-sm sm:text-base text-gray-500">
                      2020 - 2025
                    </p>
                  </AnimatedBlock>
                  <AnimatedBlock isActive={activeTab === 'education'} delay={400}>
                    <p className="text-sm sm:text-base text-gray-400 mt-2">
                      GPA (Current): 4.0
                    </p>
                  </AnimatedBlock>
                  <AnimatedBlock isActive={activeTab === 'education'} delay={500}>
                    <p className="text-sm sm:text-base text-gray-400 mt-2">
                      Core coursework: Data Structures & Algorithms, Object-Oriented Programming, Software Design & Architecture, Web Development, Database Systems, Operating Systems, and Computer Networks.
                    </p>
                  </AnimatedBlock>
                  <AnimatedBlock isActive={activeTab === 'education'} delay={650}>
                    <p className="text-sm sm:text-base text-gray-400 mt-2">
                      Specialized courses: Cloud Computing, Agile Methodologies, Software Testing & Quality Assurance, Mobile App Development, Software Security and Machine Learning.
                    </p>
                  </AnimatedBlock>
                </div>
              </div>
            </div>

            {/* Career Content */}
            <div
              className={`transition-all duration-500 absolute inset-4 sm:inset-8
                ${activeTab === 'career'
                  ? 'opacity-100 translate-x-0'
                  : 'opacity-0 translate-x-8 pointer-events-none'}`}
            >
              <div className="space-y-4 sm:space-y-8 max-w-3xl relative z-10">
                <div className="border-l-2 border-blue-500 pl-4">
                  <AnimatedBlock isActive={activeTab === 'career'} delay={100}>
                    <h3 className="text-lg sm:text-xl font-semibold text-white">
                      Network Operations Technician
                    </h3>
                  </AnimatedBlock>
                  <AnimatedBlock isActive={activeTab === 'career'} delay={200}>
                    <p className="text-sm sm:text-base text-gray-400">
                      Cox Communications
                    </p>
                  </AnimatedBlock>
                  <AnimatedBlock isActive={activeTab === 'career'} delay={300}>
                    <p className="text-sm sm:text-base text-gray-500">
                      2021 - Present
                    </p>
                  </AnimatedBlock>
                  <AnimatedBlock isActive={activeTab === 'career'} delay={400}>
                    <p className="text-sm sm:text-base text-gray-400 mt-2">
                      Leveraged network monitoring tools and technical expertise to redesign infrastructure and diagnose signal issues across RF and optical systems.
                    </p>
                  </AnimatedBlock>
                </div>

                <div className="border-l-2 border-blue-500 pl-4">
                  <AnimatedBlock isActive={activeTab === 'career'} delay={550}>
                    <h3 className="text-lg sm:text-xl font-semibold text-white">
                      Core Technology Technician
                    </h3>
                  </AnimatedBlock>
                  <AnimatedBlock isActive={activeTab === 'career'} delay={650}>
                    <p className="text-sm sm:text-base text-gray-400">
                      Cox Communications
                    </p>
                  </AnimatedBlock>
                  <AnimatedBlock isActive={activeTab === 'career'} delay={750}>
                    <p className="text-sm sm:text-base text-gray-500">
                      2012 - 2021
                    </p>
                  </AnimatedBlock>
                  <AnimatedBlock isActive={activeTab === 'career'} delay={850}>
                    <p className="text-sm sm:text-base text-gray-400 mt-2">
                      Installed and maintained residential broadband services while providing expert troubleshooting support and mentoring new technicians.
                    </p>
                  </AnimatedBlock>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default memo(CareerSection);
