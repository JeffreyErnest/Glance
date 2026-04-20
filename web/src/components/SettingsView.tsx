'use client';

import { Settings as SettingsIcon, Globe, Palette, Server, Info } from 'lucide-react';
import { useState } from 'react';

interface SettingsViewProps {
  apiUrl: string;
  onApiUrlChange: (url: string) => void;
}

export function SettingsView({ apiUrl, onApiUrlChange }: SettingsViewProps) {
  const [localUrl, setLocalUrl] = useState(apiUrl);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    onApiUrlChange(localUrl);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="flex-1 min-w-0 p-8 lg:p-12 max-w-3xl">
      <div className="mb-10">
        <span className="font-label text-[10px] text-primary tracking-widest">Configuration</span>
        <h2 className="font-headline text-4xl font-bold text-on-surface mt-1">Settings</h2>
        <p className="font-body text-secondary text-sm mt-3">
          Configure your audit environment and diagnostic preferences.
        </p>
      </div>

      <div className="space-y-8">
        {/* API Endpoint */}
        <section className="bg-surface-container-lowest border border-outline-variant p-6">
          <div className="flex items-center gap-3 mb-4">
            <Server className="w-4 h-4 text-primary" />
            <h3 className="font-headline text-lg font-bold text-on-surface">Audit API Endpoint</h3>
          </div>
          <p className="font-body text-secondary text-sm mb-4">
            Set the backend URL for the audit service. Leave blank to use the default proxy route.
          </p>
          <div className="flex gap-3">
            <input
              type="url"
              value={localUrl}
              onChange={(e) => setLocalUrl(e.target.value)}
              placeholder="e.g. http://localhost:4000"
              className="flex-1 bg-surface-container border-0 border-b-2 border-outline-variant focus:border-primary focus:ring-0 text-sm font-code px-4 py-3 text-on-surface placeholder-secondary/40"
            />
            <button
              onClick={handleSave}
              className="bg-primary-container text-on-primary-fixed font-label text-[10px] font-bold tracking-widest uppercase px-6 py-3 hover:bg-primary transition-colors active:scale-[0.98]"
            >
              {saved ? 'Saved ✓' : 'Save'}
            </button>
          </div>
        </section>

        {/* Theme Info */}
        <section className="bg-surface-container-lowest border border-outline-variant p-6">
          <div className="flex items-center gap-3 mb-4">
            <Palette className="w-4 h-4 text-primary" />
            <h3 className="font-headline text-lg font-bold text-on-surface">Design System</h3>
          </div>
          <p className="font-body text-secondary text-sm mb-4">
            Currently running the <span className="text-primary font-bold">Clinical Luxury</span> high-contrast editorial theme.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Surface', color: '#121315' },
              { label: 'Primary', color: '#ffb4a6' },
              { label: 'Container', color: '#e66c56' },
              { label: 'Error', color: '#ffb4ab' },
            ].map(({ label, color }) => (
              <div key={label} className="flex items-center gap-2">
                <div className="w-6 h-6 border border-outline-variant" style={{ backgroundColor: color }} />
                <div>
                  <div className="font-label text-[9px] text-secondary">{label}</div>
                  <div className="font-code text-[10px] text-on-surface/60">{color}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* About */}
        <section className="bg-surface-container-lowest border border-outline-variant p-6">
          <div className="flex items-center gap-3 mb-4">
            <Info className="w-4 h-4 text-primary" />
            <h3 className="font-headline text-lg font-bold text-on-surface">About Glance</h3>
          </div>
          <div className="font-body text-secondary text-sm space-y-2">
            <p>Professional-grade accessibility intelligence powered by axe-core and AI analysis.</p>
            <div className="pt-3 flex gap-4 font-label text-[9px] text-secondary/50 tracking-widest uppercase">
              <span>V2.4.0</span>
              <span>•</span>
              <span>Next.js 16</span>
              <span>•</span>
              <span>Tailwind v4</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
