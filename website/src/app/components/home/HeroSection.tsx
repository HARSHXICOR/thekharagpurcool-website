import { useEffect, useRef } from "react";
import { animate, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { ArrowRight, Clapperboard, Eye, MapPin, Sparkles } from "lucide-react";
import { ImageWithFallback } from "../figma/ImageWithFallback";
import type { InstagramStats } from "@/lib/content";
import { formatCompact } from "@/lib/format";

/** Counts up from 0 on first render; jumps straight to the value when Reduce Motion is on. */
function CountUp({ value, format }: { value: number; format: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (reduceMotion) {
      node.textContent = format(value);
      return;
    }
    const controls = animate(0, value, {
      duration: 1.8,
      delay: 0.5,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => {
        node.textContent = format(Math.round(latest));
      },
    });
    return () => controls.stop();
  }, [value, format, reduceMotion]);

  return (
    <>
      <span ref={ref} aria-hidden="true">
        {format(value)}
      </span>
      <span className="sr-only">{value.toLocaleString("en-IN")}</span>
    </>
  );
}

const formatExact = (n: number) => n.toLocaleString("en-IN");

export function HeroSection({ stats }: { stats: InstagramStats | null }) {
  // Every reel is a paid collaboration, so the reel count from Meta is the brand count.
  const brands = typeof stats?.reelsCount === "number" ? stats.reelsCount.toLocaleString("en-IN") : null;
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-28 pb-28">
      {/* Animated Background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-teal-500/20 rounded-full blur-3xl animate-pulse delay-1000" />
        <div className="absolute top-1/2 left-1/2 w-96 h-96 bg-yellow-500/10 rounded-full blur-3xl animate-pulse delay-2000" />
      </div>

      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-5xl mx-auto text-center">
          {/* Trust pill: flowing gradient outline + live tag */}
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.6 }}
            className="border-flow inline-flex rounded-full p-[1.5px] mb-8 shadow-[0_0_40px_-8px_rgba(168,85,247,0.6)]"
          >
            <span className="inline-flex items-center gap-3 rounded-full bg-[#0d0d14] pl-2 pr-5 py-2 text-sm md:text-base">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-green-500/15 px-2.5 py-1 text-xs font-semibold tracking-wide text-green-400">
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75 animate-ping motion-reduce:animate-none" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-green-400" />
                </span>
                LIVE
              </span>
              <Sparkles size={16} className="text-yellow-400 shrink-0" aria-hidden="true" />
              <span>
                Trusted by{" "}
                {brands && <span className="text-gradient font-bold text-lg md:text-xl">{brands}+</span>}{" "}
                Brands &amp; Collaborators
              </span>
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-5xl md:text-7xl lg:text-8xl mb-6 leading-tight tracking-tight"
          >
            The Kharagpur Wala
            <br />
            <span className="text-gradient">Blogger & Creator</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-xl md:text-2xl text-gray-400 mb-12 max-w-4xl mx-auto leading-relaxed"
          >
            The Kharagpur Wala is one of Kharagpur’s leading digital creators and regional influencers, collaborating with major education institutes, automobile brands, restaurants, cafes, fashion stores, and local businesses.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex flex-col sm:flex-row gap-4 justify-center items-center"
          >
            <Link
              href="/contact"
              className="group px-8 py-4 rounded-full gradient-purple-teal hover:glow-purple transition-all flex items-center gap-2"
            >
              Book Free Strategy Call
              <ArrowRight
                size={20}
                className="group-hover:translate-x-1 transition-transform"
              />
            </Link>
            <Link
              href="/portfolio"
              className="px-8 py-4 rounded-full glass-light hover:glass transition-all"
            >
              View Case Studies
            </Link>
          </motion.div>

          {/* Live stat cards */}
          <motion.ul
            initial="hidden"
            animate="show"
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.12, delayChildren: 0.4 } } }}
            className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-4xl mx-auto text-left"
          >
            {[
              typeof stats?.reelsCount === "number" && {
                key: "collabs",
                icon: Clapperboard,
                tone: "from-purple-500/30 to-purple-500/5 text-purple-300",
                value: <CountUp value={stats.reelsCount} format={formatExact} />,
                label: "Paid Collaborations",
              },
              typeof stats?.views30d === "number" && {
                key: "reach",
                icon: Eye,
                tone: "from-teal-500/30 to-teal-500/5 text-teal-300",
                value: <CountUp value={stats.views30d} format={formatCompact} />,
                label: "Organic Reach (30d)",
              },
              {
                key: "place",
                icon: MapPin,
                tone: "from-yellow-500/30 to-yellow-500/5 text-yellow-300",
                value: "Kharagpur",
                label: "Paschim Midnapore, WB",
              },
            ]
              .filter((card): card is Exclude<typeof card, false> => Boolean(card))
              .map(({ key, icon: Icon, tone, value, label }) => (
                <motion.li
                  key={key}
                  variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } }}
                  className="group glass rounded-2xl p-4 flex items-center gap-4 border border-white/10 hover:border-white/25 hover:-translate-y-1 motion-reduce:hover:translate-y-0 transition-all duration-300"
                >
                  <span
                    className={`w-12 h-12 shrink-0 rounded-xl bg-gradient-to-br ${tone} flex items-center justify-center`}
                    aria-hidden="true"
                  >
                    <Icon size={22} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-2xl lg:text-3xl font-bold tabular-nums leading-none text-white truncate">
                      {value}
                    </span>
                    <span className="block mt-1.5 text-xs lg:text-sm text-gray-400 truncate">{label}</span>
                  </span>
                </motion.li>
              ))}
          </motion.ul>
        </div>
      </div>

      {/* Scroll Indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.5 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2"
      >
        <div className="w-6 h-10 border-2 border-white/20 rounded-full flex justify-center pt-2">
          <motion.div
            animate={{ y: [0, 12, 0] }}
            transition={{ duration: 1.5, repeat: Infinity }}
            className="w-1.5 h-1.5 bg-white rounded-full"
          />
        </div>
      </motion.div>
    </section>
  );
}
