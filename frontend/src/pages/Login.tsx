import React from 'react';
import { HeroSection } from '../components/HeroSection';
import { LoginForm } from '../components/LoginForm';
import { ThemeToggle } from '../components/ThemeToggle';
import { StatsBar } from '../components/StatsBar';

export const Login: React.FC = () => {
  return (
    <div
      className="min-h-screen w-full flex items-center justify-center p-4 sm:p-6 lg:p-8 font-sans relative overflow-x-hidden"
      style={{ background: 'var(--ira-ambient-bg)' }}
    >
      {/* Subtle ambient glows */}
      <div
        aria-hidden="true"
        className="fixed -top-28 -right-28 w-[420px] h-[420px] rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(47, 224, 176, 0.14) 0%, transparent 70%)' }}
      />
      <div
        aria-hidden="true"
        className="fixed -bottom-32 -left-28 w-[380px] h-[380px] rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(243, 154, 125, 0.09) 0%, transparent 70%)' }}
      />

      <div
        className="w-full max-w-[1280px] flex flex-col relative rounded-[28px] overflow-hidden"
        style={{
          background: 'var(--ira-glass-bg)',
          backdropFilter: 'blur(var(--ira-blur-lg))',
          WebkitBackdropFilter: 'blur(var(--ira-blur-lg))',
          border: '1px solid var(--ira-glass-border)',
          boxShadow: 'var(--ira-shadow-lg)'
        }}
      >
        {/* Top bar with theme toggle */}
        <div className="flex justify-end px-6 pt-5 pb-0 relative z-20">
          <ThemeToggle />
        </div>

        {/* Responsive body: stacked on mobile/tablet, 2-column on desktop */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 px-6 sm:px-10 py-6 lg:py-10 items-center relative z-10">
          <div className="lg:col-span-6 order-2 lg:order-1">
            <HeroSection />
          </div>
          <div className="lg:col-span-6 order-1 lg:order-2 flex items-center justify-center">
            <LoginForm />
          </div>
        </div>

        {/* Truthful capability strip */}
        <div
          className="px-6 sm:px-10 relative z-10"
          style={{
            borderTop: '1px solid var(--ira-glass-border)',
            background: 'var(--ira-glass-bg-subtle)'
          }}
        >
          <StatsBar />
        </div>
      </div>
    </div>
  );
};
