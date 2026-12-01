import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Heart, Users, Leaf, Trophy, Phone, Mail, MapPin, MessageCircle, Instagram, Facebook, Music2, Info, Star, Linkedin, ExternalLink, Camera, Send } from 'lucide-react';
import DripBrandLogo from '@/components/brand/DripBrandLogo';

const BrandPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [isDark, setIsDark] = useState(() => {
    if (typeof window !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return true;
  });

  const [activeTab, setActiveTab] = useState(() => (
    searchParams.get('tab') === 'posts' ? 'posts' : 'about'
  ));

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const el = document.documentElement;
    const updateTheme = () => setIsDark(el.classList.contains('dark'));
    updateTheme();

    const observer = new MutationObserver(updateTheme);
    observer.observe(el, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  const fadeUp = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6 } }
  };

  const tabs = [
    { id: 'about', label: 'About Us', icon: Info },
    { id: 'posts', label: 'Our Stories', icon: MessageCircle },
    { id: 'contact', label: 'Contact', icon: Phone },
    { id: 'directions', label: 'Directions', icon: MapPin },
  ];

  return (
    <div className={`min-h-screen selection:bg-amber-500 antialiased overflow-x-hidden transition-colors duration-500 ${
      isDark
        ? 'bg-neutral-950 text-neutral-50 selection:text-black'
        : 'bg-gray-50 text-gray-900 selection:text-white'
    }`}>
      <section className="relative isolate overflow-hidden bg-[#09090b] px-4 pb-14 pt-28 text-white sm:px-6 sm:pb-20 sm:pt-32">
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_18%_40%,rgba(245,158,11,0.18),transparent_38%),radial-gradient(ellipse_at_85%_20%,rgba(236,72,153,0.13),transparent_30%)]" />
        <div aria-hidden="true" className="absolute -bottom-24 left-1/2 -z-10 h-40 w-[min(90%,48rem)] -translate-x-1/2 rounded-[50%] bg-amber-500/10 blur-3xl" />
        <div className="mx-auto grid max-w-6xl items-center gap-10 md:grid-cols-[1.2fr_0.8fr] md:gap-16">
          <div className="text-center md:text-left">
            <motion.p
              initial="hidden"
              animate="visible"
              variants={fadeUp}
              className="mb-4 text-xs font-black uppercase tracking-[0.32em] text-pink-400"
            >
              The Drip Burgers story
            </motion.p>
            <motion.h1
              initial="hidden"
              animate="visible"
              variants={{ ...fadeUp, visible: { ...fadeUp.visible, transition: { delay: 0.1, duration: 0.6 } } }}
              className="mx-auto max-w-3xl text-5xl font-black uppercase leading-[0.95] tracking-[-0.06em] sm:text-6xl md:mx-0 md:text-7xl"
            >
              Good food.
              <span className="block bg-gradient-to-r from-yellow-200 via-amber-400 to-amber-600 bg-clip-text text-transparent">No quiet bites.</span>
            </motion.h1>
            <motion.p
              initial="hidden"
              animate="visible"
              variants={{ ...fadeUp, visible: { ...fadeUp.visible, transition: { delay: 0.2, duration: 0.6 } } }}
              className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-neutral-300 sm:text-lg md:mx-0"
            >
              Smashed fresh. Stacked bold. Dripping with flavor. Get to know the idea behind every bite.
            </motion.p>
          </div>
          <motion.div
            initial={{ opacity: 0, scale: 0.94, rotate: 2 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ delay: 0.2, duration: 0.7 }}
            className="relative mx-auto flex aspect-square w-full max-w-[19rem] items-center justify-center rounded-[2rem] border border-white/10 bg-white/[0.04] shadow-[0_24px_100px_rgba(245,158,11,0.12)] sm:max-w-[22rem]"
          >
            <div aria-hidden="true" className="absolute inset-4 rounded-[1.5rem] border border-amber-400/15" />
            <DripBrandLogo size="large" className="scale-[0.82] sm:scale-90" />
            <span className="absolute bottom-5 left-0 right-0 text-center text-[10px] font-black uppercase tracking-[0.32em] text-neutral-500">
              Big flavor lives here
            </span>
          </motion.div>
        </div>
      </section>

      {/* Tab Navigation */}
      <div className={`sticky top-16 z-40 border-b transition-colors duration-300 ${
        isDark ? 'bg-neutral-950/95 border-neutral-800' : 'bg-[#fffdf7]/95 border-gray-200'
      } backdrop-blur-md`}>
        <div className="mx-auto grid max-w-6xl grid-cols-4 px-2 sm:px-6">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <motion.button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setSearchParams(tab.id === 'about' ? {} : { tab: tab.id });
                }}
                className={`min-w-0 px-1 py-3 text-[11px] font-bold capitalize border-b-2 transition-all flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2 sm:px-3 sm:py-4 sm:text-sm ${
                  isActive
                    ? isDark
                      ? 'border-b-pink-500 text-amber-300'
                      : 'border-b-pink-600 text-amber-700'
                    : isDark
                      ? 'border-b-transparent text-neutral-400 hover:text-neutral-200'
                      : 'border-b-transparent text-gray-600 hover:text-gray-900'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-pink-500' : ''}`} />
                <span className="text-center leading-tight">{tab.label}</span>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Content Area */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            {activeTab === 'about' && <AboutSection isDark={isDark} />}
            {activeTab === 'posts' && <StoriesSection isDark={isDark} />}
            {activeTab === 'contact' && <ContactSection isDark={isDark} />}
            {activeTab === 'directions' && <DirectionsSection isDark={isDark} />}
          </motion.div>
        </AnimatePresence>
      </section>

      {/* CTA Section */}
      <section className={`relative isolate overflow-hidden border-t px-4 py-16 transition-colors duration-300 sm:px-6 ${
        isDark ? 'border-neutral-800' : 'border-gray-200'
      }`}>
        <div className="mx-auto max-w-6xl rounded-[2rem] border border-amber-500/20 bg-gradient-to-br from-neutral-900 via-neutral-950 to-[#17100a] px-6 py-12 text-center text-white shadow-2xl sm:px-12 sm:py-16">
          <DripBrandLogo size="small" className="mx-auto mb-6 scale-110" />
          <motion.h2
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeUp}
            className="mb-4 text-3xl font-black uppercase tracking-tight sm:text-4xl"
          >
            Experience the Difference
          </motion.h2>
          <motion.p
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={{ ...fadeUp, transition: { delay: 0.1 } }}
            className={`text-lg mb-8 transition-colors duration-300 ${
              isDark ? 'text-neutral-400' : 'text-gray-700'
            }`}
          >
            Meet Drip Burgers: big flavor, juicy stacks, and sides worth sharing.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="inline-flex"
          >
            <Link
              to="/menu"
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-yellow-300 via-amber-400 to-amber-500 px-8 py-3 font-black text-neutral-950 shadow-lg shadow-amber-500/20 transition-transform hover:scale-[1.03] focus:outline-none focus-visible:ring-2 focus-visible:ring-pink-400 focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-950"
            >
              Explore the menu <ArrowRight className="h-4 w-4" />
            </Link>
          </motion.div>
        </div>
      </section>
    </div>
  );
};

