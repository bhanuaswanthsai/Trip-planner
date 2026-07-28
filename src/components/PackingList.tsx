import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Package } from "lucide-react";
import { PackingItem } from "../schemas/itinerary";

interface PackingListProps {
  items: PackingItem[];
  onToggle: (id: string) => void;
}

export function PackingList({ items, onToggle }: PackingListProps) {
  const [filter, setFilter] = useState<"all" | "packed" | "unpacked">("all");

  const filtered = items.filter((item) => {
    if (filter === "packed") return item.checked;
    if (filter === "unpacked") return !item.checked;
    return true;
  });

  const packedCount = items.filter((i) => i.checked).length;
  const progress = items.length > 0 ? (packedCount / items.length) * 100 : 0;

  return (
    <div className="chart-container">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-2">
          <Package size={18} style={{ color: "var(--accent)" }} />
          <h3 className="font-display font-bold text-lg" style={{ color: "var(--text-primary)" }}>
            Packing List
          </h3>
        </div>
        <div
          className="text-sm font-semibold"
          style={{ color: packedCount === items.length ? "var(--sage)" : "var(--text-muted)" }}
        >
          {packedCount} / {items.length}
        </div>
      </div>

      {/* Progress bar */}
      <div
        className="w-full rounded-full mb-4 overflow-hidden"
        style={{ height: 6, background: "var(--border)" }}
      >
        <motion.div
          className="h-full rounded-full"
          style={{ background: "var(--sage)" }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        />
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-4">
        {(["all", "unpacked", "packed"] as const).map((f) => (
          <button
            key={f}
            className="btn-ghost"
            style={{
              padding: "4px 12px",
              fontSize: "0.75rem",
              background: filter === f ? "var(--accent)" : undefined,
              color: filter === f ? "white" : undefined,
              border: filter === f ? "1px solid var(--accent)" : undefined,
            }}
            onClick={() => setFilter(f)}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {/* Items */}
      <div className="space-y-2">
        <AnimatePresence>
          {filtered.map((item) => (
            <motion.label
              key={item.id}
              className="flex items-center gap-3 cursor-pointer rounded-lg px-3 py-2"
              style={{
                background: item.checked ? "rgba(74, 124, 89, 0.08)" : "var(--bg-surface)",
                border: `1px solid ${item.checked ? "rgba(74,124,89,0.2)" : "var(--border)"}`,
                transition: "all 0.2s ease",
              }}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              layout
            >
              <div
                className="w-5 h-5 rounded flex items-center justify-center flex-shrink-0 transition-all duration-200"
                style={{
                  background: item.checked ? "var(--sage)" : "var(--bg-card)",
                  border: `2px solid ${item.checked ? "var(--sage)" : "var(--border)"}`,
                }}
                onClick={() => onToggle(item.id)}
              >
                {item.checked && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 400 }}
                  >
                    <Check size={12} color="white" strokeWidth={3} />
                  </motion.div>
                )}
              </div>
              <input
                type="checkbox"
                checked={item.checked}
                onChange={() => onToggle(item.id)}
                className="sr-only"
                aria-label={item.item}
              />
              <span
                className="text-sm"
                style={{
                  color: item.checked ? "var(--text-muted)" : "var(--text-primary)",
                  textDecoration: item.checked ? "line-through" : "none",
                  transition: "all 0.2s ease",
                }}
              >
                {item.item}
              </span>
            </motion.label>
          ))}
        </AnimatePresence>

        {filtered.length === 0 && (
          <div className="text-center py-4 text-sm" style={{ color: "var(--text-muted)" }}>
            {filter === "packed" ? "Nothing packed yet" : "All items packed! 🎉"}
          </div>
        )}
      </div>
    </div>
  );
}
