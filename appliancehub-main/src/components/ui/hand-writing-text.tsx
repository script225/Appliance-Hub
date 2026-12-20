"use client";

import { motion } from "framer-motion";

interface HandWrittenTitleProps {
  title?: string;
  subtitle?: string;
}

function HandWrittenTitle({
  title = "ApplicationHub",
  subtitle = "Optional subtitle",
}: HandWrittenTitleProps) {
  const draw = {
    hidden: { pathLength: 0, opacity: 0 },
    visible: {
      pathLength: 1,
      opacity: 1,
      transition: {
        pathLength: { duration: 2.5, ease: [0.43, 0.13, 0.23, 0.96] as [number, number, number, number] },
        opacity: { duration: 0.5 },
      },
    },
  };

  return (
    <div
      className="relative w-full max-w-4xl mx-auto py-24 flex flex-col items-center justify-center"
      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
    >
      {/* Faint orbit ring */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <motion.svg
          width="480"
          height="480"
          viewBox="0 0 480 480"
          initial="hidden"
          animate="visible"
        >
          <title>Scana intro</title>
          <motion.circle
            cx="240" cy="240" r="200"
            fill="none"
            strokeWidth="1.6"
            stroke="#A78BFA"
            strokeDasharray="4 6"
            variants={draw}
          />
        </motion.svg>
      </div>

      <div className="relative text-center z-10 flex flex-col items-center gap-5">
        <motion.p
          style={{ fontSize: "10px", color: "#5B5B7E", letterSpacing: "0.18em" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.6 }}
        >
          AI APPLIANCE PLATFORM
        </motion.p>
        <motion.h1
          className="scana-wordmark"
          style={{
            fontSize: "clamp(48px, 9vw, 88px)",
            fontWeight: 800,
            lineHeight: 1,
            letterSpacing: "normal",
            margin: 0,
          }}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.7, ease: "easeOut" }}
        >
          {title}
        </motion.h1>
        {subtitle && (
          <motion.p
            style={{ fontSize: "14px", color: "#5B5B7E", letterSpacing: "0.04em" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.0, duration: 0.7 }}
          >
            {subtitle}
          </motion.p>
        )}
      </div>
    </div>
  );
}

export { HandWrittenTitle };