const guestReviews = [
  {
    id: 1,
    author: 'Sarah M.',
    dish: 'Double Smash Burger',
    rating: 5,
    text: 'Crispy edges, a soft bun, and the signature sauce made this an instant favorite.',
    platform: 'Instagram',
    handle: '@sarah.eats.nbi',
  },
  {
    id: 2,
    author: 'James K.',
    dish: 'Loaded Fries',
    rating: 5,
    text: 'Generous portions, plenty of flavor, and a great side to share.',
    platform: 'Twitter',
    handle: '@jamesk_foodie',
  },
  {
    id: 3,
    author: 'Amina H.',
    dish: 'Crispy Chicken Burger',
    rating: 4,
    text: 'The chicken was crunchy, the toppings were fresh, and the meal hit the spot.',
    platform: 'Instagram',
    handle: '@amina.h',
  },
];

const socialReviews = [
  {
    id: 1,
    author: 'Developer',
    handle: '@techNinja254',
    platform: 'Twitter',
    rating: 5,
    text: 'The double smash burger with extra sauce is my new favorite. Crispy edges, soft bun, and the fries were gone in seconds.',
    likes: '1.2k',
    replies: 45,
    date: '2h ago',
  },
  {
    id: 2,
    author: 'Business Professional',
    handle: '@EntrepreneurKE',
    platform: 'LinkedIn',
    rating: 5,
    text: 'Ordered lunch for the team and everyone found a favorite. The loaded fries and stacked burgers arrived hot and packed with flavor.',
    likes: '856',
    replies: 32,
    date: '1d ago',
  },
  {
    id: 3,
    author: 'Food Blogger',
    handle: '@TasteOfKenya',
    platform: 'Instagram',
    rating: 5,
    text: 'That signature sauce is unreal. The burger was juicy, the bun held up, and the whole meal hit the spot.',
    likes: '2.4k',
    replies: 127,
    date: '3d ago',
  },
  {
    id: 4,
    author: 'Student',
    handle: '@UnivLife_Nai',
    platform: 'TikTok',
    rating: 5,
    text: 'Late-night burger cravings sorted. Great portions, quick pickup, and the shakes are dangerously good.',
    likes: '3.8k',
    replies: 289,
    date: '5d ago',
  },
  {
    id: 5,
    author: 'Family Dad',
    handle: '@FamilyFirst_KE',
    platform: 'Facebook',
    rating: 5,
    text: 'The whole family found something they loved. Crispy chicken, classic cheeseburgers, and sides everyone happily shared.',
    likes: '645',
    replies: 78,
    date: '1w ago',
  },
];

