import { useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import type { OrderModel } from './types/models';
import { useAuthStore } from './stores/authStore';
import { useCatalogStore } from './stores/catalogStore';
import { useOrdersStore } from './stores/ordersStore';
import { useLocationStore } from './stores/locationStore';
import { useInstallStore } from './stores/installStore';
import { LocationGate } from './components/location/LocationGate';
import { MainLayout, type MainTab } from './components/layout/MainLayout';
import { InstallAppPrompt } from './components/pwa/InstallAppPrompt';
import { ToastContainer } from './components/ui/ToastContainer';
import { SplashPage } from './pages/SplashPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { LoginPage } from './pages/LoginPage';
import { HomePage } from './pages/HomePage';
import { StorePage } from './pages/StorePage';
import { AnythingPage } from './pages/AnythingPage';
import { ShoppingCartPage } from './pages/ShoppingCartPage';
import { OrdersListPage } from './pages/OrdersListPage';
import { ReelsPage } from './pages/ReelsPage';

type AppScreen = 'splash' | 'afterLogin' | 'onboarding' | 'login' | 'main';

export function App() {
  const initializeAuth = useAuthStore((s) => s.initialize);
  const completeOnboarding = useAuthStore((s) => s.completeOnboarding);
  const fetchHomeData = useCatalogStore((s) => s.fetchHomeData);
  const loadOrders = useOrdersStore((s) => s.loadOrders);
  const locationConfirmed = useLocationStore((s) => s.locationConfirmed);
  const maybeShowAutoPrompt = useInstallStore((s) => s.maybeShowAutoPrompt);

  const [destination, setDestination] = useState<'onboarding' | 'login' | 'home'>('onboarding');
  const [screen, setScreen] = useState<AppScreen>('splash');
  const [activeTab, setActiveTab] = useState<MainTab>(1);
  const [activeStoreId, setActiveStoreId] = useState<string | null>(null);
  const [anythingOpen, setAnythingOpen] = useState(false);
  const [orderToShow, setOrderToShow] = useState<OrderModel | null>(null);

  useEffect(() => {
    void initializeAuth().then((dest) => {
      setDestination(dest);
      if (dest === 'home') {
        void loadOrders();
      }
    });
  }, [initializeAuth, loadOrders]);

  useEffect(() => {
    if (screen === 'main') {
      void fetchHomeData();
    }
  }, [screen, fetchHomeData]);

  // Prompt web visitors (who haven't installed the PWA yet) once they pass LocationGate & Splash
  useEffect(() => {
    if (!locationConfirmed || screen === 'splash' || screen === 'afterLogin') return;
    const timer = window.setTimeout(() => {
      maybeShowAutoPrompt();
    }, 650);
    return () => window.clearTimeout(timer);
  }, [locationConfirmed, screen, maybeShowAutoPrompt]);

  const handleSplashComplete = useCallback(() => {
    if (destination === 'home') {
      setScreen('main');
    } else if (destination === 'onboarding') {
      setScreen('onboarding');
    } else {
      setScreen('login');
    }
  }, [destination]);

  const handleAfterLoginComplete = useCallback(() => {
    setActiveTab(1);
    setActiveStoreId(null);
    setAnythingOpen(false);
    setScreen('main');
  }, []);

  const handleOnboardingComplete = () => {
    completeOnboarding();
    setScreen('login');
  };

  const handleLoginSuccess = () => {
    void loadOrders();
    setScreen('afterLogin');
  };

  const handleOrderCreated = (order: OrderModel) => {
    setActiveStoreId(null);
    setAnythingOpen(false);
    setOrderToShow(order);
    setActiveTab(0);
  };

  const handleLogout = () => {
    setActiveStoreId(null);
    setAnythingOpen(false);
    setOrderToShow(null);
    setScreen('login');
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="app-shell">
        <LocationGate>
          {screen === 'splash' && (
            <SplashPage onComplete={handleSplashComplete} />
          )}

          {screen === 'afterLogin' && (
            <SplashPage isAfterLogin onComplete={handleAfterLoginComplete} />
          )}

          {screen === 'onboarding' && (
            <OnboardingPage onComplete={handleOnboardingComplete} />
          )}

          {screen === 'login' && <LoginPage onSuccess={handleLoginSuccess} />}

          {screen === 'main' && (
            <>
              {activeStoreId ? (
                <StorePage
                  storeId={activeStoreId}
                  onBack={() => setActiveStoreId(null)}
                  onOpenCart={() => {
                    setActiveStoreId(null);
                    setActiveTab(2);
                  }}
                />
              ) : anythingOpen ? (
                <AnythingPage
                  onBack={() => setAnythingOpen(false)}
                  onOrderCreated={handleOrderCreated}
                />
              ) : (
                <MainLayout
                  currentIndex={activeTab}
                  onChangeTab={setActiveTab}
                  onLogout={handleLogout}
                >
                  {activeTab === 0 && (
                    <OrdersListPage
                      initialOrderToShow={orderToShow}
                      onClearInitialOrder={() => setOrderToShow(null)}
                    />
                  )}
                  {activeTab === 1 && (
                    <HomePage
                      onOpenStore={(id) => setActiveStoreId(id)}
                      onOpenAnything={() => setAnythingOpen(true)}
                    />
                  )}
                  {activeTab === 2 && (
                    <ShoppingCartPage
                      onStartShopping={() => setActiveTab(1)}
                      onOrderCreated={handleOrderCreated}
                    />
                  )}
                  {activeTab === 3 && (
                    <ReelsPage
                      onOpenStore={(id) => setActiveStoreId(id)}
                      onOrderCreated={handleOrderCreated}
                    />
                  )}
                </MainLayout>
              )}
            </>
          )}
        </LocationGate>

        <InstallAppPrompt />
        <ToastContainer />
      </div>
    </MotionConfig>
  );
}
