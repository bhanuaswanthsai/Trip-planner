import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Moon, Sun } from "lucide-react";

const DARK_KEY = "trip-planner-dark-mode";

export function DarkModeToggle() {
  const [dark, setDark] = useState(() => {
    try {
      return localStorage.getItem(DARK_KEY) === "true";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    try {
      localStorage.setItem(DARK_KEY, String(dark));
    } catch {}
  }, [dark]);

  return (
    <motion.button
      id="dark-mode-toggle"
      className="btn-ghost flex items-center gap-2"
      style={{ padding: "8px 14px", borderRadius: 99 }}
      onClick={() => setDark((v) => !v)}
      whileTap={{ scale: 0.95 }}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
    >
      <motion.span
        key={dark ? "moon" : "sun"}
        initial={{ rotate: -30, opacity: 0 }}
        animate={{ rotate: 0, opacity: 1 }}
        transition={{ duration: 0.25 }}
      >
        {dark ? <Sun size={16} /> : <Moon size={16} />}
      </motion.span>
      <span className="text-sm hidden sm:inline">{dark ? "Light" : "Dark"}</span>
    </motion.button>
  );
}

export function useDarkMode() {
  const [dark, setDark] = useState(() => {
    try {
      return localStorage.getItem(DARK_KEY) === "true";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  return { dark };
}
