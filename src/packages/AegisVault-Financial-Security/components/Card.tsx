
import React, { ReactNode } from 'react';

interface CardProps {
  title: string;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}

const Card: React.FC<CardProps> = ({ title, icon, children, className = "" }) => {
  return (
    <div className={`glass rounded-xl p-6 shadow-lg transition-all hover:border-cyan-500/30 ${className}`}>
      <div className="flex items-center gap-3 mb-4">
        {icon && <div className="p-2 bg-slate-800 rounded-lg text-cyan-400">{icon}</div>}
        <h3 className="text-lg font-bold text-slate-100 tracking-tight">{title}</h3>
      </div>
      <div className="text-slate-300">
        {children}
      </div>
    </div>
  );
};

export default Card;