function StoriesSection({ isDark }) {
  const [storyForm, setStoryForm] = useState({ name: '', text: '' });
  const [reviewForm, setReviewForm] = useState({ name: '', dish: '', rating: 0, text: '' });
  const [submittedStories, setSubmittedStories] = useState([]);
  const [submittedReviews, setSubmittedReviews] = useState([]);

  const inputClass = `w-full rounded-xl border px-4 py-3 text-sm outline-none transition-colors focus:ring-2 focus:ring-pink-500/30 ${
    isDark
      ? 'border-neutral-700 bg-neutral-950/70 text-white placeholder-neutral-500 focus:border-pink-500'
      : 'border-stone-200 bg-white text-gray-900 placeholder-gray-400 focus:border-pink-500'
  }`;

  const submitStory = (event) => {
    event.preventDefault();
    setSubmittedStories((stories) => [
      { ...storyForm, id: Date.now() },
      ...stories,
    ]);
    setStoryForm({ name: '', text: '' });
  };

  const submitReview = (event) => {
    event.preventDefault();
    setSubmittedReviews((reviews) => [
      { ...reviewForm, id: Date.now() },
      ...reviews,
    ]);
    setReviewForm({ name: '', dish: '', rating: 0, text: '' });
  };

  return (
    <div className="space-y-14 pb-8">
      <header className="mx-auto max-w-3xl text-center">
        <p className="mb-3 text-xs font-black uppercase tracking-[0.28em] text-pink-500">
          Our Stories
        </p>
        <h2 className="text-3xl font-black uppercase tracking-tight sm:text-4xl">Community voices</h2>
        <p className={`mx-auto mt-3 max-w-2xl text-sm leading-relaxed sm:text-base ${isDark ? 'text-neutral-400' : 'text-gray-600'}`}>
          Guest reviews and social posts from the Drip Burgers community.
        </p>
      </header>

      <section aria-labelledby="share-your-experience-title">
        <h3 id="share-your-experience-title" className="mb-5 text-xl font-black uppercase tracking-tight sm:text-2xl">
          Share your experience
        </h3>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <form onSubmit={submitStory} className={`rounded-3xl border p-5 shadow-sm sm:p-7 ${isDark ? 'border-neutral-800 bg-neutral-900/70' : 'border-stone-200 bg-white'}`}>
            <div className="mb-4 flex items-center gap-2">
              <Camera className="h-5 w-5 text-pink-500" />
              <h4 className="font-bold">Post a story</h4>
            </div>
            <div className="space-y-3">
              <input className={inputClass} value={storyForm.name} onChange={(event) => setStoryForm({ ...storyForm, name: event.target.value })} placeholder="Your name" required />
              <textarea className={inputClass} rows="4" value={storyForm.text} onChange={(event) => setStoryForm({ ...storyForm, text: event.target.value })} placeholder="Tell us about your visit..." required />
              <button type="submit" className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-pink-500 to-rose-500 px-5 py-3 text-xs font-black uppercase tracking-wide text-white transition-transform hover:scale-[1.02]">
                <Send className="h-4 w-4" /> Post story
              </button>
            </div>
          </form>

          <form onSubmit={submitReview} className={`rounded-3xl border p-5 shadow-sm sm:p-7 ${isDark ? 'border-neutral-800 bg-neutral-900/70' : 'border-stone-200 bg-white'}`}>
            <div className="mb-4 flex items-center gap-2">
              <Star className="h-5 w-5 fill-amber-500 text-amber-500" />
              <h4 className="font-bold">Write a review</h4>
            </div>
            <div className="space-y-3">
              <input className={inputClass} value={reviewForm.name} onChange={(event) => setReviewForm({ ...reviewForm, name: event.target.value })} placeholder="Your name" required />
              <input className={inputClass} value={reviewForm.dish} onChange={(event) => setReviewForm({ ...reviewForm, dish: event.target.value })} placeholder="Dish you ordered" required />
              <div className="flex items-center gap-1" aria-label="Choose a rating">
                {[1, 2, 3, 4, 5].map((rating) => (
                  <button key={rating} type="button" onClick={() => setReviewForm({ ...reviewForm, rating })} aria-label={`${rating} stars`}>
                    <Star className={`h-6 w-6 ${rating <= reviewForm.rating ? 'fill-amber-500 text-amber-500' : isDark ? 'text-neutral-700' : 'text-gray-300'}`} />
                  </button>
                ))}
              </div>
              <textarea className={inputClass} rows="3" value={reviewForm.text} onChange={(event) => setReviewForm({ ...reviewForm, text: event.target.value })} placeholder="Tell us about your experience..." required />
              <button type="submit" disabled={!reviewForm.rating} className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-yellow-300 to-amber-500 px-5 py-3 text-xs font-black uppercase tracking-wide text-neutral-950 transition-transform hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-50">
                <Send className="h-4 w-4" /> Submit review
              </button>
            </div>
          </form>
        </div>
      </section>

      {submittedStories.length > 0 && (
        <section aria-labelledby="new-stories-title">
          <h3 id="new-stories-title" className="mb-5 text-xl font-bold sm:text-2xl">Community stories</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {submittedStories.map((story) => (
              <article key={story.id} className={`rounded-2xl border p-5 ${isDark ? 'border-neutral-800 bg-neutral-900/50' : 'border-gray-200 bg-white shadow-sm'}`}>
                <p className={`mb-3 text-sm leading-relaxed ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>“{story.text}”</p>
                <p className="text-sm font-bold">{story.name}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {submittedReviews.length > 0 && (
        <section aria-labelledby="new-reviews-title">
          <h3 id="new-reviews-title" className="mb-5 text-xl font-bold sm:text-2xl">New reviews</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {submittedReviews.map((review) => (
              <article key={review.id} className={`rounded-2xl border p-5 ${isDark ? 'border-neutral-800 bg-neutral-900/50' : 'border-gray-200 bg-white shadow-sm'}`}>
                <div className="mb-3 flex gap-1" aria-label={`${review.rating} out of 5 stars`}>
                  {Array.from({ length: 5 }, (_, index) => <Star key={index} className={`h-4 w-4 ${index < review.rating ? 'fill-amber-500 text-amber-500' : isDark ? 'text-neutral-700' : 'text-gray-300'}`} />)}
                </div>
                <p className={`mb-3 text-sm leading-relaxed ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>“{review.text}”</p>
                <p className="text-sm font-bold">{review.name}</p>
                <p className={`text-xs ${isDark ? 'text-neutral-500' : 'text-gray-500'}`}>Ordered: {review.dish}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="guest-reviews-title">
        <h3 id="guest-reviews-title" className="mb-5 flex items-center gap-2 text-xl font-bold sm:text-2xl">
          <Star className="h-5 w-5 fill-amber-500 text-amber-500" /> Guest Reviews
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {guestReviews.map((review, index) => (
            <motion.article
              key={review.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.08 }}
              className={`flex min-w-0 flex-col rounded-3xl border p-5 ${
                isDark ? 'border-neutral-800 bg-neutral-900/70' : 'border-stone-200 bg-white shadow-sm'
              }`}
            >
              <div className="mb-3 flex gap-1" aria-label={`${review.rating} out of 5 stars`}>
                {Array.from({ length: 5 }, (_, i) => (
                  <Star key={i} className={`h-4 w-4 ${
                    i < review.rating ? 'fill-amber-500 text-amber-500' : isDark ? 'text-neutral-700' : 'text-gray-300'
                  }`} />
                ))}
              </div>
              <p className={`mb-5 flex-1 break-words text-sm leading-relaxed ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
                “{review.text}”
              </p>
              <div className={`border-t pt-3 ${isDark ? 'border-neutral-800' : 'border-gray-100'}`}>
                <p className="font-bold">{review.author}</p>
                <p className={`mb-3 text-xs ${isDark ? 'text-neutral-500' : 'text-gray-500'}`}>Ordered: {review.dish}</p>
                <SocialProfileLink platform={review.platform} handle={review.handle} isDark={isDark} />
              </div>
            </motion.article>
          ))}
        </div>
      </section>

      <section aria-labelledby="social-reviews-title">
        <h3 id="social-reviews-title" className="mb-5 flex items-center gap-2 text-xl font-bold sm:text-2xl">
          <MessageCircle className="h-5 w-5 text-primary" /> Top Social Posts
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {socialReviews.map((review, index) => (
            <motion.article
              key={review.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.06 }}
              className={`min-w-0 rounded-3xl border p-5 ${
                isDark ? 'border-neutral-800 bg-neutral-900/70' : 'border-stone-200 bg-white shadow-sm'
              }`}
            >
              <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="break-words text-sm font-bold">{review.author}</p>
                  <SocialProfileLink platform={review.platform} handle={review.handle} isDark={isDark} />
                </div>
                <SocialProfileLink platform={review.platform} handle={review.handle} isDark={isDark} badge />
              </div>
              <div className="mb-3 flex gap-1" aria-label={`${review.rating} out of 5 stars`}>
                {Array.from({ length: review.rating }, (_, i) => (
                  <Star key={i} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                ))}
              </div>
              <p className={`break-words text-sm leading-relaxed ${isDark ? 'text-neutral-300' : 'text-gray-700'}`}>
                “{review.text}”
              </p>
              <div className={`mt-4 flex flex-wrap justify-between gap-2 border-t pt-3 text-xs ${
                isDark ? 'border-neutral-800 text-neutral-500' : 'border-gray-100 text-gray-500'
              }`}>
                <span>{review.likes} likes · {review.replies} replies</span>
                <span>{review.date}</span>
              </div>
            </motion.article>
          ))}
        </div>
      </section>
    </div>
  );
}

function SocialProfileLink({ platform, handle, isDark, badge = false }) {
  if (typeof handle !== 'string' || !handle.trim()) return null;
  const username = handle.trim().replace(/^@+/, '');
  const platformKey = platform.toLowerCase();
  const profiles = {
    instagram: {
      label: 'Instagram',
      url: `https://www.instagram.com/${encodeURIComponent(username)}/`,
      Icon: Instagram,
    },
    twitter: {
      label: 'X / Twitter',
      url: `https://x.com/${encodeURIComponent(username)}`,
      Icon: Twitter,
    },
    x: {
      label: 'X',
      url: `https://x.com/${encodeURIComponent(username)}`,
      Icon: Twitter,
    },
    linkedin: {
      label: 'LinkedIn',
      url: `https://www.linkedin.com/in/${encodeURIComponent(username)}/`,
      Icon: Linkedin,
    },
    tiktok: {
      label: 'TikTok',
      url: `https://www.tiktok.com/@${encodeURIComponent(username)}`,
      Icon: MessageCircle,
    },
    facebook: {
      label: 'Facebook',
      url: `https://www.facebook.com/${encodeURIComponent(username)}`,
      Icon: Facebook,
    },
  };
  const profile = profiles[platformKey];
  if (!profile || !username) return null;
  const Icon = profile.Icon;

  return (
    <a
      href={profile.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Open ${profile.label} profile for ${handle}`}
      title={`Open ${profile.label} profile`}
      className={`inline-flex max-w-full items-center gap-1.5 rounded-full text-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
        badge
          ? `shrink-0 px-2.5 py-1 text-[10px] font-bold ${
              isDark ? 'bg-amber-500/15 text-amber-400 hover:bg-amber-500/25' : 'bg-amber-100 text-amber-800 hover:bg-amber-200'
            }`
          : `text-[11px] font-semibold hover:underline ${
              isDark ? 'text-neutral-400 hover:text-amber-400' : 'text-gray-500 hover:text-amber-700'
            }`
      }`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      {badge ? profile.label : <span className="break-all">{handle}</span>}
      <ExternalLink className="h-3 w-3 shrink-0 opacity-70" />
    </a>
  );
}

function AboutSection({ isDark }) {
  return (
    <div className="space-y-14 pb-8">
      {/* Main Story */}
      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
        variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
        className={`relative isolate overflow-hidden rounded-[2rem] border p-6 shadow-xl transition-colors duration-300 sm:p-10 md:p-12 ${
          isDark
            ? 'border-neutral-800 bg-gradient-to-br from-neutral-900 via-neutral-900 to-[#17100a]'
            : 'border-stone-200 bg-gradient-to-br from-white via-[#fffdf7] to-amber-50'
        }`}
      >
        <div aria-hidden="true" className="absolute -right-10 -top-14 -z-10 h-48 w-48 rounded-full bg-pink-500/10 blur-3xl" />
        <p className="mb-5 text-xs font-black uppercase tracking-[0.28em] text-pink-500">The idea behind the drip</p>
        <h2 className={`mb-7 max-w-3xl text-3xl font-black uppercase leading-tight tracking-tight sm:text-4xl ${
          isDark ? 'text-white' : 'text-neutral-950'
        }`}>
          Built for big flavor <span className="text-amber-500">and happy hands.</span>
        </h2>
        <p className={`text-lg leading-relaxed mb-6 transition-colors duration-300 ${
          isDark ? 'max-w-3xl text-neutral-300' : 'max-w-3xl text-gray-800'
        }`}>
          Drip Burgers is built around a simple idea: make crave-worthy burgers with bold flavor, quality ingredients, and a little extra drip. Every order is made fresh and stacked to satisfy.
        </p>

        <p className={`text-lg leading-relaxed transition-colors duration-300 ${
          isDark ? 'max-w-3xl text-neutral-300' : 'max-w-3xl text-gray-800'
        }`}>
          From smashed patties and crispy chicken to loaded fries and shakes, we keep the menu focused on comfort-food favorites done right. Pick your stack, make it yours, and dig in.
        </p>
      </motion.div>

      {/* Our Values */}
      <div>
        <motion.h2
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="mb-8 text-3xl font-black uppercase tracking-tighter sm:text-4xl"
        >
          Our Values
        </motion.h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Heart, title: 'Passion', desc: 'We pour our hearts into every dish' },
            { icon: Leaf, title: 'Freshness', desc: 'Fresh ingredients and made-to-order favorites' },
            { icon: Users, title: 'Community', desc: 'Building connections one meal at a time' },
            { icon: Trophy, title: 'Excellence', desc: 'Committed to the highest standards' }
          ].map((value, i) => {
            const Icon = value.icon;
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className={`rounded-3xl border p-6 transition-all duration-300 ${
                  isDark
                    ? 'bg-neutral-900/60 border-neutral-800 hover:border-pink-500/50'
                    : 'bg-white border-stone-200 hover:border-pink-400'
                }`}
              >
                <Icon className={`w-10 h-10 mb-3 transition-colors duration-300 ${
                  isDark ? 'text-amber-400' : 'text-amber-600'
                }`} />
                <h3 className="text-xl font-bold mb-2">{value.title}</h3>
                <p className={`text-sm transition-colors duration-300 ${
                  isDark ? 'text-neutral-400' : 'text-gray-700'
                }`}>{value.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Our Journey */}
      <div>
        <motion.h2
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="mb-8 text-3xl font-black uppercase tracking-tighter sm:text-4xl"
        >
          Our Journey
        </motion.h2>

        <div className="space-y-4">
          {[
            { year: '01', title: 'The First Stack', desc: 'A better burger starts with a hot griddle and fresh ingredients.' },
            { year: '02', title: 'Find Your Drip', desc: 'Build your favorite combo with signature sauces and sides.' },
            { year: '03', title: 'Made Fresh', desc: 'Every order is prepared fresh and packed for the way you eat.' },
            { year: '04', title: 'Pass It Around', desc: 'Big stacks and loaded sides are better shared.' }
          ].map((milestone, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className={`flex gap-4 rounded-3xl border p-5 transition-all duration-300 sm:gap-6 sm:p-6 ${
                isDark
                  ? 'bg-neutral-900/60 border-neutral-800'
                  : 'bg-white border-stone-200'
              }`}
            >
              <div className={`flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl transition-colors duration-300 sm:h-16 sm:w-16 ${
                isDark ? 'bg-amber-500/10' : 'bg-amber-500/15'
              }`}>
                <span className={`font-black text-lg transition-colors duration-300 ${
                  isDark ? 'text-amber-400' : 'text-amber-600'
                }`}>{milestone.year}</span>
              </div>
              <div>
                <h3 className="text-xl font-bold mb-2">{milestone.title}</h3>
                <p className={`transition-colors duration-300 ${
                  isDark ? 'text-neutral-400' : 'text-gray-700'
                }`}>{milestone.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ContactSection({ isDark }) {
  return (
    <div className="space-y-6 pb-8">
      <motion.h2
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
        className="mb-2 text-3xl font-black uppercase tracking-tighter sm:text-4xl"
      >
        Get in Touch
      </motion.h2>
      <p className={`text-lg transition-colors duration-300 ${
        isDark ? 'text-neutral-400' : 'text-gray-700'
      }`}>
        We'd love to hear from you. Reach out through any of these channels.
      </p>

      <div className="space-y-4">
        <motion.a
          href="tel:+254750000100"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className={`flex items-center gap-4 rounded-3xl border p-5 transition-all duration-300 sm:p-6 ${
            isDark
              ? 'bg-neutral-900/60 border-neutral-800 hover:border-amber-500/50'
              : 'bg-white border-stone-200 hover:border-amber-400'
          }`}
        >
          <div className={`flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl transition-colors duration-300 ${
            isDark ? 'bg-amber-500/10' : 'bg-amber-500/15'
          }`}>
            <Phone className="h-5 w-5 text-amber-500" />
          </div>
          <div className="flex-1">
            <p className="font-bold">Call Us</p>
            <p className={`text-sm transition-colors duration-300 ${
              isDark ? 'text-neutral-400' : 'text-gray-600'
            }`}>+254 750 000100</p>
          </div>
        </motion.a>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 }}
          className={`flex items-center gap-4 rounded-3xl border p-5 transition-all duration-300 sm:p-6 ${
            isDark
              ? 'bg-neutral-900/60 border-neutral-800'
              : 'bg-white border-stone-200'
          }`}
        >
          <div className={`flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl transition-colors duration-300 ${
            isDark ? 'bg-pink-500/10' : 'bg-pink-500/10'
          }`}>
            <Mail className="h-5 w-5 text-pink-500" />
          </div>
          <div className="flex-1">
            <p className="font-bold">Email Us</p>
            <p className={`text-sm transition-colors duration-300 ${
              isDark ? 'text-neutral-400' : 'text-gray-600'
            }`}>Email details coming soon</p>
          </div>
        </motion.div>

        <motion.a
          href="https://wa.me/254750000100"
          target="_blank"
          rel="noopener noreferrer"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
          className={`flex items-center gap-4 rounded-3xl border p-5 transition-all duration-300 sm:p-6 ${
            isDark
              ? 'bg-neutral-900/60 border-neutral-800 hover:border-pink-500/50'
              : 'bg-white border-stone-200 hover:border-pink-400'
          }`}
        >
          <div className={`flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl transition-colors duration-300 ${
            isDark ? 'bg-pink-500/10' : 'bg-pink-500/10'
          }`}>
            <MessageCircle className="h-5 w-5 text-pink-500" />
          </div>
          <div className="flex-1">
            <p className="font-bold">WhatsApp</p>
            <p className={`text-sm transition-colors duration-300 ${
              isDark ? 'text-neutral-400' : 'text-gray-600'
            }`}>Call during the outlet's listed hours, 10:00 AM–9:45 PM</p>
          </div>
        </motion.a>
      </div>

      {/* Social Links */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="pt-8 border-t" style={{
          borderColor: isDark ? 'rgb(38 38 38)' : 'rgb(209 213 219)'
        }}
      >
        <h3 className="text-xl font-bold mb-4">Follow Our Journey</h3>
        <div className="flex gap-3">
          <a
            href="https://www.instagram.com/dripburgerske"
            target="_blank"
            rel="noreferrer"
            className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-pink-500/20 bg-pink-500/10 p-4 font-semibold text-pink-500 transition-colors hover:bg-pink-500/20"
          >
            <Instagram className="w-5 h-5" />
            <span>Instagram</span>
          </a>
          <a
            href="https://www.facebook.com/profile.php?id=100088228102941"
            target="_blank"
            rel="noreferrer"
            className={`flex flex-1 items-center justify-center gap-2 rounded-2xl border p-4 font-semibold transition-colors ${
              isDark ? 'border-neutral-700 bg-neutral-800 hover:bg-neutral-700' : 'border-stone-200 bg-stone-100 hover:bg-stone-200'
            }`}
          >
            <Facebook className="w-5 h-5" />
            <span>Facebook</span>
          </a>
          <a
            href="https://www.tiktok.com/@dripburgers"
            target="_blank"
            rel="noreferrer"
            className={`flex flex-1 items-center justify-center gap-2 rounded-2xl border p-4 font-semibold transition-colors ${
              isDark ? 'border-neutral-700 bg-neutral-800 hover:bg-neutral-700' : 'border-stone-200 bg-stone-100 hover:bg-stone-200'
            }`}
          >
            <Music2 className="w-5 h-5" />
            <span>TikTok</span>
          </a>
        </div>
      </motion.div>
    </div>
  );
}

function DirectionsSection({ isDark }) {
  return (
    <div className="space-y-6 pb-8">
      <motion.h2
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
        className="mb-2 text-3xl font-black uppercase tracking-tighter sm:text-4xl"
      >
        Find Us
      </motion.h2>
      <p className={`rounded-3xl border p-6 text-base leading-relaxed sm:p-8 sm:text-lg ${
        isDark ? 'border-neutral-800 bg-neutral-900/70 text-neutral-300' : 'border-stone-200 bg-white text-gray-700'
      }`}>
        The Mombasa Road outlet is near Big Square, Nairobi. It lists daily opening
        hours of 10:00 AM to 9:45 PM; call +254 750 000100 to confirm before visiting.
      </p>
    </div>
  );
}

export default BrandPage;
