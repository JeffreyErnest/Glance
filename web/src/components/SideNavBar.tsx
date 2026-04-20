'use client';

import { LucideIcon, LayoutDashboard, Accessibility, Code, History, Settings } from 'lucide-react';
import React from 'react';

export type ViewId = 'overview' | 'audits' | 'inspector' | 'logs' | 'settings';

interface NavItemProps {
  icon: LucideIcon;
  label: string;
  viewId: ViewId;
  activeView: ViewId;
  onNavigate: (view: ViewId) => void;
}

const NavItem = ({ icon: Icon, label, viewId, activeView, onNavigate }: NavItemProps) => {
  const active = viewId === activeView;
  return (
    <li>
      <button
        onClick={() => onNavigate(viewId)}
        className={`w-full flex items-center px-6 py-3 transition-all duration-150 ease-in-out text-left ${
          active
            ? 'bg-surface-container-low text-primary border-r-2 border-primary-container font-medium'
            : 'text-secondary hover:bg-surface-container-low hover:text-on-surface'
        }`}
      >
        <Icon className="w-4 h-4 mr-4" strokeWidth={1.5} />
        <span className="font-label text-sm tracking-wide">{label}</span>
      </button>
    </li>
  );
};

interface SideNavBarProps {
  activeView: ViewId;
  onNavigate: (view: ViewId) => void;
  onRunAudit: () => void;
}

export function SideNavBar({ activeView, onNavigate, onRunAudit }: SideNavBarProps) {
  return (
    <nav className="hidden md:flex flex-col h-screen border-r border-outline-variant w-64 bg-surface py-8 sticky top-0 shrink-0 z-40">
      <div className="px-6 mb-12">
        <h1 className="font-headline text-2xl italic font-bold text-primary mb-2">Glance</h1>
        <p className="font-label text-[10px] tracking-widest text-secondary uppercase">V2.4.0 High-Contrast</p>
      </div>

      <div className="flex-1 overflow-y-auto">
        <ul className="space-y-1">
          <NavItem icon={LayoutDashboard} label="Overview" viewId="overview" activeView={activeView} onNavigate={onNavigate} />
          <NavItem icon={Accessibility} label="Accessibility Audits" viewId="audits" activeView={activeView} onNavigate={onNavigate} />
          <NavItem icon={Code} label="Code Inspector" viewId="inspector" activeView={activeView} onNavigate={onNavigate} />
          <NavItem icon={History} label="Remediation Logs" viewId="logs" activeView={activeView} onNavigate={onNavigate} />
          <NavItem icon={Settings} label="Settings" viewId="settings" activeView={activeView} onNavigate={onNavigate} />
        </ul>
      </div>

      <div className="px-6 mt-auto pt-8 border-t border-outline-variant">
        <button
          onClick={onRunAudit}
          className="w-full py-3 px-4 bg-primary-container text-on-primary-fixed font-label text-sm font-bold tracking-widest uppercase transition-colors hover:bg-primary active:scale-[0.98]"
        >
          Run New Audit
        </button>
      </div>
    </nav>
  );
}
