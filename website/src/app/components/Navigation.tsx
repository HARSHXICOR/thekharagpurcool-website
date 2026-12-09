"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import {
  ChevronDown,
  FileText,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  X,
  MessageSquareQuote,
  Tag,
  Mail,
  UserCog,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import logoSmall from "../../imports/logo_small.png";
import { useAuth } from "../context/AuthContext";
import { isBlogAdmin, isPricingEditor, isUserManager } from "@/lib/roles";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";

const INQUIRY_ADMIN_ROLES = ["super_admin", "admin", "account_manager"];

export function Navigation() {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navLinks = [
    { path: "/", label: "Home" },
    { path: "/about", label: "About" },
    { path: "/services", label: "Services" },
    { path: "/portfolio", label: "Portfolio" },
    { path: "/pricing", label: "Pricing" },
    { path: "/blog", label: "Blog" },
    { path: "/contact", label: "Contact" },
  ];

  const { user, logout } = useAuth();

  // Signed-in destinations live in one account menu instead of the top bar.
  const accountLinks = user
    ? [
        { path: "/dashboard", label: "Dashboard", icon: LayoutDashboard, show: true },
        {
          path: "/admin/inquiries",
          label: "Inquiries",
          icon: Inbox,
          show: INQUIRY_ADMIN_ROLES.includes(user.defaultRole),
        },
        {
          path: "/admin/blog",
          label: "Blog Admin",
          icon: FileText,
          show: isBlogAdmin(user.defaultRole),
        },
        {
          path: "/admin/reviews",
          label: "Client Reviews",
          icon: MessageSquareQuote,
          show: isBlogAdmin(user.defaultRole),
        },
        {
          path: "/admin/subscribers",
          label: "Subscribers",
          icon: Mail,
          show: isBlogAdmin(user.defaultRole),
        },
        {
          path: "/admin/pricing",
          label: "Pricing",
          icon: Tag,
          show: isPricingEditor(user.defaultRole),
        },
        {
          path: "/admin/users",
          label: "Team & Users",
          icon: UserCog,
          show: isUserManager(user.defaultRole),
        },
      ].filter((link) => link.show)
    : [];
  const firstName = user?.fullName?.trim().split(/\s+/)[0] || "Account";
  const initial = firstName.charAt(0).toUpperCase();

  return (
    <motion.nav
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled ? "glass py-4" : "bg-transparent py-6"
      }`}
    >
      <div className="container mx-auto px-4 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3 shrink-0">
          <Image src={logoSmall} alt="" className="h-10 w-10" />
          <span className="text-xl font-bold tracking-tight whitespace-nowrap">
            The <span className="text-gradient">Kharagpur</span> Wala
          </span>
        </Link>
 
        {/* Desktop Navigation */}
        <div className="hidden lg:flex items-center gap-5 xl:gap-7">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              href={link.path}
              className={`relative whitespace-nowrap transition-colors ${
                pathname === link.path
                  ? "text-white"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              {link.label}
              {pathname === link.path && (
                <motion.div
                  layoutId="activeNav"
                  className="absolute -bottom-1 left-0 right-0 h-0.5 gradient-purple-teal rounded-full"
                />
              )}
            </Link>
          ))}
        </div>

        <div className="hidden lg:flex items-center gap-3 shrink-0">
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                className="flex items-center gap-2 min-h-11 pl-1.5 pr-3 rounded-full glass-light hover:glass transition-colors text-sm text-white/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
                aria-label="Account menu"
              >
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 items-center justify-center rounded-full gradient-purple-teal text-sm font-semibold text-white"
                >
                  {initial}
                </span>
                <span className="max-w-28 truncate">{firstName}</span>
                <ChevronDown size={16} aria-hidden="true" className="text-gray-400" />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                sideOffset={8}
                className="w-56 glass border-white/10 bg-[#13131b]/95 text-white"
              >
                <DropdownMenuLabel className="font-normal">
                  <div className="text-sm font-semibold truncate">{user.fullName}</div>
                  <div className="text-xs text-gray-400 truncate">{user.email}</div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-white/10" />
                {accountLinks.map(({ path, label, icon: Icon }) => (
                  <DropdownMenuItem
                    key={path}
                    asChild
                    className={`min-h-10 cursor-pointer focus:bg-white/10 focus:text-white ${
                      pathname.startsWith(path) ? "text-teal-300" : "text-gray-200"
                    }`}
                  >
                    <Link href={path}>
                      <Icon size={16} aria-hidden="true" />
                      {label}
                    </Link>
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator className="bg-white/10" />
                <DropdownMenuItem
                  onSelect={() => logout()}
                  className="min-h-10 cursor-pointer text-red-400 focus:bg-red-500/10 focus:text-red-300"
                >
                  <LogOut size={16} aria-hidden="true" />
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Link
              href="/login"
              className="px-3 py-2 text-sm whitespace-nowrap text-white/80 hover:text-white transition-colors"
            >
              Client Login
            </Link>
          )}
          <Link
            href="/contact"
            className="px-5 py-2.5 rounded-full gradient-purple-teal hover:glow-purple transition-all whitespace-nowrap text-sm font-medium"
          >
            Book Free Call
          </Link>
        </div>

        {/* Mobile Menu Button */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="lg:hidden text-white p-2 min-h-11 min-w-11 flex items-center justify-center"
          aria-label={isOpen ? "Close menu" : "Open menu"}
          aria-expanded={isOpen}
        >
          {isOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Navigation */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden glass mt-4"
          >
            <div className="container mx-auto px-4 py-6 flex flex-col gap-4">
              {navLinks.map((link) => (
                <Link
                  key={link.path}
                  href={link.path}
                  onClick={() => setIsOpen(false)}
                  className={`py-2 ${
                    pathname === link.path
                      ? "text-white text-gradient"
                      : "text-gray-400"
                  }`}
                >
                  {link.label}
                </Link>
              ))}
              {user ? (
                <div className="border-t border-white/10 pt-4 flex flex-col gap-1">
                  <div className="text-xs uppercase tracking-wider text-gray-500 mb-1">
                    Signed in as {firstName}
                  </div>
                  {accountLinks.map(({ path, label, icon: Icon }) => (
                    <Link
                      key={path}
                      href={path}
                      onClick={() => setIsOpen(false)}
                      className={`py-2 flex items-center gap-2 ${
                        pathname.startsWith(path) ? "text-teal-300" : "text-gray-300"
                      }`}
                    >
                      <Icon size={16} aria-hidden="true" />
                      {label}
                    </Link>
                  ))}
                  <button
                    onClick={() => {
                      setIsOpen(false);
                      logout();
                    }}
                    className="py-2 text-left text-red-400 flex items-center gap-2 cursor-pointer"
                  >
                    <LogOut size={16} aria-hidden="true" />
                    Log out
                  </button>
                </div>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setIsOpen(false)}
                  className="py-2 text-gray-400 hover:text-white"
                >
                  Client Login
                </Link>
              )}
              <Link
                href="/contact"
                onClick={() => setIsOpen(false)}
                className="px-6 py-2.5 rounded-full gradient-purple-teal text-center"
              >
                Book Free Call
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  );
}
