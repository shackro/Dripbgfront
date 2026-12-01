import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowLeft, Star, Clock, Users, MapPin } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import DripBrandLogo from '@/components/brand/DripBrandLogo';
import HeroShakeCanvas from '@/components/sections/HeroShakeCanvas';

export default function HeroSection({ shakes, onAddShake }) {
  const containerRef = useRef(null);
  const [isDark, setIsDark] = useState(true);
  const shouldReduceMotion = useReducedMotion();

  // Listen for theme changes
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const el = document.documentElement;
    const updateTheme = () => setIsDark(el.classList.contains('dark'));
    updateTheme();

    const observer = new MutationObserver(updateTheme);
    observer.observe(el, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"],
    layoutEffect: false
  });

  const backgroundY = useTransform(scrollYProgress, [0, 1], ["0%", "40%"]);
  const opacity = useTransform(scrollYProgress, [0, 0.5], [1, 0]);

  const heroImage = "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=1600&q=85";

  const gradientOverlay = isDark
    ? "from-black/90 via-black/70 to-black/95"
    : "from-black/75 via-black/50 to-black/85";

  return (
      <div id="homepage-hero" ref={containerRef} className={`relative flex min-h-[100svh] flex-col overflow-hidden transition-colors duration-500 ${
      isDark ? 'bg-black' : 'bg-gray-50'
    }`}>

      {/* Background Image with Parallax */}
      <motion.div
        style={{ y: shouldReduceMotion ? 0 : backgroundY }}
        className="absolute inset-0 z-0"
      >
        <div className={`absolute inset-0 bg-gradient-to-b ${gradientOverlay} z-10 transition-all duration-500`} />
        <img
          src={heroImage}
          alt="Restaurant Hero"
          className="w-full h-full object-cover scale-110"
        />
      </motion.div>

      {/* Live Status Badge - Top Right */}
      <motion.div
        initial={{ opacity: 0, x: 30 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.8, delay: 0.2 }}
        className="absolute top-20 right-4 z-30 hidden sm:block md:right-8"
      >
        <div className={`px-4 py-2 rounded-full flex items-center gap-2 transition-all duration-300 ${
          isDark
            ? 'bg-gradient-to-r from-yellow-500 to-amber-400 text-neutral-950 shadow-lg shadow-yellow-500/20'
            : 'bg-gradient-to-r from-yellow-500 to-amber-400 text-neutral-950 shadow-lg shadow-yellow-500/20'
        }`}>
          <motion.div
            className="w-2 h-2 bg-white rounded-full"
            animate={{ scale: [1, 1.3, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
          />
          <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full">DRIP BURGERS</span>
        </div>
      </motion.div>

      {/* Main Hero Content */}
      <motion.div
        style={{ opacity }}
        className="relative z-20 mx-auto flex min-h-[68svh] w-full max-w-5xl flex-1 flex-col items-center justify-center px-4 pb-6 pt-20 text-center"
      >

        {/* Brand tagline badge */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className={`inline-flex items-center gap-2 backdrop-blur-md px-5 py-2.5 rounded-full mb-8 border transition-all duration-300 ${
            isDark
              ? 'bg-white/10 border-white/20 text-white'
              : 'bg-black/20 border-white/25 text-white'
          }`}
        >
          <motion.div
            animate={{ rotate: [0, 10, -10, 0] }}
            transition={{ duration: 3, repeat: Infinity, repeatDelay: 2 }}
          >
            <Star className="h-4 w-4 fill-current text-yellow-300" />
          </motion.div>
          <span className="text-sm font-black uppercase tracking-[0.16em]">Smashed. Sauced. Stacked.</span>
        </motion.div>

        <div className="mb-6">
          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.45 }}
            className="text-white"
          >
            <span className="inline-flex">
              <DripBrandLogo
                size="large"
                className="text-amber-300 drop-shadow-[0_4px_18px_rgba(245,158,11,0.2)]"
              />
            </span>
          </motion.h1>
        </div>

        {/* Subtitle with line accents */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.1, duration: 0.6 }}
          className="relative mx-auto mb-10 w-full max-w-2xl"
        >
          <p className={`text-lg md:text-xl leading-relaxed px-4 transition-colors duration-300 ${
            'text-gray-200'
          }`}>
            <span className="block">Juicy stacks. Saucy sides. Big flavor.</span>
            <span className="mt-1 flex items-center gap-2">
              <span
                aria-hidden="true"
                className={`h-px min-w-3 flex-1 ${
                  isDark
                    ? 'bg-gradient-to-r from-transparent to-yellow-500/70'
                    : 'bg-gradient-to-r from-transparent to-yellow-600/70'
                }`}
              />
              <span className="min-w-0 text-center">
                <span className={`font-semibold transition-colors duration-300 ${
                  'text-yellow-300'
                }`}>
                  Order your next favorite
                </span>
                {' '}seamlessly straight to your table.
              </span>
              <span
                aria-hidden="true"
                className={`h-px min-w-3 flex-1 ${
                  isDark
                    ? 'bg-gradient-to-l from-transparent to-yellow-500/70'
                    : 'bg-gradient-to-l from-transparent to-yellow-600/70'
                }`}
              />
            </span>
          </p>
        </motion.div>

        {/* Live Stats */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.3, duration: 0.6 }}
          className="flex flex-wrap justify-center gap-4 mb-10"
        >
          {[
            { icon: Clock, label: "Made", value: "fresh to order" },
            { icon: Users, label: "Stacked", value: "your way" },
            { icon: MapPin, label: "Order for", value: "pickup or delivery" }
          ].map((stat, i) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={i}
                className={`flex items-center gap-2 px-4 py-2 rounded-full border backdrop-blur-sm transition-all duration-300 ${
                  isDark
                    ? 'bg-white/5 border-white/10 text-white hover:bg-white/10'
                    : 'bg-black/25 border-white/20 text-white hover:bg-black/40'
                }`}
                whileHover={{ scale: 1.03 }}
              >
                <Icon className={`w-4 h-4 ${isDark ? 'text-amber-500' : 'text-amber-600'}`} />
                <span className="text-xs">
                  {stat.label === "Made" || stat.label === "Stacked" || stat.label === "Order for" ? (
                    <>
                      <span className="font-bold">{stat.value}</span>
                      {stat.label !== "Order for" && <span> {stat.label}</span>}
                    </>
                  ) : (
                    <>
                      {stat.label} <span className="font-bold">{stat.value}</span>
                    </>
                  )}
                </span>
              </motion.div>
            );
          })}
        </motion.div>

        {/* CTA Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.5, duration: 0.6 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4"
        >
          <motion.div
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.98 }}
          >
            <Link
              to="/brand"
              className={`inline-flex items-center gap-2 px-8 py-3 rounded-full font-bold text-base transition-all duration-300 border backdrop-blur-md ${
                isDark
                  ? 'bg-white/10 hover:bg-white/20 border-white/30 text-white'
                  : 'bg-black/25 hover:bg-black/40 border-white/25 text-white'
              }`}
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Our Story</span>
            </Link>
          </motion.div>

          <motion.div
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.98 }}
          >
            <Link
              to="/menu"
              className={`inline-flex items-center gap-2 px-10 py-3 rounded-full font-bold text-base transition-all duration-300 ${
                isDark
                  ? 'bg-gradient-to-r from-yellow-500 to-amber-400 hover:from-yellow-400 hover:to-amber-300 text-neutral-950 shadow-lg shadow-yellow-500/30'
                  : 'bg-gradient-to-r from-yellow-500 to-amber-400 hover:from-yellow-400 hover:to-amber-300 text-neutral-950 shadow-lg shadow-yellow-500/30'
              }`}
            >
              <span>Order Now</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </motion.div>
        </motion.div>

      </motion.div>

      <HeroShakeCanvas shakes={shakes} onAddShake={onAddShake} />

      {/* Corner Accents - subtle */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8, duration: 0.8 }}
        className={`absolute top-0 left-0 w-24 h-24 border-l-2 border-t-2 transition-colors duration-300 ${
          isDark ? 'border-pink-500/20' : 'border-pink-600/20'
        }`}
      />
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1, duration: 0.8 }}
        className={`absolute bottom-0 right-0 w-24 h-24 border-r-2 border-b-2 transition-colors duration-300 ${
          isDark ? 'border-pink-500/20' : 'border-pink-600/20'
        }`}
      />
    </div>
  );
}
