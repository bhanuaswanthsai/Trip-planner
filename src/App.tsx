import { useState, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Toaster } from "react-hot-toast";
import { Bookmark, Download, MapPin, PlaneTakeoff } from "lucide-react";

import { usePlanTrip } from "./hooks/usePlanTrip";
import { useLocalSessions } from "./hooks/useLocalSessions";
import { Itinerary, Stop, Day, PackingItem } from "./schemas/itinerary";

import { EmptyState } from "./components/EmptyState";
import { PromptInput } from "./components/PromptInput";
import { LoadingSkeleton } from "./components/LoadingSkeleton";
import { ErrorState } from "./components/ErrorState";
import { DayCard } from "./components/DayCard";
import { BudgetChart } from "./components/BudgetChart";
import { PackingList } from "./components/PackingList";
import { SavedTrips } from "./components/SavedTrips";
import { DarkModeToggle } from "./components/DarkModeToggle";

export default function App() {
  const tripHook = usePlanTrip();
  const { sessions, saveSession, loadSession, deleteSession } = useLocalSessions();

  // Local itinerary state (editable, separate from fetched)
  const [itinerary, setItinerary] = useState<Itinerary | null>(null);
  const [showSaved, setShowSaved] = useState(false);

  // Sync fetched itinerary → local state
  useEffect(() => {
    if (tripHook.itinerary) {
      setItinerary(tripHook.itinerary);
    }
  }, [tripHook.itinerary]);

  // Sync streamed days progressively
  useEffect(() => {
    if (tripHook.streamedDays.length > 0 && tripHook.status === "streaming") {
      setItinerary((prev) => {
        if (!prev) {
          // Build a partial itinerary from streamed days
          return {
            destination: "",
            tripTitle: "Building your itinerary…",
            totalDays: tripHook.streamedDays.length,
            budgetEstimate: 0,
            days: tripHook.streamedDays,
            packingList: [],
          };
        }
        // Merge streamed days
        const merged = [...prev.days];
        for (const day of tripHook.streamedDays) {
          const idx = merged.findIndex((d) => d.day === day.day);
          if (idx >= 0) merged[idx] = day;
          else merged.push(day);
        }
        return { ...prev, days: merged, totalDays: merged.length };
      });
    }
  }, [tripHook.streamedDays, tripHook.status]);

  // ─── Itinerary mutation handlers ─────────────────────────────────────────────

  const handleUpdateStop = useCallback(
    (dayNum: number, stopId: string, updates: Partial<Stop>) => {
      setItinerary((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          days: prev.days.map((d) =>
            d.day === dayNum
              ? {
                  ...d,
                  stops: d.stops.map((s) =>
                    s.id === stopId ? { ...s, ...updates } : s
                  ),
                }
              : d
          ),
        };
      });
    },
    []
  );

  const handleRemoveStop = useCallback((dayNum: number, stopId: string) => {
    setItinerary((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        days: prev.days.map((d) =>
          d.day === dayNum
            ? { ...d, stops: d.stops.filter((s) => s.id !== stopId) }
            : d
        ),
      };
    });
  }, []);

  const handleReorderStops = useCallback((dayNum: number, stops: Stop[]) => {
    setItinerary((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        days: prev.days.map((d) => (d.day === dayNum ? { ...d, stops } : d)),
      };
    });
  }, []);

  const handleTogglePacking = useCallback((id: string) => {
    setItinerary((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        packingList: prev.packingList.map((item) =>
          item.id === id ? { ...item, checked: !item.checked } : item
        ),
      };
    });
  }, []);

  // ─── Refinement ───────────────────────────────────────────────────────────────

  const handleRefine = useCallback(
    (_prompt: string, _currentItinerary?: Itinerary, refinement?: string) => {
      if (!itinerary || !refinement) return;
      tripHook.planTrip(tripHook.lastPrompt, itinerary, refinement);
    },
    [itinerary, tripHook]
  );

  // ─── Save ─────────────────────────────────────────────────────────────────────

  const handleSave = () => {
    if (!itinerary) return;
    saveSession(itinerary);
  };

  const handleLoadSession = (id: string) => {
    const loaded = loadSession(id);
    if (loaded) {
      setItinerary(loaded);
      tripHook.reset();
    }
  };

  // ─── Derive UI state ──────────────────────────────────────────────────────────

  const isLoading =
    tripHook.status === "loading" || tripHook.status === "streaming";
  const hasContent = !!itinerary && tripHook.status !== "error";

  const isStreaming = tripHook.status === "streaming";

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)" }}>
      {/* Toast provider */}
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: "var(--bg-card)",
            color: "var(--text-primary)",
            border: "1px solid var(--border)",
            boxShadow: "var(--shadow-md)",
            fontFamily: "'Space Grotesk', sans-serif",
          },
        }}
      />

      {/* Saved trips panel */}
      <AnimatePresence>
        {showSaved && (
          <SavedTrips
            sessions={sessions}
            onLoad={handleLoadSession}
            onDelete={deleteSession}
            onClose={() => setShowSaved(false)}
          />
        )}
      </AnimatePresence>

      {/* ─── Header ─────────────────────────────────────────────────────────── */}
      <header
        style={{
          borderBottom: "1px solid var(--border)",
          background: "var(--bg-card)",
          position: "sticky",
          top: 0,
          zIndex: 40,
          backdropFilter: "blur(12px)",
        }}
      >
        <div
          className="flex items-center justify-between px-4 sm:px-8 py-4 max-w-6xl mx-auto"
        >
          {/* Logo */}
          <motion.div
            className="flex items-center gap-2"
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: "var(--accent)" }}
            >
              <PlaneTakeoff size={16} color="white" />
            </div>
            <span
              className="font-display font-bold text-lg hidden sm:inline"
              style={{ color: "var(--text-primary)" }}
            >
              Trip Planner
            </span>
          </motion.div>

          {/* Center — destination badge when active */}
          {itinerary && (
            <motion.div
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-full"
              style={{
                background: "var(--bg-surface)",
                border: "1px solid var(--border)",
              }}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <MapPin size={13} style={{ color: "var(--accent)" }} />
              <span
                className="text-sm font-semibold"
                style={{ color: "var(--text-primary)" }}
              >
                {itinerary.tripTitle}
              </span>
            </motion.div>
          )}

          {/* Right actions */}
          <div className="flex items-center gap-2">
            <DarkModeToggle />
            <button
              id="saved-trips-btn"
              className="btn-ghost flex items-center gap-2"
              style={{ padding: "8px 14px" }}
              onClick={() => setShowSaved(true)}
              aria-label="My saved trips"
            >
              <Bookmark size={16} />
              <span className="text-sm hidden sm:inline">
                My Trips
                {sessions.length > 0 && (
                  <span
                    className="ml-1.5 px-1.5 py-0.5 rounded-full text-xs font-bold"
                    style={{ background: "var(--accent)", color: "white" }}
                  >
                    {sessions.length}
                  </span>
                )}
              </span>
            </button>
            {itinerary && (
              <button
                id="save-trip-btn"
                className="btn-primary flex items-center gap-2"
                style={{ padding: "8px 16px" }}
                onClick={handleSave}
                aria-label="Save this trip"
              >
                <Download size={15} />
                <span className="hidden sm:inline">Save</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ─── Main layout ────────────────────────────────────────────────────── */}
      <main className="max-w-6xl mx-auto px-4 sm:px-8 pb-32 md:pb-16">
        {/* Prompt input — top on desktop, sticky bottom on mobile */}
        <div
          className="sticky-input-bar md:relative md:bottom-auto md:left-auto md:right-auto md:border-0 md:shadow-none md:bg-transparent md:px-0 md:py-8"
          style={{ paddingTop: 32, paddingBottom: 24 }}
        >
          <PromptInput
            onSubmit={tripHook.planTrip}
            isLoading={isLoading}
            initialValue={tripHook.lastPrompt}
          />
        </div>

        {/* Content area */}
        <AnimatePresence mode="wait">
          {/* Empty state */}
          {tripHook.status === "idle" && !itinerary && (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <EmptyState
                onSelectPrompt={(p) => {
                  tripHook.planTrip(p);
                }}
              />
            </motion.div>
          )}

          {/* Loading skeleton (non-streaming) */}
          {tripHook.status === "loading" && !itinerary && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <LoadingSkeleton />
            </motion.div>
          )}

          {/* Error state */}
          {tripHook.status === "error" && (
            <motion.div
              key="error"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <ErrorState
                code={tripHook.error?.code ?? "UNKNOWN"}
                message={tripHook.error?.message ?? "An unexpected error occurred."}
                onRetry={tripHook.retry}
              />
            </motion.div>
          )}

          {/* Itinerary view */}
          {hasContent && itinerary && (
            <motion.div
              key="itinerary"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {/* Trip header */}
              <motion.div
                className="mb-8 text-center"
                initial={{ opacity: 0, y: -16 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <h1
                  className="font-display font-bold mb-2"
                  style={{ fontSize: "clamp(1.8rem, 4vw, 2.8rem)", color: "var(--text-primary)" }}
                >
                  {itinerary.tripTitle}
                </h1>
                <div className="flex items-center justify-center gap-4 flex-wrap">
                  <span
                    className="flex items-center gap-1.5 text-sm"
                    style={{ color: "var(--text-muted)" }}
                  >
                    <MapPin size={14} style={{ color: "var(--accent)" }} />
                    {itinerary.destination}
                  </span>
                  <span
                    className="px-3 py-1 rounded-full text-xs font-semibold"
                    style={{
                      background: "rgba(229,99,63,0.1)",
                      color: "var(--accent)",
                      border: "1px solid rgba(229,99,63,0.2)",
                    }}
                  >
                    {itinerary.totalDays} days
                  </span>
                  {isStreaming && (
                    <motion.span
                      className="px-3 py-1 rounded-full text-xs font-semibold"
                      style={{
                        background: "rgba(74,124,89,0.1)",
                        color: "var(--sage)",
                        border: "1px solid rgba(74,124,89,0.2)",
                      }}
                      animate={{ opacity: [1, 0.5, 1] }}
                      transition={{ duration: 1.2, repeat: Infinity }}
                    >
                      ✦ Building…
                    </motion.span>
                  )}
                </div>
              </motion.div>

              {/* Two-column layout on desktop */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Day cards — left/main */}
                <div className="lg:col-span-2">
                  <AnimatePresence>
                    {itinerary.days
                      .slice()
                      .sort((a, b) => a.day - b.day)
                      .map((day: Day, i: number) => (
                        <DayCard
                          key={day.day}
                          day={day}
                          index={i}
                          onUpdateStop={handleUpdateStop}
                          onRemoveStop={handleRemoveStop}
                          onReorderStops={handleReorderStops}
                          defaultExpanded={i === 0}
                        />
                      ))}
                  </AnimatePresence>

                  {/* Refinement input — below itinerary */}
                  {!isStreaming && tripHook.status === "success" && (
                    <motion.div
                      className="mt-4"
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3 }}
                    >
                      <PromptInput
                        onSubmit={handleRefine}
                        isLoading={isLoading}
                        initialValue=""
                        currentItinerary={itinerary}
                        mode="refine"
                      />
                    </motion.div>
                  )}
                </div>

                {/* Right sidebar */}
                <div className="lg:col-span-1 space-y-6">
                  {/* Budget chart */}
                  {itinerary.days.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.2 }}
                    >
                      <BudgetChart itinerary={itinerary} />
                    </motion.div>
                  )}

                  {/* Packing list */}
                  {itinerary.packingList.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.35 }}
                    >
                      <PackingList
                        items={itinerary.packingList}
                        onToggle={handleTogglePacking}
                      />
                    </motion.div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
