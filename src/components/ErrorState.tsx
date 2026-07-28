import { motion } from "framer-motion";
import { AlertTriangle, RefreshCw, Clock, WifiOff, FileX } from "lucide-react";

interface ErrorStateProps {
  code: string;
  message: string;
  onRetry: () => void;
}

const ERROR_CONFIG: Record<
  string,
  { icon: React.ReactNode; title: string; color: string }
> = {
  TIMEOUT: {
    icon: <Clock size={32} />,
    title: "This is taking too long",
    color: "#C9A84C",
  },
  NETWORK: {
    icon: <WifiOff size={32} />,
    title: "Connection issue",
    color: "#8B7355",
  },
  INVALID_SHAPE: {
    icon: <FileX size={32} />,
    title: "AI returned unexpected format",
    color: "#E5633F",
  },
  MODEL_ERROR: {
    icon: <AlertTriangle size={32} />,
    title: "AI service unavailable",
    color: "#E5633F",
  },
};

export function ErrorState({ code, message, onRetry }: ErrorStateProps) {
  const config = ERROR_CONFIG[code] ?? {
    icon: <AlertTriangle size={32} />,
    title: "Something went wrong",
    color: "#E5633F",
  };

  return (
    <motion.div
      className="flex flex-col items-center justify-center text-center px-6 py-12"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
    >
      <div
        className="w-20 h-20 rounded-full flex items-center justify-center mb-6"
        style={{
          background: `${config.color}18`,
          color: config.color,
          border: `2px solid ${config.color}30`,
        }}
      >
        {config.icon}
      </div>

      <h2 className="font-display text-2xl font-bold mb-2" style={{ color: "var(--ink)" }}>
        {config.title}
      </h2>

      <p className="text-sm mb-2" style={{ color: "var(--text-muted)", maxWidth: 400 }}>
        {message}
      </p>

      {/* Error code badge */}
      <div
        className="inline-block px-3 py-1 rounded-full text-xs font-mono mb-8"
        style={{
          background: `${config.color}12`,
          color: config.color,
          border: `1px solid ${config.color}30`,
        }}
      >
        Error: {code}
      </div>

      <motion.button
        id="retry-btn"
        className="btn-primary flex items-center gap-2"
        onClick={onRetry}
        whileTap={{ scale: 0.97 }}
      >
        <RefreshCw size={16} />
        Retry
      </motion.button>

      {code === "INVALID_SHAPE" && (
        <p className="text-xs mt-4" style={{ color: "var(--text-muted)" }}>
          The AI returned data we couldn't parse — even after a repair attempt.
          <br />
          Try rephrasing your trip description.
        </p>
      )}
    </motion.div>
  );
}
