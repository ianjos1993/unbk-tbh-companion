import { lazy, Suspense, useState } from "react";
import { ErrorBoundary } from "./lib/ErrorBoundary";
import { AppSidebar } from "./components/AppSidebar";
import type { TabId } from "./components/AppTabBar";
import { SaveStatusBar } from "./components/SaveStatusBar";
import { useTbhContext } from "./context/tbhContext";

const Live = lazy(() => import("./tabs/Live").then((m) => ({ default: m.Live })));
const Inventory = lazy(() => import("./tabs/Inventory").then((m) => ({ default: m.Inventory })));
const Chests = lazy(() => import("./tabs/Chests").then((m) => ({ default: m.Chests })));
const Pets = lazy(() => import("./tabs/Pets").then((m) => ({ default: m.Pets })));
const Market = lazy(() => import("./tabs/Market").then((m) => ({ default: m.Market })));
const Offers = lazy(() => import("./tabs/Offers").then((m) => ({ default: m.Offers })));
const Settings = lazy(() => import("./tabs/Settings").then((m) => ({ default: m.Settings })));
const About = lazy(() => import("./tabs/About").then((m) => ({ default: m.About })));

function TabFallback() {
  return (
    <div className="app-loading-pulse flex flex-col gap-2 p-6">
      <div className="h-3 w-32 rounded-full bg-panel" />
      <div className="h-20 rounded-2xl bg-panel" />
    </div>
  );
}

export function App() {
  const [tab, setTab] = useState<TabId>("live");
  const { theme } = useTbhContext();

  return (
    <div className={`app theme-${theme} flex h-full`}>
      <AppSidebar tab={tab} onTabChange={setTab} />

      <div className="flex min-w-0 flex-1 flex-col">
        <SaveStatusBar />

        <main className="app-main min-h-0 flex-1 overflow-auto">
          <div className="app-content-shell">
            <ErrorBoundary title={`${tab} tab crashed`}>
              <Suspense fallback={<TabFallback />}>
                {tab === "live" && <Live />}
                {tab === "inventory" && <Inventory onOpenChests={() => setTab("chests")} />}
                {tab === "chests" && <Chests />}
                {tab === "pets" && <Pets />}
                {tab === "market" && <Market />}
                {tab === "offers" && <Offers />}
                {tab === "settings" && <Settings />}
                {tab === "about" && <About />}
              </Suspense>
            </ErrorBoundary>
          </div>
        </main>
      </div>
    </div>
  );
}
