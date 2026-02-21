import React from 'react';
import { GitHub, Linkedin, Mail } from 'react-feather';
import { ArrowUp } from 'lucide-react';

const Footer = ({ onOpenPDF }) => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div
      className="w-full bg-gray-800/80 backdrop-blur-sm relative"
      style={{
        boxShadow: '0 -2px 20px rgba(168, 85, 247, 0.15)',
      }}
    >
      {/* Animated gradient top border */}
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-purple-500/40 to-transparent" />

      <div className="max-w-4xl mx-auto px-6 py-8 flex flex-col items-center">
        {/* Back to top */}
        <button
          onClick={scrollToTop}
          className="mb-6 p-2 rounded-full bg-purple-500/20 hover:bg-purple-500/30 hover:scale-110 hover:-translate-y-1 transition-all duration-300"
        >
          <ArrowUp className="w-5 h-5 text-purple-400" />
        </button>

        {/* Social Links */}
        <div className="flex gap-6 mb-6">
          <a
            href="https://www.linkedin.com/in/jacob-heathcoat-3b1627343/"
            target="_blank"
            rel="noopener noreferrer"
            className="p-3 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 hover:scale-110 transition-all duration-300"
          >
            <Linkedin className="w-5 h-5 text-purple-400" />
          </a>
          <a
            href="https://github.com/Jheathc1"
            target="_blank"
            rel="noopener noreferrer"
            className="p-3 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 hover:scale-110 transition-all duration-300"
          >
            <GitHub className="w-5 h-5 text-purple-400" />
          </a>
          <a
            href="mailto:jh.heathcoat@gmail.com"
            className="p-3 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 hover:scale-110 transition-all duration-300"
          >
            <Mail className="w-5 h-5 text-purple-400" />
          </a>
        </div>

        <div className="relative">
          <h3 className="text-lg font-medium bg-white bg-clip-text text-transparent">
            Created by Jacob Heathcoat
          </h3>
        </div>
      </div>
    </div>
  );
};

export default Footer;
