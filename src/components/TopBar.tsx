import React from 'react';
import { Download } from 'lucide-react';
import { ActiveNavTab } from '../types/studio';

interface TopBarProps {
  activeTab: ActiveNavTab;
  onChangeTab: (tab: ActiveNavTab) => void;
  onPrimaryExport: () => void;
  isExporting: boolean;
}

const NAV_ITEMS: Array<{ id: ActiveNavTab; label: string }> = [
  { id: 'grid', label: 'Grid 3×4' },
  { id: 'division', label: 'Studio Divisi' },
  { id: 'background', label: 'Background' },
  { id: 'export', label: 'Ekspor' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onChangeTab,
  onPrimaryExport,
  isExporting,
}) => {
  return (
    <header className="sticky top-0 z-40 border-b border-[#22252B] bg-[#0B0C0E]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-4 py-3 sm:px-6">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => onChangeTab('grid')}
          className="font-display text-lg font-bold tracking-tight text-[#F4F5F7] transition-opacity hover:opacity-85 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F2B705]"
        >
          GridStudio
        </button>

        {/* Zone 2: 4 Clean Single-Line Nav Links (Desktop) */}
        <nav
          aria-label="Navigasi utama"
          className="hidden items-center gap-7 md:flex"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F2B705] ${
                  isActive
                    ? 'text-[#F4F5F7]'
                    : 'text-[#8E95A2] hover:text-[#D5D9E0]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-3 h-[2px] bg-[#F2B705]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary CTA */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onPrimaryExport}
            disabled={isExporting}
            className="inline-flex items-center gap-2 rounded-lg bg-[#F2B705] px-4 py-2 text-xs font-semibold text-[#0B0C0E] transition-colors hover:bg-[#F7C631] disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2B705]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isExporting ? 'Memproses...' : 'Unduh PNG'}</span>
          </button>
        </div>
      </div>

      {/* Compact Mobile Navigation Row (< md) — keeps all 4 links 100% legible without clipping */}
      <nav
        aria-label="Navigasi mobile"
        className="grid grid-cols-4 border-t border-[#1A1D22] px-2 md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative py-2.5 text-center text-xs font-medium transition-colors whitespace-nowrap ${
                isActive ? 'text-[#F2B705]' : 'text-[#8E95A2]'
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-3 bottom-0 h-[2px] bg-[#F2B705]"
                />
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
