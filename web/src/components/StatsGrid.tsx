'use client';

import { AlertTriangle, Info, CheckCircle, Percent } from 'lucide-react';
import React from 'react';

interface StatItemProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  colorClass: string;
}

const StatItem = ({ label, value, icon, colorClass }: StatItemProps) => (
  <div className="bg-surface-container-low p-6 flex flex-col justify-between h-32">
    <span className={`font-label text-[10px] uppercase tracking-widest ${colorClass} mb-4 flex items-center`}>
      {icon} <span className="ml-2">{label}</span>
    </span>
    <span className="font-headline text-4xl font-black text-on-surface">{value}</span>
  </div>
);

export function StatsGrid({ 
  critical, 
  warnings, 
  passed, 
  coverage 
}: { 
  critical: number; 
  warnings: number; 
  passed: number; 
  coverage: number 
}) {
  return (
    <div className="grid grid-cols-2 gap-px bg-outline-variant mt-auto">
      <StatItem 
        label="Critical" 
        value={critical} 
        icon={<AlertTriangle className="w-4 h-4" />} 
        colorClass="text-error" 
      />
      <StatItem 
        label="Warnings" 
        value={warnings} 
        icon={<Info className="w-4 h-4" />} 
        colorClass="text-primary" 
      />
      <StatItem 
        label="Passed" 
        value={passed.toLocaleString()} 
        icon={<CheckCircle className="w-4 h-4" />} 
        colorClass="text-secondary" 
      />
      <StatItem 
        label="Coverage" 
        value={coverage} 
        icon={<Percent className="w-4 h-4" />} 
        colorClass="text-secondary" 
      />
    </div>
  );
}
