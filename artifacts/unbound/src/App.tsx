import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter } from 'wouter';
import { Shell } from '@/components/layout/Shell';
import { TourProvider } from '@/components/tour/TourProvider';

import Policies from '@/pages/Policies';
import ActivationFlow from '@/pages/ActivationFlow';
import ExpansionFlow from '@/pages/ExpansionFlow';
import PerformanceReview from '@/pages/PerformanceReview';
import Rollouts from '@/pages/Rollouts';
import Activity from '@/pages/Activity';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: false,
    },
  },
});

function Router() {
  return (
    <Shell>
      <Switch>
        <Route path="/" component={Policies} />
        <Route path="/policies/:id/activate" component={ActivationFlow} />
        <Route path="/policies/:id/expand" component={ExpansionFlow} />
        <Route path="/policies/:id/review" component={PerformanceReview} />
        <Route path="/rollouts" component={Rollouts} />
        <Route path="/activity" component={Activity} />
        <Route component={NotFound} />
      </Switch>
    </Shell>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <TourProvider>
            <Router />
          </TourProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
