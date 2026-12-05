import { motion, useMotionValue, useSpring, useInView } from "motion/react";
import { useEffect, useRef } from "react";
import { Eye, Users, Clapperboard, LayoutGrid } from "lucide-react";
import type { InstagramStats } from "@/lib/content";
import { formatCompact } from "@/lib/format";

/** Counts up to the real value once on screen; the final text is the compact real number. */
function AnimatedCounter({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const motionValue = useMotionValue(0);
  const springValue = useSpring(motionValue, { duration: 2000 });
  const isInView = useInView(ref, { once: true });

  useEffect(() => {
    if (isInView) {
      motionValue.set(value);
    }
  }, [isInView, motionValue, value]);

  useEffect(
    () =>
      springValue.on("change", (latest) => {
        if (ref.current) {
          ref.current.textContent = formatCompact(Math.round(latest));
        }
      }),
    [springValue],
  );

  return (
    <>
      <span ref={ref} aria-hidden="true">0</span>
      <span className="sr-only">{value.toLocaleString("en-IN")}</span>
    </>
  );
}

export function StatsSection({ stats }: { stats: InstagramStats | null }) {
  // Every number comes from the Meta API via the backend's hourly sync; "—" when unavailable.
  const cards = [
    { icon: Eye, value: stats?.views30d ?? null, label: "Organic Reach", color: "text-purple-400" },
    { icon: Users, value: stats?.followersCount ?? null, label: "Active Followers", color: "text-teal-400" },
    // Every reel is a paid collaboration, so this is the all-time reel count from Meta.
    { icon: Clapperboard, value: stats?.reelsCount ?? null, label: "Paid Collaborations", color: "text-yellow-400" },
    { icon: LayoutGrid, value: stats?.mediaCount ?? null, label: "Content Posts", color: "text-pink-400" },
  ];

  return (
    <section className="py-24 relative">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl md:text-5xl mb-4">
            Growth That <span className="text-gradient">Speaks Numbers</span>
          </h2>
          <p className="text-xl text-gray-400 max-w-2xl mx-auto">
            {stats?.username
              ? `Live from @${stats.username} on Instagram, updated hourly from Meta.`
              : "Live numbers from our Instagram, updated hourly from Meta."}
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {cards.map((stat, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              whileHover={{ y: -5 }}
              className="glass rounded-2xl p-8 text-center group hover:glow-purple transition-all"
            >
              <div className={`inline-flex items-center justify-center w-16 h-16 rounded-full glass-light mb-6 ${stat.color}`}>
                <stat.icon size={32} />
              </div>
              <div className="text-4xl md:text-5xl mb-2">
                {stat.value !== null ? <AnimatedCounter value={stat.value} /> : "—"}
              </div>
              <div className="text-gray-400">{stat.label}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
