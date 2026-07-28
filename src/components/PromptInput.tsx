import { useRef, useState, KeyboardEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Sparkles, RefreshCw } from "lucide-react";
import { Itinerary } from "../schemas/itinerary";

const EXAMPLE_CHIPS = [
  "5 days Goa, beaches & food, Dec",
  "3 days Paris, romantic trip",
  "7 days Japan, first timer",
  "4 days Rajasthan, heritage",
  "Weekend Coorg, solo trek",
];

interface PromptInputProps {
  onSubmit: (prompt: string, currentItinerary?: Itinerary, refinement?: string) => void;
  isLoading: boolean;
  initialValue?: string;
  currentItinerary?: Itinerary | null;
  mode?: "plan" | "refine";
}

export function PromptInput({
  onSubmit,
  isLoading,
  initialValue = "",
  currentItinerary,
  mode = "plan",
}: PromptInputProps) {
  const [value, setValue] = useState(initialValue);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = () => {
    if (!value.trim() || isLoading) return;
    if (mode === "refine" && currentItinerary) {
      onSubmit(value, currentItinerary, value);
    } else {
      onSubmit(value);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleChip = (chip: string) => {
    setValue(chip);
    textareaRef.current?.focus();
  };

  if (mode === "refine") {
    return (
      <div
        className="rounded-2xl p-5"
        style={{ background: "var(--bg-surface)", border: "1px solid var(--border)" }}
      >
        <div className="flex items-center gap-2 mb-3">
          <RefreshCw size={16} style={{ color: "var(--accent)" }} />
          <span className="text-sm font-semibold" style={{ color: "var(--text-secondary)" }}>
            Refine your itinerary
          </span>
        </div>
        <div className="flex gap-2">
          <textarea
            ref={textareaRef}
            className="input-field"
            style={{ minHeight: 60, resize: "none" }}
            placeholder="Make day 2 more budget-friendly… Add a beach day… Remove activities after 8 PM…"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
          />
          <button
            className="btn-primary"
            style={{ alignSelf: "flex-end", minWidth: 80 }}
            onClick={handleSubmit}
            disabled={isLoading || !value.trim()}
          >
            {isLoading ? (
              <motion.span animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}>
                ↻
              </motion.span>
            ) : (
              "Update"
            )}
          </button>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      className="w-full"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      {/* Chips */}
      <AnimatePresence>
        {!isLoading && (
          <motion.div
            className="flex flex-wrap gap-2 mb-3"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {EXAMPLE_CHIPS.map((chip) => (
              <button
                key={chip}
                className="prompt-chip"
                onClick={() => handleChip(chip)}
                tabIndex={0}
              >
                <Sparkles size={10} />
                {chip}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex gap-3 items-end">
        <div className="flex-1 relative">
          <textarea
            id="trip-prompt-input"
            ref={textareaRef}
            className="input-field pr-4"
            style={{ minHeight: 100 }}
            placeholder="Describe your dream trip… e.g. '5 days in Goa, budget traveler, love beaches and seafood, traveling with a friend in December'"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
            aria-label="Trip description"
          />
          {value && (
            <div
              className="absolute bottom-3 right-3 text-xs"
              style={{ color: "var(--text-muted)" }}
            >
              ⌘↵ to send
            </div>
          )}
        </div>
        <motion.button
          id="plan-trip-btn"
          className="btn-primary flex items-center gap-2"
          style={{ minWidth: 140, justifyContent: "center" }}
          onClick={handleSubmit}
          disabled={isLoading || !value.trim()}
          whileTap={{ scale: 0.97 }}
        >
          {isLoading ? (
            <>
              <motion.span
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              >
                ↻
              </motion.span>
              Planning…
            </>
          ) : (
            <>
              <Send size={16} />
              Plan my trip
            </>
          )}
        </motion.button>
      </div>
    </motion.div>
  );
}
