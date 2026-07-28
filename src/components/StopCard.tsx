import { useState, useRef, KeyboardEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GripVertical, Trash2, Edit3, Check, X, Clock, IndianRupee } from "lucide-react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import toast from "react-hot-toast";
import { Stop, CATEGORY_META } from "../schemas/itinerary";

interface StopCardProps {
  stop: Stop;
  onUpdate: (id: string, updates: Partial<Stop>) => void;
  onRemove: (id: string) => void;
  isFocused?: boolean;
  onFocus?: () => void;
}

export function StopCard({ stop, onUpdate, onRemove, isFocused, onFocus }: StopCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(stop.title);
  const [editTime, setEditTime] = useState(stop.time);
  const [editCost, setEditCost] = useState(String(stop.estimatedCost));

  const titleRef = useRef<HTMLInputElement>(null);

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: stop.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 50 : undefined,
  };

  const meta = CATEGORY_META[stop.category];

  const handleStartEdit = () => {
    setIsEditing(true);
    setEditTitle(stop.title);
    setEditTime(stop.time);
    setEditCost(String(stop.estimatedCost));
    setTimeout(() => titleRef.current?.focus(), 50);
  };

  const handleSave = () => {
    const cost = parseFloat(editCost);
    onUpdate(stop.id, {
      title: editTitle.trim() || stop.title,
      time: editTime.trim() || stop.time,
      estimatedCost: isNaN(cost) ? stop.estimatedCost : cost,
    });
    setIsEditing(false);
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditTitle(stop.title);
    setEditTime(stop.time);
    setEditCost(String(stop.estimatedCost));
  };

  const handleRemove = () => {
    const snapshot = { ...stop };
    onRemove(stop.id);
    toast(
      (t) => (
        <span className="flex items-center gap-3">
          <span style={{ color: "var(--text-primary)" }}>
            Removed <strong>{snapshot.title}</strong>
          </span>
          <button
            className="btn-ghost"
            style={{ padding: "4px 10px", fontSize: "0.75rem" }}
            onClick={() => {
              onUpdate(snapshot.id, snapshot);
              toast.dismiss(t.id);
            }}
          >
            Undo
          </button>
        </span>
      ),
      { duration: 5000, id: `undo-${stop.id}` }
    );
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Delete" && !isEditing) {
      e.preventDefault();
      handleRemove();
    }
    if (e.key === "Enter" && !isEditing) {
      e.preventDefault();
      handleStartEdit();
    }
  };

  return (
    <div ref={setNodeRef} style={style}>
      <motion.div
        className={`stop-card route-stop ${isFocused ? "ring-2" : ""}`}
        style={
          isFocused
            ? { "--tw-ring-color": "var(--accent)", outline: "2px solid var(--accent)" } as React.CSSProperties
            : undefined
        }
        layout
        initial={{ opacity: 0, x: -8 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 8, height: 0, marginBottom: 0 }}
        transition={{ duration: 0.2 }}
        tabIndex={0}
        onFocus={onFocus}
        onKeyDown={handleKeyDown}
        role="listitem"
        aria-label={`Stop: ${stop.title}`}
      >
        <div className="flex items-start gap-3">
          {/* Drag handle */}
          <button
            className="flex-shrink-0 mt-1 cursor-grab active:cursor-grabbing touch-none"
            style={{ color: "var(--border-dashed)", padding: "0 2px" }}
            {...attributes}
            {...listeners}
            aria-label="Drag to reorder"
            tabIndex={-1}
          >
            <GripVertical size={16} />
          </button>

          {/* Content */}
          <div className="flex-1 min-w-0">
            {isEditing ? (
              <div className="space-y-2">
                <input
                  ref={titleRef}
                  className="input-field text-sm"
                  style={{ padding: "6px 10px", marginBottom: 0 }}
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSave();
                    if (e.key === "Escape") handleCancel();
                  }}
                  aria-label="Edit stop title"
                />
                <div className="flex gap-2">
                  <input
                    className="input-field text-sm"
                    style={{ padding: "6px 10px", flex: 1 }}
                    value={editTime}
                    onChange={(e) => setEditTime(e.target.value)}
                    placeholder="09:00 AM"
                    aria-label="Edit time"
                  />
                  <input
                    className="input-field text-sm"
                    style={{ padding: "6px 10px", flex: 1 }}
                    value={editCost}
                    onChange={(e) => setEditCost(e.target.value)}
                    type="number"
                    min={0}
                    placeholder="Cost"
                    aria-label="Edit cost"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    className="btn-primary flex items-center gap-1"
                    style={{ padding: "6px 14px", fontSize: "0.8rem" }}
                    onClick={handleSave}
                  >
                    <Check size={13} /> Save
                  </button>
                  <button
                    className="btn-ghost flex items-center gap-1"
                    style={{ padding: "6px 14px", fontSize: "0.8rem" }}
                    onClick={handleCancel}
                  >
                    <X size={13} /> Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h4
                    className="font-semibold text-sm leading-snug"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {stop.title}
                  </h4>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button
                      id={`edit-stop-${stop.id}`}
                      className="btn-ghost p-1"
                      style={{ borderRadius: 6, border: "none" }}
                      onClick={handleStartEdit}
                      aria-label="Edit stop"
                    >
                      <Edit3 size={13} />
                    </button>
                    <button
                      id={`remove-stop-${stop.id}`}
                      className="btn-ghost p-1"
                      style={{
                        borderRadius: 6,
                        border: "none",
                        color: "var(--terracotta)",
                      }}
                      onClick={handleRemove}
                      aria-label="Remove stop"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                <p
                  className="text-xs mb-2 leading-relaxed"
                  style={{ color: "var(--text-muted)" }}
                >
                  {stop.description}
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Category badge */}
                  <span
                    className="category-badge"
                    style={{
                      background: `${meta.color}18`,
                      color: meta.color,
                      border: `1px solid ${meta.color}30`,
                    }}
                  >
                    {meta.label}
                  </span>

                  {/* Time */}
                  <span
                    className="flex items-center gap-1 text-xs"
                    style={{ color: "var(--text-muted)" }}
                  >
                    <Clock size={11} />
                    {stop.time} · {stop.durationMinutes}min
                  </span>

                  {/* Cost */}
                  <span
                    className="flex items-center gap-1 text-xs font-semibold"
                    style={{ color: "var(--sage)" }}
                  >
                    <IndianRupee size={12} />
                    {stop.estimatedCost.toLocaleString()}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
