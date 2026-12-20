"use client";

import { useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { motion } from "framer-motion";

/* ─── Particle cloud ─────────────────────────────────── */
const N = 480;
type Mouse = { x: number; y: number };

function ParticleCloud({ mouseRef }: { mouseRef: React.RefObject<Mouse> }) {
  const groupRef = useRef<THREE.Group>(null!);
  const ptsRef   = useRef<THREE.Points>(null!);

  const { geometry, base } = useMemo(() => {
    const pos = new Float32Array(N * 3);
    const col = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      pos[i * 3]     = (Math.random() - 0.5) * 20;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 12;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 14 - 4;
      const r = Math.random();
      // Scana palette: indigo, violet, pink, amber
      if (r < 0.35)       { col[i*3]=0.388; col[i*3+1]=0.400; col[i*3+2]=0.945; }
      else if (r < 0.60)  { col[i*3]=0.659; col[i*3+1]=0.333; col[i*3+2]=0.969; }
      else if (r < 0.85)  { col[i*3]=0.925; col[i*3+1]=0.282; col[i*3+2]=0.600; }
      else                { col[i*3]=0.961; col[i*3+1]=0.620; col[i*3+2]=0.043; }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color",    new THREE.BufferAttribute(col, 3));
    return { geometry: geo, base: Float32Array.from(pos) };
  }, []);

  useFrame(({ clock }) => {
    if (!groupRef.current || !ptsRef.current) return;
    const t  = clock.getElapsedTime() * 0.18;
    const mx = mouseRef.current?.x ?? 0;
    const my = mouseRef.current?.y ?? 0;

    groupRef.current.rotation.y += (mx * 0.3  - groupRef.current.rotation.y) * 0.04;
    groupRef.current.rotation.x += (-my * 0.15 - groupRef.current.rotation.x) * 0.04;

    const pos = ptsRef.current.geometry.attributes.position as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    for (let i = 0; i < N; i++) {
      const bx = base[i*3], by = base[i*3+1], bz = base[i*3+2];
      arr[i*3]     = bx + Math.sin(t + by * 0.5) * 0.45;
      arr[i*3 + 1] = by + Math.cos(t + bx * 0.4) * 0.32;
      arr[i*3 + 2] = bz + Math.sin(t * 0.7 + bz * 0.35) * 0.35;
    }
    pos.needsUpdate = true;
  });

  return (
    <group ref={groupRef}>
      <points ref={ptsRef} geometry={geometry}>
        <pointsMaterial size={0.055} vertexColors transparent opacity={0.7} sizeAttenuation />
      </points>
    </group>
  );
}

/* ─── App preview card data ──────────────────────────── */
const CARDS = [
  {
    img:   "https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=700&h=440&fit=crop&auto=format",
    tag:   "WARRANTY",
    title: "Claim filed in 60 seconds",
    body:  "AI handles the entire claim flow — no human agents, no hold times.",
  },
  {
    img:   "https://images.unsplash.com/photo-1574269909862-7e1d70bb8078?w=700&h=440&fit=crop&auto=format",
    tag:   "APPLIANCES",
    title: "Every SKU. Every brand.",
    body:  "QR codes auto-generated per product. Customers scan once, support starts instantly.",
  },
  {
    img:   "https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?w=700&h=440&fit=crop&auto=format",
    tag:   "SUPPORT",
    title: "AI support, always on",
    body:  "Troubleshooting, manuals, spare parts — answered instantly from any appliance QR.",
  },
];

/* ─── Base card transform per index ─────────────────── */
const BASE_TRANSFORMS = [
  "rotate(-5deg) translateY(28px)",
  "rotate(0deg)  translateY(0px) scale(1.04)",
  "rotate(5deg)  translateY(28px)",
];

/* ─── Section ────────────────────────────────────────── */
export function ParticleWaveSection() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const mouseRef   = useRef<Mouse>({ x: 0, y: 0 });

  /* one ref per card for direct DOM mutation — no re-renders */
  const cardRef0 = useRef<HTMLDivElement>(null);
  const cardRef1 = useRef<HTMLDivElement>(null);
  const cardRef2 = useRef<HTMLDivElement>(null);
  const cardRefs = [cardRef0, cardRef1, cardRef2];

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = sectionRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = (e.clientX - rect.left) / rect.width  * 2 - 1; // −1 … +1
    const ny = (e.clientY - rect.top)  / rect.height * 2 - 1;
    mouseRef.current = { x: nx, y: ny };

    cardRefs.forEach((ref, i) => {
      if (!ref.current) return;
      const pull     = i === 1 ? 0.45 : 0.85;
      const tiltX    = -ny * 9 * pull;
      const tiltY    =  nx * 11 * pull;
      const baseY    = i === 1 ? 0 : 28;
      const baseR    = i === 0 ? -5 : i === 2 ? 5 : 0;
      const baseS    = i === 1 ? 1.04 : 1;
      ref.current.style.transition = "transform 0.08s linear";
      ref.current.style.transform  =
        `rotate(${baseR}deg) translateY(${baseY}px) scale(${baseS}) perspective(900px) rotateX(${tiltX}deg) rotateY(${tiltY}deg)`;
    });
  };

  const handleMouseLeave = () => {
    mouseRef.current = { x: 0, y: 0 };
    cardRefs.forEach((ref, i) => {
      if (!ref.current) return;
      ref.current.style.transition = "transform 0.7s cubic-bezier(0.22,1,0.36,1)";
      ref.current.style.transform  = BASE_TRANSFORMS[i];
    });
  };

  const stats = [
    { val: "2.4M+",  label: "CONNECTED DEVICES" },
    { val: "< 60s",  label: "CLAIM RESOLUTION"  },
    { val: "99.98%", label: "UPTIME SLA"         },
  ];

  return (
    <section
      ref={sectionRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        background: "var(--sec-features)",
        borderBottom:    "1px dashed #DDD6FE",
        fontFamily:      "'Plus Jakarta Sans', sans-serif",
        overflow:        "hidden",
      }}
    >
      {/* ── Header ── */}
      <div className="px-6 md:px-10 pt-24 pb-12" style={{ borderBottom: "1px dashed #DDD6FE" }}>
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          style={{ fontSize: "10px", color: "#5B5B7E", letterSpacing: "0.12em", marginBottom: "16px" }}
        >
          PLATFORM PREVIEW
        </motion.p>
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <motion.h2
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.05, duration: 0.5, ease: "easeOut" }}
            style={{ fontSize: "clamp(28px, 4.5vw, 41px)", fontWeight: 500, lineHeight: 1.0, color: "#1E1B4B", maxWidth: "16ch", margin: 0 }}
          >
            Every device. Connected. Alive.
          </motion.h2>
          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.12 }}
            style={{ fontSize: "14px", lineHeight: 1.6, color: "#5B5B7E", maxWidth: "40ch", margin: 0 }}
          >
            Move your cursor — the cards tilt, the particles drift.
            Each view is a live module inside Scana.
          </motion.p>
        </div>
      </div>

      {/* ── 3D area: canvas bg + HTML cards overlay ── */}
      <div style={{ position: "relative", height: "520px", overflow: "hidden" }}>

        {/* WebGL particle cloud — background only */}
        <Canvas
          camera={{ position: [0, 0, 9], fov: 55 }}
          gl={{ antialias: true, alpha: true }}
          style={{ position: "absolute", inset: 0, background: "var(--sec-hero)" }}
        >
          <ParticleCloud mouseRef={mouseRef} />
        </Canvas>

        {/* Vignette so edges fade to #F7F5FF */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(ellipse 75% 75% at 50% 50%, transparent 40%, #F7F5FF 100%)",
            pointerEvents: "none",
          }}
        />

        {/* HTML cards — crisp, CSS-rendered, perspective fan */}
        <div
          style={{
            position:       "absolute",
            inset:          0,
            display:        "flex",
            alignItems:     "center",
            justifyContent: "center",
            gap:            "18px",
            padding:        "0 24px",
          }}
        >
          {CARDS.map((card, i) => (
            <div
              key={card.tag}
              ref={cardRefs[i]}
              style={{
                width:          "clamp(220px, 22vw, 290px)",
                flexShrink:     0,
                transform:      BASE_TRANSFORMS[i],
                willChange:     "transform",
                // ORYZO card surface
                background:     "rgba(247, 245, 255, 0.82)",
                border:         "1px solid #DDD6FE",
                borderRadius:   "14px",
                overflow:       "hidden",
                // No box-shadow per ORYZO spec
              }}
            >
              {/* Image */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={card.img}
                alt={card.title}
                draggable={false}
                style={{
                  width:      "100%",
                  aspectRatio: "16/10",
                  objectFit:  "cover",
                  display:    "block",
                  borderBottom: "1px solid #DDD6FE",
                }}
              />

              {/* Card body */}
              <div style={{ padding: "14px 16px 18px" }}>
                <p style={{ fontSize: "9px", color: "#DB2777", letterSpacing: "0.14em", margin: "0 0 6px" }}>
                  {card.tag}
                </p>
                <p style={{ fontSize: "14px", fontWeight: 500, color: "#1E1B4B", margin: "0 0 6px", lineHeight: 1.2 }}>
                  {card.title}
                </p>
                <p style={{ fontSize: "12px", color: "#5B5B7E", lineHeight: 1.5, margin: 0 }}>
                  {card.body}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Stats row ── */}
      <div className="grid grid-cols-3" style={{ borderTop: "1px dashed #DDD6FE" }}>
        {stats.map(({ val, label }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.08, duration: 0.45, ease: "easeOut" }}
            style={{
              padding:     "32px",
              borderRight: i < 2 ? "1px dashed #DDD6FE" : undefined,
            }}
          >
            <p style={{ fontSize: "clamp(20px, 2.8vw, 32px)", fontWeight: 500, color: "#1E1B4B", margin: "0 0 6px" }}>
              {val}
            </p>
            <p style={{ fontSize: "10px", color: "#5B5B7E", letterSpacing: "0.12em", margin: 0 }}>
              {label}
            </p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
