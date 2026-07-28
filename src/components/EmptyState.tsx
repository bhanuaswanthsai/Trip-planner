import { motion } from "framer-motion";
import { Compass, MapPin, Zap } from "lucide-react";

interface EmptyStateProps {
  onSelectPrompt: (prompt: string) => void;
}

const EXAMPLE_PROMPTS = [
  "5 days in Goa, budget traveler, love beaches & seafood, Dec with a friend",
  "3 days in Paris, romantic anniversary trip, splurge-worthy restaurants & art",
  "7 days Japan — Tokyo → Kyoto, first timer, obsessed with anime & ramen",
  "4 days Rajasthan, heritage hotels, camel safari, photographer at heart",
  "Weekend in Coorg, solo backpacker, coffee estates & trekking",
  "10 days Southeast Asia — Bangkok, Chiang Mai, Hoi An, budget ₹80k total",
];

export function EmptyState({ onSelectPrompt }: EmptyStateProps) {
  return (
    <motion.div
      className="flex flex-col items-center justify-center text-center px-6 py-16 max-w-2xl mx-auto"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
    >
      {/* Illustration */}
      <motion.div
        className="relative mb-10"
        animate={{ y: [0, -8, 0] }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
      >
        <div
          className="w-32 h-32 rounded-full flex items-center justify-center text-6xl"
          style={{
            background: "linear-gradient(135deg, rgba(229,99,63,0.15), rgba(201,168,76,0.15))",
            border: "2px solid rgba(229,99,63,0.2)",
          }}
        >
          ✈️
        </div>
        <motion.div
          className="absolute -top-2 -right-2 w-10 h-10 rounded-full flex items-center justify-center text-xl"
          style={{ background: "var(--accent)", boxShadow: "0 4px 14px rgba(229,99,63,0.4)" }}
          animate={{ rotate: [0, 15, -15, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        >
          <MapPin size={18} color="white" />
        </motion.div>
        <motion.div
          className="absolute -bottom-1 -left-3 w-8 h-8 rounded-full flex items-center justify-center"
          style={{ background: "var(--gold)", boxShadow: "0 4px 12px rgba(201,168,76,0.4)" }}
          animate={{ scale: [1, 1.2, 1] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut", delay: 1 }}
        >
          <Zap size={14} color="white" />
        </motion.div>
      </motion.div>

      {/* Heading */}
      <h1
        className="font-display text-4xl md:text-5xl font-bold mb-3"
        style={{ color: "var(--ink)", lineHeight: 1.2 }}
      >
        Your next adventure,
        <br />
        <span style={{ color: "var(--terracotta)" }}>planned in seconds.</span>
      </h1>

      <p className="text-lg mb-10" style={{ color: "var(--text-muted)", maxWidth: 480 }}>
        Describe your dream trip in plain English. Get a beautiful, editable
        day-by-day itinerary — powered by AI, shaped by you.
      </p>

      {/* Feature pills */}
      <div className="flex flex-wrap gap-3 justify-center mb-10">
        {[
          { icon: "🗺️", label: "Day-by-day itinerary" },
          { icon: "💰", label: "Budget breakdown" },
          { icon: "🎒", label: "Packing checklist" },
          { icon: "✏️", label: "Fully editable" },
        ].map((f) => (
          <div
            key={f.label}
            className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium"
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
              color: "var(--text-secondary)",
            }}
          >
            <span>{f.icon}</span>
            {f.label}
          </div>
        ))}
      </div>

      {/* Prompt chips */}
      <div className="w-full">
        <div
          className="flex items-center gap-2 mb-4"
          style={{ color: "var(--text-muted)" }}
        >
          <Compass size={14} />
          <span className="text-sm font-medium uppercase tracking-wide">
            Try an example
          </span>
        </div>
        <div className="flex flex-wrap gap-2 justify-center">
          {EXAMPLE_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              className="prompt-chip"
              onClick={() => onSelectPrompt(prompt)}
            >
              {prompt.length > 50 ? prompt.slice(0, 50) + "…" : prompt}
            </button>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
