import { motion, AnimatePresence } from "framer-motion";
import { Bookmark, Calendar, MapPin, Trash2, X } from "lucide-react";
import { SavedSession } from "../hooks/useLocalSessions";

interface SavedTripsProps {
  sessions: SavedSession[];
  onLoad: (id: string) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export function SavedTrips({ sessions, onLoad, onDelete, onClose }: SavedTripsProps) {
  return (
    <motion.div
      className="fixed inset-0 z-50 flex"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{ background: "rgba(20,33,61,0.5)", backdropFilter: "blur(4px)" }}
      onClick={onClose}
    >
      <motion.div
        className="ml-auto h-full w-full max-w-sm overflow-y-auto"
        style={{ background: "var(--bg-card)", boxShadow: "-8px 0 40px rgba(20,33,61,0.2)" }}
        initial={{ x: 400 }}
        animate={{ x: 0 }}
        exit={{ x: 400 }}
        transition={{ type: "spring", damping: 28, stiffness: 280 }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-6 py-5"
          style={{ borderBottom: "1px solid var(--border)" }}
        >
          <div className="flex items-center gap-2">
            <Bookmark size={18} style={{ color: "var(--accent)" }} />
            <h2 className="font-display font-bold text-xl" style={{ color: "var(--text-primary)" }}>
              My Trips
            </h2>
          </div>
          <button
            className="btn-ghost"
            style={{ padding: "6px", borderRadius: 8, border: "none" }}
            onClick={onClose}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Session list */}
        <div className="p-4 space-y-3">
          <AnimatePresence>
            {sessions.length === 0 ? (
              <motion.div
                className="text-center py-16"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <div className="text-5xl mb-4">🗺️</div>
                <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                  No saved trips yet.
                  <br />
                  Plan a trip and save it here!
                </p>
              </motion.div>
            ) : (
              sessions.map((session, i) => (
                <motion.div
                  key={session.id}
                  className="boarding-pass p-4 cursor-pointer"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ delay: i * 0.05 }}
                  onClick={() => {
                    onLoad(session.id);
                    onClose();
                  }}
                  style={{ paddingLeft: 20 }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <h3
                        className="font-display font-semibold text-base leading-snug truncate"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {session.tripTitle}
                      </h3>
                      <div className="flex items-center gap-3 mt-1.5">
                        <span
                          className="flex items-center gap-1 text-xs"
                          style={{ color: "var(--text-muted)" }}
                        >
                          <MapPin size={11} />
                          {session.destination}
                        </span>
                        <span
                          className="flex items-center gap-1 text-xs"
                          style={{ color: "var(--text-muted)" }}
                        >
                          <Calendar size={11} />
                          {session.totalDays} days
                        </span>
                      </div>
                      <div className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
                        Saved {new Date(session.savedAt).toLocaleDateString()}
                      </div>
                    </div>
                    <button
                      className="btn-ghost flex-shrink-0"
                      style={{
                        padding: "4px",
                        border: "none",
                        borderRadius: 6,
                        color: "var(--text-muted)",
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(session.id);
                      }}
                      aria-label="Delete trip"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
}
