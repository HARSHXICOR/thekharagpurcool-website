"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { 
  Target, Users, Zap, Award, TrendingUp, Heart, 
  Handshake, Car, Flame, Sparkles, Play, GraduationCap, Utensils, Megaphone 
} from "lucide-react";
import { ImageWithFallback } from "../components/figma/ImageWithFallback";
import type { InstagramStats, PillarKey } from "@/lib/content";
import { formatCompact } from "@/lib/format";
import kharagpurWalaAvatar from "../../imports/kharagpur_wala_avatar.png";

export function About({ stats }: { stats: InstagramStats | null }) {
  const [activeHighlight, setActiveHighlight] = useState<number | null>(0);

  // Partners come from the story highlights and post captions on @the_kharagpur_wala_. Numbers come
  // live from Meta: each post is sorted into one pillar by its caption.
  const pillars = stats?.pillars ?? null;
  const pillarStat = (key: PillarKey) => {
    const totals = pillars?.[key];
    return totals
      ? {
          value: totals.posts.toLocaleString("en-IN"),
          label: totals.posts === 1 ? "Post" : "Posts",
          detail: `${formatCompact(totals.likes)} likes · ${formatCompact(totals.comments)} comments`,
        }
      : null;
  };

  const highlights: {
    name: string;
    icon: typeof Handshake;
    stat: { value: string; label: string; detail?: string } | null;
    partnersLabel?: string;
    brands: string[];
    details: string;
  }[] = [
    {
      name: "Brand Collaborations",
      icon: Handshake,
      stat:
        typeof stats?.reelsCount === "number"
          ? {
              value: stats.reelsCount.toLocaleString("en-IN"),
              label: "Paid Collaborations",
              detail: "Every reel is a paid collaboration",
            }
          : null,
      brands: ["Swiggy", "Apple", "Samsung", "OPPO", "Zudio", "Blinkit", "Cool Culture"],
      details:
        "Direct organic integration of brand messaging, product placement, and sponsored challenges into our highly active lifestyle narrative.",
    },
    {
      name: "Automobile Reviews",
      icon: Car,
      stat: pillarStat("automobile"),
      brands: ["KIA (Shanvi Kia)", "Toyota", "Tata Motors", "Maruti Suzuki", "Raju Suzuki", "Midnapore Suzuki", "TVS Midnapore", "OM TVS", "Srija TVS", "RK Bajaj", "Honda BigWing", "Triumph", "Ather"],
      details:
        "Cinematic test drives, dealer showroom reviews, and local automobile fest coverage crafted for maximum torque on social feeds.",
    },
    {
      name: "Food Promotions",
      icon: Flame,
      stat: pillarStat("food"),
      brands: ["Bong Pizza", "Fire Kissed", "Chixter Chicken", "Kabab Garden", "Maggie Zone", "The Sandwich Wallah", "Cake World", "San Food Plaza", "Cold Monk", "Lassi Day", "Bitter Sweet", "Food Studio"],
      details:
        "Aesthetic food previews, taste tests, and custom offers that bring hungry foodies straight to the table.",
    },
    {
      name: "Events & Festivals",
      icon: Sparkles,
      stat: pillarStat("events"),
      partnersLabel: "Highlights",
      brands: ["Durga Puja 2024", "KGP Ravan Dahan 2024", "Spring Fest 2023", "Kshitij", "S F Theme Launch", "Rally"],
      details:
        "Pre-event buzz, live event hosting, interactive crowd interviews, and after-movies from Kharagpur's biggest festivals.",
    },
    {
      name: "Viral Reels",
      icon: Play,
      stat: pillarStat("viral"),
      partnersLabel: "Themes",
      brands: ["Kharagpur city life", "Medinipur", "Memes", "Trending audio"],
      details:
        "High-performing short-form city, meme and trend reels that keep the page growing and reaching new audiences.",
    },
    {
      name: "Education Promotions",
      icon: GraduationCap,
      stat: pillarStat("education"),
      brands: ["Aakash Institute", "Physics Wallah", "Arka Jain University", "Learnet Institute", "ICA", "Don Bosco School", "My Chhota School", "Sadatpur Private ITI", "Judo Training"],
      details:
        "Coaching centre walk-throughs, admission drives, campus updates, and educational campaign showcases.",
    },
    {
      name: "Restaurant Features",
      icon: Utensils,
      stat: pillarStat("restaurant"),
      brands: ["Wonder Country Club & Resort", "Resort Paradise", "Sibani Resort", "Hotel Dream Inn", "Hotel Shaan", "Charminar", "China Town", "Saffron", "ZamZam", "The Little India", "Veg Cafe"],
      details:
        "Immersive cafe and resort tours, signature menu spotlights, and kitchen reveals that connect local restaurants with active foodies.",
    },
    {
      name: "Local Business Marketing",
      icon: Megaphone,
      stat: pillarStat("local"),
      brands: ["Samsung Exclusive Store", "Mobile Bazaar", "Sen Technology", "Fashion Avenue", "JS Mini Mall", "Bazar Starts 99", "Tijarat 99 Shop", "National Decor", "Wall Art Wallpapers", "Fitlab Studio", "Das Tattoo", "Ganesh Art Tattoo", "Tumble Dry", "Clear Dekho", "Alice Opticians", "Khosla"],
      details:
        "Store launches, product showcases, and geo-targeted Paschim Midnapore campaigns for local shops and services.",
    },
  ];
  const values = [
    {
      icon: Target,
      title: "Results-Driven",
      description: "We don't just create content. We create growth.",
    },
    {
      icon: Zap,
      title: "Tech-Enabled",
      description: "Powered by data, analytics, and cutting-edge tools.",
    },
    {
      icon: Heart,
      title: "Client-First",
      description: "Your success is our success. We're in this together.",
    },
    {
      icon: Award,
      title: "Premium Quality",
      description: "Excellence in every campaign, every post, every pixel.",
    },
  ];

  const founders = [
    {
      name: "The Kharagpur Wala",
      role: "Kharagpur Blogger & Digital Creator",
      bio: "Paschim Midnapore's leading blogger and digital creator. Specializes in Instagram promotions, brand collaborations, and high-impact reel content.",
      image: kharagpurWalaAvatar.src,
      instagram: "@the_kharagpur_wala_",
    },
  ];

  // Real milestones from the account's post history on Meta (likes are exact Meta counts).
  // The 2026 entry uses live numbers.
  const followers =
    typeof stats?.followersCount === "number" ? stats.followersCount.toLocaleString("en-IN") : null;
  const reels = typeof stats?.reelsCount === "number" ? stats.reelsCount.toLocaleString("en-IN") : null;
  const milestones = [
    {
      year: "2023",
      title: "The page goes live",
      achievement:
        "First reels celebrating Kharagpur (“Apne shehar ki toh baat hi alag hai”), Spring Fest coverage, and our first Durga Puja series.",
    },
    {
      year: "2024",
      title: "The breakout year",
      achievement:
        "Our Jagannath Rath Yatra reel hit 167K likes, our biggest ever. First brand partnerships with Swiggy, Zudio, TVS, KIA, Samsung and Wonder Country Club.",
    },
    {
      year: "2025",
      title: "1 million likes in a year",
      achievement:
        "333 posts and over 1M likes in a single year. Education partners Aakash Institute and Arka Jain University joined, alongside Suzuki and Toyota.",
    },
    {
      year: "2026",
      title: "Kharagpur’s go-to creator",
      achievement: `Our busiest month ever in October (57 posts). Physics Wallah and Learnet joined${
        reels ? `, and we passed ${reels} paid collaborations` : ""
      }${followers ? ` with ${followers} followers today` : ""}.`,
    },
  ];

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="pt-32 pb-24 relative overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-teal-500/20 rounded-full blur-3xl" />
        </div>

        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="max-w-4xl mx-auto text-center"
          >
            <div className="inline-block px-4 py-2 rounded-full glass-light mb-6">
              About The Kharagpur Wala
            </div>
            <h1 className="text-5xl md:text-7xl mb-6 leading-tight">
              About The Kharagpur Wala
              <br />
              We Turn Brands Into{" "}
              <span className="text-gradient">Movements</span>
            </h1>
            <p className="text-xl md:text-2xl text-gray-400 max-w-4xl mx-auto leading-relaxed">
              The Kharagpur Wala is one of Kharagpur’s leading digital creators and regional influencers, collaborating with major education institutes, automobile brands, restaurants, cafes, fashion stores, and local businesses.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Story */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="glass rounded-3xl p-8 md:p-12"
            >
              <h2 className="text-3xl md:text-4xl mb-6">Our Story</h2>
              <div className="space-y-4 text-gray-300 leading-relaxed">
                <p>
                  The Kharagpur Wala is one of Kharagpur’s leading digital creators and regional influencers, bridging the gap between authentic creative storytelling and massive local outreach.
                </p>
                <p>
                  Built by <strong className="text-white">The Kharagpur Wala</strong>, who grew a dedicated following of 23K+ active followers from scratch, we offer brands direct access to Paschim Midnapore’s most engaged target audience.
                </p>
                <p>
                  We know what goes viral because we do it daily. We know what converts because we've generated a reach of over 4M+ across our accounts, delivering record footfalls and brand recalls.
                </p>
                <p>
                  Today, we're not just a digital creator. We're a growth partner for local businesses, cafes, coaching institutes, automobile brands, and lifestyle retailers looking to dominate the regional market.
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Instagram Highlights Categories */}
      <section className="py-24 bg-[#12121c]/50 relative overflow-hidden border-y border-white/5">
        {/* Decorative elements */}
        <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-72 h-72 bg-pink-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <div className="inline-block px-4 py-2 rounded-full glass-light mb-4">
              Instagram Stories Showcase
            </div>
            <h2 className="text-4xl md:text-6xl mb-4 font-bold tracking-tight">
              Featured <span className="text-gradient">Highlights</span> Focus
            </h2>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto">
              Our core content pillars and campaign highlight reels. Tap a bubble to inspect recent results.
            </p>
          </motion.div>

          <div className="max-w-5xl mx-auto">
            {/* Highlights (Horizontally scrollable on mobile, grid on desktop) */}
            {/* Scrolls sideways on phones; extra padding (offset by negative margin) gives the
                selected bubble's glow room so the scroll box doesn't clip it. Desktop doesn't scroll. */}
            <div className="flex overflow-x-auto no-scrollbar md:grid md:grid-cols-8 md:overflow-visible gap-4 md:gap-6 mb-12 -mx-4 px-6 py-8 -my-4 md:mx-0 md:px-0 scroll-smooth">
              {highlights.map((hl, idx) => {
                const isSelected = activeHighlight === idx;
                return (
                  <button
                    key={idx}
                    onClick={() => setActiveHighlight(idx)}
                    className="flex flex-col items-center gap-3 group focus:outline-none cursor-pointer flex-shrink-0"
                  >
                    {/* Story Circle */}
                    <div className={`w-16 h-16 md:w-20 md:h-20 rounded-full p-[3px] transition-all duration-300 ${
                      isSelected 
                        ? "bg-gradient-to-tr from-purple-500 via-pink-500 to-yellow-500 scale-105 glow-purple" 
                        : "bg-white/10 group-hover:bg-gradient-to-tr group-hover:from-purple-500/50 group-hover:to-teal-500/50"
                    }`}>
                      <div className="w-full h-full rounded-full bg-[#0a0a0f] flex items-center justify-center border border-black text-gray-300 group-hover:text-white transition-colors">
                        <hl.icon size={26} className={isSelected ? "text-pink-400" : ""} />
                      </div>
                    </div>
                    {/* Caption */}
                    <span className={`text-[10px] md:text-xs text-center font-medium max-w-[90px] tracking-tight leading-tight transition-colors ${
                      isSelected ? "text-pink-400 font-semibold" : "text-gray-400 group-hover:text-white"
                    }`}>
                      {hl.name}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Selected Highlight Details Display Card */}
            {activeHighlight !== null && (
              <motion.div
                key={activeHighlight}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass rounded-3xl p-8 md:p-10 border border-pink-500/10 relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 w-64 h-64 bg-pink-500/5 rounded-full blur-3xl pointer-events-none" />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-center">
                  <div className="md:col-span-2">
                    <div className="inline-block px-3 py-1 rounded-full bg-pink-500/10 text-pink-400 text-xs font-semibold mb-4 tracking-wider uppercase">
                      Campaign Focus
                    </div>
                    <h3 className="text-3xl mb-4 font-bold text-white">{highlights[activeHighlight].name}</h3>
                    <p className="text-gray-300 leading-relaxed mb-6 text-sm md:text-base">
                      {highlights[activeHighlight].details}
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-xs text-gray-500 font-semibold uppercase tracking-wider">
                        {highlights[activeHighlight].partnersLabel ?? "Key Partners"}:
                      </span>
                      {highlights[activeHighlight].brands.map((brand, bidx) => (
                        <span key={bidx} className="px-3 py-1 rounded-full glass-light text-xs font-medium text-gray-300">
                          {brand}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="glass-light rounded-2xl p-6 text-center border border-white/5 flex flex-col justify-center items-center">
                    <div className="w-12 h-12 rounded-full bg-pink-500/20 text-pink-400 flex items-center justify-center mb-3">
                      <TrendingUp size={24} />
                    </div>
                    {highlights[activeHighlight].stat ? (
                      <>
                        <div className="text-4xl font-extrabold text-white mb-1 tabular-nums">
                          {highlights[activeHighlight].stat!.value}
                        </div>
                        <div className="text-xs text-gray-400 font-semibold tracking-widest uppercase">
                          {highlights[activeHighlight].stat!.label}
                        </div>
                        {highlights[activeHighlight].stat!.detail && (
                          <div className="mt-3 text-sm text-gray-400 tabular-nums">
                            {highlights[activeHighlight].stat!.detail}
                          </div>
                        )}
                        <div className="mt-3 text-[11px] text-gray-500">Live from Instagram</div>
                      </>
                    ) : (
                      <div className="text-sm text-gray-400">Live numbers are syncing from Instagram.</div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl mb-4">
              Our <span className="text-gradient">Values</span>
            </h2>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto">
              The principles that guide every campaign, every strategy, every decision.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
            {values.map((value, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -5 }}
                className="glass rounded-2xl p-6 text-center"
              >
                <div className="w-16 h-16 rounded-full gradient-purple-teal flex items-center justify-center mx-auto mb-4">
                  <value.icon size={28} />
                </div>
                <h3 className="text-xl mb-3">{value.title}</h3>
                <p className="text-gray-400">{value.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Founders */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl mb-4">
              Meet The <span className="text-gradient">Creator</span>
            </h2>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto">
              The mind behind The Kharagpur Wala.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 gap-8 max-w-2xl mx-auto">
            {founders.map((founder, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.2 }}
                className="glass rounded-3xl p-8 text-center"
              >
                <ImageWithFallback
                  src={founder.image}
                  alt={founder.name}
                  className="w-32 h-32 rounded-full mx-auto mb-6 object-cover"
                />
                <h3 className="text-2xl mb-2">{founder.name}</h3>
                <div className="text-purple-400 mb-4">{founder.role}</div>
                <p className="text-gray-400 mb-4">{founder.bio}</p>
                <a 
                  href="https://www.instagram.com/the_kharagpur_wala_/?hl=en"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-purple-400 hover:text-purple-300 transition-colors"
                >
                  {founder.instagram}
                </a>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Milestones */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl mb-4">
              Our <span className="text-gradient">Journey</span>
            </h2>
          </motion.div>

          <div className="max-w-4xl mx-auto">
            <div className="relative">
              <div className="absolute md:left-1/2 left-[15px] top-0 bottom-0 w-px bg-gradient-to-b from-purple-500 via-teal-500 to-yellow-500" />
              
              {milestones.map((milestone, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: index % 2 === 0 ? -50 : 50 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  className={`flex md:items-center items-start gap-8 mb-12 relative flex-row ${
                    index % 2 === 0 ? "md:flex-row" : "md:flex-row-reverse"
                  } pl-8 md:pl-0`}
                >
                  <div className={`w-full md:w-1/2 ${index % 2 === 0 ? "text-left md:text-right" : "text-left"}`}>
                    <div className="glass-light rounded-xl p-6 inline-block text-left">
                      <div className="text-3xl text-gradient mb-2">{milestone.year}</div>
                      <div className="text-lg font-semibold text-white mb-1">{milestone.title}</div>
                      <div className="text-gray-300">{milestone.achievement}</div>
                    </div>
                  </div>
                  <div className="w-4 h-4 rounded-full bg-gradient-to-br from-purple-500 to-teal-500 absolute md:relative md:left-auto left-[7px] z-10" />
                  <div className="hidden md:block md:w-1/2" />
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
