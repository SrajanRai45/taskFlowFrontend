import type { ReactNode } from 'react';
import { Compass } from 'lucide-react';

interface AuthAtelierShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthAtelierShell({ title, subtitle, children }: AuthAtelierShellProps) {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12">
      {/* Left Editorial Obsidian Showcase */}
      <div className="relative hidden lg:flex lg:col-span-5 flex-col justify-between bg-[#171512] text-[#F4EFE6] p-12 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, rgba(200, 75, 49, 0.32), transparent 45%), radial-gradient(circle at 85% 80%, rgba(184, 115, 20, 0.25), transparent 50%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #f4efe6 1px, transparent 1px), linear-gradient(to bottom, #f4efe6 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#F4EFE6]/25 bg-[#F4EFE6]/10 text-[#E5B869]">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <span className="font-editorial text-2xl tracking-tight text-[#FCFBF8]">
              TaskFlow
            </span>
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#A89F91]">
              Focus Atelier
            </p>
          </div>
        </div>

        <div className="relative z-10 my-auto space-y-8">
          <h1 className="font-editorial text-5xl leading-[1.06] tracking-tight text-[#FCFBF8]">
            Deliberate focus, <br />
            <span className="italic text-[#E5B869]">measured</span> in quiet hours.
          </h1>
          <p className="max-w-sm text-sm leading-relaxed text-[#B6AEA0]">
            Sort what matters across the Eisenhower quadrants, keep an unhurried stopwatch on deep
            work, and study live alongside peers.
          </p>

          <div className="grid grid-cols-2 gap-3 pt-2 max-w-sm">
            {[
              { code: 'I', label: 'Do First', tone: 'border-[#C84B31]/50 text-[#F29C89]' },
              { code: 'II', label: 'Schedule', tone: 'border-[#4D86BA]/50 text-[#96C0E8]' },
              { code: 'III', label: 'Delegate', tone: 'border-[#C9892C]/50 text-[#ECC078]' },
              { code: 'IV', label: 'Eliminate', tone: 'border-[#6E675C]/60 text-[#B8B0A2]' },
            ].map((item) => (
              <div
                key={item.code}
                className={`rounded-xl border ${item.tone} bg-white/[0.03] px-3.5 py-2.5 backdrop-blur-sm`}
              >
                <span className="font-mono text-[10px] uppercase tracking-widest opacity-80">
                  Quadrant {item.code}
                </span>
                <p className="mt-0.5 text-xs font-medium text-[#FCFBF8]">{item.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-5 text-xs text-[#91897B]">
          <span>Eisenhower Matrix · Live Study Rooms</span>
          <span className="font-mono">v1.0</span>
        </div>
      </div>

      {/* Right Warm Parchment Form Studio */}
      <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md rounded-2xl border border-[#DFD7C8] bg-[#FCFAF5] p-8 sm:p-10 shadow-editorial">
          <div className="flex items-center gap-2.5 lg:hidden mb-6 pb-5 border-b border-[#EAE3D5]">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#171512] text-[#E5B869]">
              <Compass className="h-4 w-4" />
            </div>
            <div>
              <span className="font-editorial text-2xl text-[#171512]">TaskFlow</span>
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#7A7265]">
                Focus Atelier
              </p>
            </div>
          </div>

          <h2 className="font-editorial text-3xl text-[#171512] tracking-tight">{title}</h2>
          <p className="mt-1.5 text-sm text-[#665F54]">{subtitle}</p>

          {children}
        </div>
      </div>
    </div>
  );
}
