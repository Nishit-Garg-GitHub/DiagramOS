"use client";
import { useState } from "react";
import { motion } from "motion/react";
import { Languages } from "lucide-react";
const labels = {
  English: ["White light", "Glass prism", "Spectrum"],
  हिन्दी: ["श्वेत प्रकाश", "काँच का प्रिज़्म", "वर्णक्रम"],
  Español: ["Luz blanca", "Prisma de vidrio", "Espectro"],
};
export function Prism() {
  const [lang, set] = useState<keyof typeof labels>("English");
  const [light, prism, spectrum] = labels[lang];
  return (
    <div className="prism">
      <svg
        viewBox="0 0 600 390"
        role="img"
        aria-label="Illustration of light dispersion through a glass prism"
      >
        <defs>
          <linearGradient id="glass" x2="0.8" y2="1">
            <stop stopColor="#acbaff" stopOpacity=".86" />
            <stop offset=".47" stopColor="#f0faff" stopOpacity=".8" />
            <stop offset="1" stopColor="#829dff" stopOpacity=".65" />
          </linearGradient>
          <linearGradient id="side" x2=".85" y2=".35">
            <stop stopColor="#cecaff" />
            <stop offset="1" stopColor="#7d8cf1" />
          </linearGradient>
          <filter id="soft">
            <feGaussianBlur stdDeviation="9" />
          </filter>
        </defs>
        <g stroke="#7986ae" strokeDasharray="4 5" opacity=".55">
          <path d="M54 196H550M263 35V350M84 294H525" />
        </g>
        <ellipse
          cx="290"
          cy="300"
          rx="137"
          ry="12"
          fill="#6576d4"
          opacity=".2"
          filter="url(#soft)"
        />
        <g stroke="#5666ca" strokeWidth="1.6" strokeLinejoin="round">
          <path d="M263 67L324 43 455 262 393 294Z" fill="url(#side)" />
          <path
            d="M135 294L197 262H455L393 294Z"
            fill="#839bfa"
            fillOpacity=".55"
          />
          <path
            d="M263 67L324 43 197 262 135 294Z"
            fill="#bacbff"
            fillOpacity=".6"
          />
          <path d="M263 67L135 294H393Z" fill="url(#glass)" />
          <path
            d="M263 72L141 290H385Z"
            fill="none"
            stroke="white"
            opacity=".8"
          />
        </g>
        <path
          d="M30 240L199 180"
          stroke="#91a6e9"
          strokeWidth="12"
          filter="url(#soft)"
        />
        <path d="M30 240L199 180" stroke="#778bd5" strokeWidth="8" />
        <path d="M30 240L199 180" stroke="white" strokeWidth="5" />
        {[
          "#f43f5e",
          "#ff8133",
          "#facc15",
          "#28c982",
          "#1fbbea",
          "#4264ed",
          "#8b49e7",
        ].map((color, i) => (
          <path
            key={color}
            d={`M198 177 L${328 + i * 2} ${181 + i * 3} L572 ${222 + i * 14} v10 L${330 + i * 2} ${185 + i * 3} L198 183Z`}
            fill={color}
            opacity=".93"
          />
        ))}
        <path
          d="M198 180L333 191"
          stroke="white"
          strokeWidth="4"
          opacity=".8"
        />
        <g stroke="currentColor" fill="none" strokeWidth="1.2">
          <path d="M94 217V158H75M477 224V158H498M273 278V338H300" />
        </g>
        {[
          [94, 217],
          [477, 224],
          [273, 278],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="3.5" fill="currentColor" />
        ))}
        <motion.g
          key={lang}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          fill="currentColor"
          fontSize="17"
          fontWeight="550"
        >
          <text x="19" y="144">
            {light}
          </text>
          <text x="461" y="144">
            {spectrum}
          </text>
          <text x="310" y="344">
            {prism}
          </text>
        </motion.g>
      </svg>
      <div className="switcher">
        <Languages size={17} />
        {(Object.keys(labels) as (keyof typeof labels)[]).map((l) => (
          <button key={l} aria-pressed={l === lang} onClick={() => set(l)}>
            {l}
          </button>
        ))}
      </div>
      <small>Interactive illustration · Hand-authored labels</small>
    </div>
  );
}
