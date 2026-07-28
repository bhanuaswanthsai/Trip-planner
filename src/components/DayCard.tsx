import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { ChevronDown, ChevronUp, ArrowUp, ArrowDown } from "lucide-react";
import { Day, Stop } from "../schemas/itinerary";
import { StopCard } from "./StopCard";

interface DayCardProps {
  day: Day;
  index: number;
  onUpdateStop: (dayNum: number, stopId: string, updates: Partial<Stop>) => void;
  onRemoveStop: (dayNum: number, stopId: string) => void;
  onReorderStops: (dayNum: number, stops: Stop[]) => void;
  defaultExpanded?: boolean;
}

export function DayCard({
  day,
  index,
  onUpdateStop,
  onRemoveStop,
  onReorderStops,
  defaultExpanded = false,
}: DayCardProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded || index === 0);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [focusedStopIdx, setFocusedStopIdx] = useState<number>(-1);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 300, tolerance: 5 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = day.stops.findIndex((s) => s.id === active.id);
    const newIndex = day.stops.findIndex((s) => s.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = arrayMove(day.stops, oldIndex, newIndex);
    onReorderStops(day.day, reordered);
  };

  // Mobile: up/down buttons
  const moveStop = (idx: number, direction: "up" | "down") => {
    const newIndex = direction === "up" ? idx - 1 : idx + 1;
    if (newIndex < 0 || newIndex >= day.stops.length) return;
    const reordered = arrayMove(day.stops, idx, newIndex);
    onReorderStops(day.day, reordered);
    setFocusedStopIdx(newIndex);
  };

  const totalCost = day.stops.reduce((sum, s) => sum + s.estimatedCost, 0);
  const activeStop = activeId ? day.stops.find((s) => s.id === activeId) : null;

  return (
    <motion.div
      className="boarding-pass mb-4"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.08 }}
      layout
    >
      {/* Day header — click to expand/collapse */}
      <button
        id={`day-${day.day}-header`}
        className="w-full px-6 py-5"
        style={{ display: "flex", alignItems: "center", gap: 16, cursor: "pointer", background: "none", border: "none", textAlign: "left" }}
        onClick={() => setIsExpanded((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setIsExpanded((v) => !v);
          }
          if (e.key === "ArrowRight") setIsExpanded(true);
          if (e.key === "ArrowLeft") setIsExpanded(false);
        }}
        aria-expanded={isExpanded}
        aria-controls={`day-${day.day}-content`}
      >
        {/* Day stamp */}
        <div className="day-stamp">{day.day}</div>

        {/* Title + summary */}
        <div className="flex-1 min-w-0">
          <h2
            className="font-display font-bold text-lg leading-tight"
            style={{ color: "var(--text-primary)" }}
          >
            {day.title}
          </h2>
          <p
            className="text-sm mt-0.5 truncate"
            style={{ color: "var(--text-muted)" }}
          >
            {day.summary}
          </p>
        </div>

        {/* Right meta */}
        <div className="flex items-center gap-4 flex-shrink-0">
          <div className="text-right hidden sm:block">
            <div
              className="text-xs font-medium uppercase tracking-wide"
              style={{ color: "var(--text-muted)" }}
            >
              {day.stops.length} stops
            </div>
            <div
              className="text-sm font-semibold"
              style={{ color: "var(--sage)" }}
            >
              ₹{totalCost.toLocaleString()}
            </div>
          </div>
          <motion.div
            animate={{ rotate: isExpanded ? 180 : 0 }}
            transition={{ duration: 0.25 }}
            style={{ color: "var(--text-muted)" }}
          >
            <ChevronDown size={20} />
          </motion.div>
        </div>
      </button>

      {/* Perforated divider */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            id={`day-${day.day}-content`}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            style={{ overflow: "hidden" }}
          >
            <hr className="perforation" />
            <div className="px-6 py-5">
              {/* Route line with stops */}
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={day.stops.map((s) => s.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <div className="route-line space-y-3" role="list" aria-label={`Stops for day ${day.day}`}>
                    <AnimatePresence>
                      {day.stops.map((stop, idx) => (
                        <div key={stop.id} className="flex gap-2 items-start">
                          <div className="flex-1">
                            <StopCard
                              stop={stop}
                              onUpdate={(id, updates) => onUpdateStop(day.day, id, updates)}
                              onRemove={(id) => onRemoveStop(day.day, id)}
                              isFocused={focusedStopIdx === idx}
                              onFocus={() => setFocusedStopIdx(idx)}
                            />
                          </div>
                          {/* Mobile reorder buttons */}
                          <div className="flex flex-col gap-1 flex-shrink-0 sm:hidden">
                            <button
                              className="btn-ghost"
                              style={{ padding: "4px 6px", borderRadius: 6 }}
                              onClick={() => moveStop(idx, "up")}
                              disabled={idx === 0}
                              aria-label="Move stop up"
                            >
                              <ArrowUp size={12} />
                            </button>
                            <button
                              className="btn-ghost"
                              style={{ padding: "4px 6px", borderRadius: 6 }}
                              onClick={() => moveStop(idx, "down")}
                              disabled={idx === day.stops.length - 1}
                              aria-label="Move stop down"
                            >
                              <ArrowDown size={12} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </AnimatePresence>
                  </div>
                </SortableContext>

                {/* Drag overlay */}
                <DragOverlay>
                  {activeStop ? (
                    <div className="drag-overlay">
                      <StopCard
                        stop={activeStop}
                        onUpdate={() => {}}
                        onRemove={() => {}}
                      />
                    </div>
                  ) : null}
                </DragOverlay>
              </DndContext>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
