import React from 'react';
import { GitHub, Linkedin, Mail } from 'react-feather';

const Footer = ({ onOpenPDF }) => {
  return (
    <div className="w-full relative">
      {/* Thin gradient line */}
      <div
        className="w-full h-[1px]"
        style={{
          background: 'linear-gradient(90deg, transparent, rgba(147, 51, 234, 0.3), rgba(59, 130, 246, 0.3), rgba(147, 51, 234, 0.3), transparent)',
        }}
      />

      <div className="max-w-4xl mx-auto px-6 py-10 flex flex-col items-center">
        {/* Social Links */}
        <div className="flex gap-6 mb-6">
          <a
            href="https://www.linkedin.com/in/jacob-heathcoat-3b1627343/"
            target="_blank"
            rel="noopener noreferrer"
            className="p-3 rounded-lg bg-gray-800/60 hover:bg-purple-500/20 hover:-translate-y-1 transition-all duration-300"
          >
            <Linkedin className="w-5 h-5 text-gray-400 hover:text-purple-400 transition-colors duration-300" />
          </a>
          <a
            href="https://github.com/Jheathc1"
            target="_blank"
            rel="noopener noreferrer"
            className="p-3 rounded-lg bg-gray-800/60 hover:bg-purple-500/20 hover:-translate-y-1 transition-all duration-300"
          >
            <GitHub className="w-5 h-5 text-gray-400 hover:text-purple-400 transition-colors duration-300" />
          </a>
          <a
            href="mailto:jh.heathcoat@gmail.com"
            className="p-3 rounded-lg bg-gray-800/60 hover:bg-purple-500/20 hover:-translate-y-1 transition-all duration-300"
          >
            <Mail className="w-5 h-5 text-gray-400 hover:text-purple-400 transition-colors duration-300" />
          </a>
        </div>

        <p className="text-sm text-gray-500">
          Created by Jacob Heathcoat
        </p>
      </div>
    </div>
  );
};

export default Footer;
