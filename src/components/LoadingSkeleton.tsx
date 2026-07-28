import { motion } from "framer-motion";

export function LoadingSkeleton() {
  const shimmerCard = (
    <div
      className="boarding-pass mb-4 overflow-hidden"
      style={{ background: "var(--bg-card)", padding: 24 }}
    >
      {/* Day header */}
      <div className="flex items-center gap-4 mb-5">
        <div className="skeleton w-12 h-12 rounded-full" />
        <div className="flex-1 space-y-2">
          <div className="skeleton h-5 rounded" style={{ width: "60%" }} />
          <div className="skeleton h-3 rounded" style={{ width: "40%" }} />
        </div>
      </div>

      {/* Perforation */}
      <hr className="perforation mb-5" />

      {/* Stops */}
      <div className="route-line space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="route-stop stop-card">
            <div className="flex items-start gap-3">
              <div className="skeleton w-16 h-4 rounded flex-shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-4 rounded" style={{ width: "70%" }} />
                <div className="skeleton h-3 rounded" style={{ width: "90%" }} />
                <div className="skeleton h-3 rounded" style={{ width: "50%" }} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="w-full max-w-3xl mx-auto">
      {/* Header skeleton */}
      <div className="mb-8 text-center">
        <div className="skeleton h-8 rounded mx-auto mb-3" style={{ width: "50%" }} />
        <div className="skeleton h-4 rounded mx-auto" style={{ width: "30%" }} />
      </div>

      {/* Day card skeletons with stagger */}
      {[1, 2, 3].map((i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.15, duration: 0.4 }}
        >
          {shimmerCard}
        </motion.div>
      ))}
    </div>
  );
}
