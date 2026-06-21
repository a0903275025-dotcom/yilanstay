import React from 'react';

interface ShimmerButtonProps {
  text: string;
  colors: string;
  onClick?: () => void;
  icon?: React.ReactNode;
}

const ShimmerButton: React.FC<ShimmerButtonProps> = ({ text, colors, onClick, icon }) => (
  <button 
    onClick={onClick}
    className={`
      relative overflow-hidden px-6 py-3 rounded-2xl text-lg font-bold text-white
      transition-all duration-500 transform hover:scale-105 active:scale-95
      bg-gradient-to-r ${colors} bg-[length:200%_auto]
      animate-gradient-flow shadow-[0_10px_30px_-5px_rgba(0,0,0,0.3)]
      flex items-center justify-center gap-2 border border-white/20 backdrop-blur-md
    `}
  >
    {icon}
    {text}
  </button>
);

export default ShimmerButton;
