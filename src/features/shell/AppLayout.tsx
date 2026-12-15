import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BarChart3, Compass, LayoutGrid, Loader2, LogOut } from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { registerUnauthorizedHandler, useColdStartStore } from '../../lib/apiClient';
import { useAuthStore } from '../auth/store';
import { ActiveTimerBanner } from '../timers/ActiveTimerBanner';
import { getTimerLogs } from '../timers/api';
import { useActiveTimerStore } from '../timers/store';

export function AppLayout() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const username = useAuthStore((s) => s.username);
  const userId = useAuthStore((s) => s.userId);
  const setUserId = useAuthStore((s) => s.setUserId);
  const logout = useAuthStore((s) => s.logout);
  const isWakingServer = useColdStartStore((s) => s.isWakingServer);

  const setActiveTimer = useActiveTimerStore((s) => s.setActiveTimer);
  const clearActiveTimer = useActiveTimerStore((s) => s.clearActiveTimer);

  useEffect(() => {
    return registerUnauthorizedHandler(() => {
      clearActiveTimer();
      queryClient.clear();
      navigate('/login', { replace: true });
    });
  }, [clearActiveTimer, navigate, queryClient]);

  const { data: timerLogs } = useQuery({
    queryKey: ['timers', 'logs'],
    queryFn: () => getTimerLogs(),
    staleTime: 30_000,
  });

  useEffect(() => {
    if (!timerLogs) return;
    if (!userId && timerLogs.length > 0) {
      setUserId(timerLogs[0].user_id);
    }
    const { activeLog, lastCompletedLog } = useActiveTimerStore.getState();
    const openLog = timerLogs.find((log) => log.ended_at === null);
    if (
      openLog &&
      lastCompletedLog?.id !== openLog.id &&
      (!activeLog || activeLog.id !== openLog.id)
    ) {
      setActiveTimer(openLog);
    }
  }, [timerLogs, setActiveTimer, userId, setUserId]);

  function handleLogout() {
    clearActiveTimer();
    logout();
    queryClient.clear();
    navigate('/login', { replace: true });
  }

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `relative inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'text-[#171512] after:absolute after:inset-x-2 after:-bottom-[13px] after:h-[2px] after:bg-[#C84B31]'
        : 'text-[#6D665B] hover:text-[#171512]'
    }`;

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-30 border-b border-[#DFD7C8] bg-[#FCFAF5]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-8">
            <Link to="/dashboard" className="flex items-center gap-2.5 group">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#171512] text-[#E5B869] transition-transform group-hover:rotate-12">
                <Compass className="h-4 w-4" />
              </span>
              <span className="font-editorial text-2xl tracking-tight text-[#171512]">
                TaskFlow
              </span>
            </Link>

            <nav aria-label="Main navigation" className="flex items-center gap-2">
              <NavLink to="/dashboard" className={navLinkClass}>
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>Workspace</span>
              </NavLink>
              <NavLink to="/reports" className={navLinkClass}>
                <BarChart3 className="h-3.5 w-3.5" />
                <span>Reports</span>
              </NavLink>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            {isWakingServer && (
              <div
                role="status"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#E5CFA4] bg-[#FBF4E4] px-3 py-1 text-xs text-[#82560C]"
              >
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Waking up TaskFlow server...</span>
              </div>
            )}

            {username && (
              <div className="hidden sm:inline-flex items-center gap-2 rounded-full border border-[#DFD7C8] bg-[#F4EFE6] pl-1.5 pr-3 py-1">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#171512] text-[10px] font-bold uppercase text-[#E5B869]">
                  {username.slice(0, 1)}
                </span>
                <span className="text-xs font-medium text-[#3A352E]">{username}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D8CFC0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#3A352E] hover:border-[#171512] hover:text-[#171512] transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Log out</span>
            </button>
          </div>
        </div>

        <ActiveTimerBanner />
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}
