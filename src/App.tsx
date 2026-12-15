import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-lg w-full rounded-xl border border-slate-800 bg-slate-900 p-8 shadow-lg">
            <h1 className="text-2xl font-bold tracking-tight text-white">TaskFlow</h1>
            <p className="mt-2 text-sm text-slate-400">
              Frontend workspace initialized and ready for feature module implementation.
            </p>
          </div>
        </main>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
