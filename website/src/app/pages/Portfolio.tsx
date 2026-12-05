"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { ArrowUpRight, GraduationCap, Car, Flame, ShoppingBag, Sparkles } from "lucide-react";
import { InstagramGallery } from "../components/portfolio/InstagramGallery";
import type { PortfolioFeed } from "@/lib/content";

export function Portfolio({ feed }: { feed: PortfolioFeed }) {
  const [partnerFilter, setPartnerFilter] = useState("All");
  
  const brandPartners = [
    // Education & Coaching
    { name: "Physics Wallah", category: "Education & Coaching", services: "Reels, Student Outreach", icon: GraduationCap, color: "text-yellow-400" },
    { name: "Aakash Institute", category: "Education & Coaching", services: "Coaching Center Promo", icon: GraduationCap, color: "text-yellow-400" },
    { name: "Don Bosco", category: "Education & Coaching", services: "Event Coverage, Campus Walk", icon: GraduationCap, color: "text-yellow-400" },
    // Automobile
    { name: "KIA", category: "Automobile", services: "SUV Launch Reel", icon: Car, color: "text-teal-400" },
    { name: "Suzuki", category: "Automobile", services: "Cinematic Test Rides", icon: Car, color: "text-teal-400" },
    { name: "Jawa", category: "Automobile", services: "Retro Cruiser Campaign", icon: Car, color: "text-purple-400" },
    { name: "Honda BigWing", category: "Automobile", services: "Premium Bike Reviews", icon: Car, color: "text-indigo-400" },
    { name: "Ather Energy", category: "Automobile", services: "EV Scooter Showcase", icon: Sparkles, color: "text-green-400" },
    { name: "Harley-Davidson", category: "Automobile", services: "High-octane Ride Reel", icon: Car, color: "text-red-400" },
    { name: "Toyota", category: "Automobile", services: "Family SUV Features", icon: Car, color: "text-blue-400" },
    { name: "TVS", category: "Automobile", services: "Youth Scooter Reviews", icon: Car, color: "text-sky-400" },
    { name: "OM TVS", category: "Automobile", services: "Local Showroom Promos", icon: Car, color: "text-violet-400" },
    // Cafe & Restaurant
    { name: "Swiggy", category: "Cafe & Restaurant", services: "Food Delivery Campaigns", icon: Flame, color: "text-orange-400" },
    { name: "China Town", category: "Cafe & Restaurant", services: "Aesthetic Food Review", icon: Flame, color: "text-amber-400" },
    { name: "Bong Pizza", category: "Cafe & Restaurant", services: "Signature Menu Spotlight", icon: Flame, color: "text-red-400" },
    { name: "Charminar", category: "Cafe & Restaurant", services: "Dine-in Vibe Promotion", icon: Flame, color: "text-rose-400" },
    { name: "Fire Kissed Shawarma", category: "Cafe & Restaurant", services: "Viral Shawarma Reels", icon: Flame, color: "text-yellow-500" },
    // Retail & Lifestyle
    { name: "Apple Resellers", category: "Retail & Lifestyle", services: "iPhone Launch Giveaways", icon: ShoppingBag, color: "text-slate-400" },
    { name: "Cool Culture", category: "Retail & Lifestyle", services: "Streetwear Brand Collab", icon: ShoppingBag, color: "text-pink-400" },
    { name: "Resort Paradise", category: "Retail & Lifestyle", services: "Luxury Staycation Vlogs", icon: ShoppingBag, color: "text-emerald-400" },
    { name: "Mobile Bazar", category: "Retail & Lifestyle", services: "Paschim Midnapore Retail", icon: ShoppingBag, color: "text-cyan-400" },
    { name: "Fashion Avenue", category: "Retail & Lifestyle", services: "Seasonal Outfit Reels", icon: ShoppingBag, color: "text-fuchsia-400" },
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
              Portfolio & Case Studies
            </div>
            <h1 className="text-5xl md:text-7xl mb-6 leading-tight">
              The Kharagpur Wala
              <br />
              <span className="text-gradient">Campaign Portfolio</span>
            </h1>
            <p className="text-xl md:text-2xl text-gray-400 max-w-3xl mx-auto">
              Browse our portfolio of successful campaigns and see the viral growth we've
              delivered for local and national brands.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Latest real posts & reels from Instagram (Meta API) */}
      <InstagramGallery feed={feed} />

      {/* Brand Partners Showcase Section */}
      <section className="py-24 bg-[#12121c]/30 border-y border-white/5 relative overflow-hidden">
        <div className="absolute top-1/2 left-1/4 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/2 right-1/4 w-96 h-96 bg-teal-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <div className="inline-block px-4 py-2 rounded-full glass-light mb-6">
              Our Collaboration Ecosystem
            </div>
            <h2 className="text-4xl md:text-6xl mb-6">
              22+ Premium <span className="text-gradient">Brand Partners</span>
            </h2>
            <p className="text-xl text-gray-400 max-w-3xl mx-auto">
              We collaborate with global leaders in education, top automobile brands, local Paschim Midnapore cafes, and retail giants to deliver unparalleled ROI.
            </p>
          </motion.div>

          {/* Partner Tabs */}
          <div className="flex flex-wrap justify-center gap-3 mb-12">
            {["All", "Automobile", "Education & Coaching", "Cafe & Restaurant", "Retail & Lifestyle"].map((cat) => (
              <button
                key={cat}
                onClick={() => setPartnerFilter(cat)}
                className={`px-5 py-2 rounded-full text-sm font-medium transition-all ${
                  partnerFilter === cat
                    ? "gradient-purple-teal hover:glow-purple text-white"
                    : "glass-light hover:glass text-gray-400 hover:text-white"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Partner Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 max-w-7xl mx-auto">
            {brandPartners
              .filter((p) => partnerFilter === "All" || p.category === partnerFilter)
              .map((partner, idx) => {
                const IconComponent = partner.icon;
                return (
                  <motion.div
                    key={partner.name}
                    initial={{ opacity: 0, y: 15 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: idx * 0.03 }}
                    whileHover={{ y: -4, scale: 1.02 }}
                    className="glass rounded-2xl p-6 border border-white/5 hover:border-purple-500/30 hover:glow-purple transition-all duration-300 group"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className={`w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center ${partner.color} group-hover:scale-110 transition-transform duration-300`}>
                        <IconComponent size={20} />
                      </div>
                      <span className="text-[10px] tracking-wider uppercase bg-white/5 text-gray-400 group-hover:text-purple-300 px-2.5 py-1 rounded-full border border-white/5 transition-colors">
                        {partner.category.replace(" & Coaching", "")}
                      </span>
                    </div>
                    <h4 className="text-lg font-bold text-white group-hover:text-purple-300 transition-colors mb-1">{partner.name}</h4>
                    <p className="text-xs text-gray-500">{partner.services}</p>
                  </motion.div>
                );
              })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="max-w-4xl mx-auto text-center glass rounded-3xl p-12"
          >
            <h2 className="text-4xl md:text-5xl mb-6">
              Want to Go Viral in Paschim Midnapore?
            </h2>
            <p className="text-xl text-gray-400 mb-8">
              Let's discuss how we can skyrocket your brand visibility and foot traffic with creative campaigns.
            </p>
            <a
              href="/contact"
              className="inline-flex items-center gap-2 px-8 py-4 rounded-full gradient-purple-teal hover:glow-purple transition-all"
            >
              Partner With Us
              <ArrowUpRight size={20} />
            </a>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
