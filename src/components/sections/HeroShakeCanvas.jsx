import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useCurrency } from '@/context/CurrencyContext';
import { formatMenuPrice } from '@/lib/menuPrice';

const CANVAS_WIDTH = 600;
const CUP_MIN_Y = 25;
const CUP_MAX_Y = 254;
const CUP_RENDER_HEIGHT = CUP_MAX_Y - CUP_MIN_Y;
const SHAKE_CAROUSEL_INTERVAL_MS = 5000;

function getShakePalette(name = '') {
  if (/chocolate|oreo|twix|snickers|espresso/i.test(name)) {
    return {
      body: '#4e291d',
      highlight: '#75452e',
      deep: '#1e100c',
      swirl: '#fff8f1',
      drizzle: '#4b2014',
      straw: '#ef4444',
      marbleOpacity: 0.42,
    };
  }
  if (/blue|bubblegum|lagoon/i.test(name)) {
    return {
      body: '#08aeda',
      highlight: '#48cbe9',
      deep: '#07536f',
      swirl: '#f5fdff',
      drizzle: '#00a9e3',
      straw: '#2563eb',
      marbleOpacity: 0.58,
    };
  }
  if (/strawberry|berry/i.test(name)) {
    return {
      body: '#d94f74',
      highlight: '#f17b98',
      deep: '#721e3b',
      swirl: '#fff0f4',
      drizzle: '#d83c69',
      straw: '#ef476f',
      marbleOpacity: 0.38,
    };
  }
  if (/biscoff|caramel/i.test(name)) {
    return {
      body: '#b8753d',
      highlight: '#d99b60',
      deep: '#674026',
      swirl: '#fff3df',
      drizzle: '#9e5429',
      straw: '#d97706',
      marbleOpacity: 0.34,
    };
  }
  if (/vanilla/i.test(name)) {
    return {
      body: '#e6c987',
      highlight: '#f5e1b5',
      deep: '#a67836',
      swirl: '#fff8e7',
      drizzle: '#b7791f',
      straw: '#f59e0b',
      marbleOpacity: 0.34,
    };
  }
  if (/mojito/i.test(name)) {
    return {
      body: '#71c9b0',
      highlight: '#a8e7d0',
      deep: '#237f72',
      swirl: '#f2fff9',
      drizzle: '#38a886',
      straw: '#34d399',
      marbleOpacity: 0.4,
    };
  }
  return {
    body: '#c79762',
    highlight: '#e4bd8c',
    deep: '#79502e',
    swirl: '#fff4df',
    drizzle: '#a15c24',
    straw: '#f59e0b',
    marbleOpacity: 0.34,
  };
}

function drawCup(ctx, center, palette, brandImage, time, scale, topOffset) {
  ctx.save();
  ctx.translate(center, topOffset);
  ctx.scale(scale, scale);
  ctx.translate(-center, 0);

  const top = 72;
  const cupPath = () => {
    ctx.beginPath();
    ctx.moveTo(center - 50, top + 25);
    ctx.lineTo(center + 50, top + 25);
    ctx.lineTo(center + 35, top + 168);
    ctx.quadraticCurveTo(center, top + 180, center - 35, top + 168);
    ctx.closePath();
  };

  ctx.save();
  ctx.translate(center, 0);
  ctx.rotate(Math.sin(time * 0.45 + center) * 0.002);
  ctx.translate(-center, 0);

  ctx.save();
  ctx.translate(center + 16, top + 26);
  ctx.rotate(0.13);
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.roundRect(-4, -62, 8, 113, 3);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-4, -62, 8, 113, 3);
  ctx.clip();
  ctx.strokeStyle = palette.straw;
  ctx.lineWidth = 2.5;
  for (let y = -72; y < 54; y += 15) {
    ctx.beginPath();
    ctx.moveTo(-6, y);
    ctx.lineTo(6, y + 8);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();

  // The drink sits behind the clear, tapered PET wall.
  ctx.save();
  cupPath();
  ctx.clip();

  const drinkGradient = ctx.createLinearGradient(center - 38, top + 27, center + 35, top + 178);
  drinkGradient.addColorStop(0, palette.highlight);
  drinkGradient.addColorStop(0.24, palette.body);
  drinkGradient.addColorStop(0.72, palette.body);
  drinkGradient.addColorStop(1, palette.deep);
  ctx.fillStyle = drinkGradient;
  ctx.fillRect(center - 55, top + 26, 110, 155);

  const surfaceY = top + 30 + Math.sin(time * 0.42 + center) * 0.8;
  ctx.beginPath();
  ctx.ellipse(center, surfaceY, 48, 5, 0, 0, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = palette.swirl;
  ctx.fill();

  const liquidHighlight = ctx.createLinearGradient(center - 42, 0, center - 27, 0);
  liquidHighlight.addColorStop(0, 'rgba(255,255,255,0.28)');
  liquidHighlight.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.beginPath();
  ctx.roundRect(center - 43, top + 72, 10, 84, 5);
  ctx.fillStyle = liquidHighlight;
  ctx.fill();

  const syrup = ctx.createLinearGradient(center + 20, top + 76, center + 33, top + 140);
  syrup.addColorStop(0, palette.swirl);
  syrup.addColorStop(0.18, palette.drizzle);
  syrup.addColorStop(1, palette.deep);
  ctx.beginPath();
  ctx.moveTo(center + 23, top + 80);
  ctx.bezierCurveTo(center + 18, top + 96, center + 29, top + 106, center + 25, top + 120);
  ctx.bezierCurveTo(center + 23, top + 130, center + 32, top + 137, center + 29, top + 148);
  ctx.strokeStyle = syrup;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();

  const liquidDrift = Math.sin(time * 0.28 + center * 0.01) * 1.8;
  ctx.globalAlpha = palette.marbleOpacity;
  ctx.filter = 'blur(1.2px)';
  ctx.strokeStyle = palette.swirl;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(center - 27, top + 46);
  ctx.bezierCurveTo(
    center - 7 + liquidDrift, top + 66,
    center - 40 - liquidDrift, top + 84,
    center - 17, top + 105
  );
  ctx.bezierCurveTo(
    center + 4 + liquidDrift, top + 125,
    center - 4, top + 144,
    center + 22, top + 163
  );
  ctx.stroke();

  ctx.globalAlpha *= 0.58;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(center + 34, top + 58);
  ctx.bezierCurveTo(
    center + 19, top + 77,
    center + 43 + liquidDrift, top + 91,
    center + 27, top + 112
  );
  ctx.bezierCurveTo(
    center + 14 - liquidDrift, top + 132,
    center + 32, top + 146,
    center + 20, top + 160
  );
  ctx.stroke();

  ctx.globalAlpha = palette.marbleOpacity * 0.48;
  ctx.lineWidth = 5;
  const mixingBandY = top + 68 + liquidDrift;
  ctx.beginPath();
  ctx.moveTo(center - 44, mixingBandY);
  ctx.bezierCurveTo(
    center - 23, mixingBandY - 5,
    center + 1, mixingBandY + 6,
    center + 43, mixingBandY - 1
  );
  ctx.stroke();
  ctx.globalAlpha = palette.marbleOpacity * 0.3;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(center - 42, top + 126 - liquidDrift);
  ctx.bezierCurveTo(
    center - 20, top + 120 - liquidDrift,
    center + 14, top + 133 + liquidDrift,
    center + 39, top + 126
  );
  ctx.stroke();
  ctx.filter = 'none';
  ctx.globalAlpha = 1;
  ctx.restore();

  const glassGradient = ctx.createLinearGradient(center - 50, 0, center + 50, 0);
  glassGradient.addColorStop(0, 'rgba(255,255,255,0.7)');
  glassGradient.addColorStop(0.1, 'rgba(255,255,255,0.1)');
  glassGradient.addColorStop(0.48, 'rgba(255,255,255,0.015)');
  glassGradient.addColorStop(0.88, 'rgba(255,255,255,0.08)');
  glassGradient.addColorStop(1, 'rgba(255,255,255,0.48)');
  cupPath();
  ctx.fillStyle = glassGradient;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.78)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Fine vertical reflections and a molded rolled rim give the cup its plastic sheen.
  ctx.beginPath();
  ctx.moveTo(center - 44, top + 34);
  ctx.lineTo(center - 31, top + 158);
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(center + 45, top + 35);
  ctx.lineTo(center + 33, top + 158);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.beginPath();
  ctx.roundRect(center - 55, top + 20, 110, 10, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.88)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(center, top + 20, 50, 5, 0, Math.PI, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.82)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Soft-serve topping uses layered shaded curves rather than a flat cartoon silhouette.
  const cream = ctx.createLinearGradient(center - 30, top - 26, center + 24, top + 26);
  cream.addColorStop(0, '#fffefa');
  cream.addColorStop(0.52, '#fff5e8');
  cream.addColorStop(1, '#e8d5c1');
  ctx.shadowColor = 'rgba(0,0,0,0.28)';
  ctx.shadowBlur = 5;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = cream;
  ctx.beginPath();
  ctx.moveTo(center - 43, top + 23);
  ctx.bezierCurveTo(center - 54, top + 17, center - 45, top + 7, center - 34, top + 6);
  ctx.bezierCurveTo(center - 42, top - 4, center - 31, top - 15, center - 20, top - 10);
  ctx.bezierCurveTo(center - 25, top - 26, center - 7, top - 33, center + 1, top - 22);
  ctx.bezierCurveTo(center + 7, top - 38, center + 25, top - 29, center + 23, top - 13);
  ctx.bezierCurveTo(center + 39, top - 15, center + 43, top - 1, center + 34, top + 9);
  ctx.bezierCurveTo(center + 47, top + 12, center + 49, top + 21, center + 40, top + 24);
  ctx.closePath();
  ctx.fill();

  // A little cream rolls over the rim in two short, rounded drips.
  ctx.beginPath();
  ctx.moveTo(center - 43, top + 16);
  ctx.bezierCurveTo(center - 49, top + 17, center - 49, top + 21, center - 46, top + 25);
  ctx.lineTo(center - 45, top + 39);
  ctx.quadraticCurveTo(center - 44, top + 44, center - 41, top + 39);
  ctx.lineTo(center - 39, top + 24);
  ctx.quadraticCurveTo(center - 36, top + 20, center - 36, top + 17);
  ctx.closePath();
  ctx.moveTo(center + 36, top + 15);
  ctx.bezierCurveTo(center + 41, top + 17, center + 43, top + 20, center + 45, top + 23);
  ctx.lineTo(center + 45, top + 35);
  ctx.quadraticCurveTo(center + 45, top + 41, center + 42, top + 42);
  ctx.quadraticCurveTo(center + 38, top + 40, center + 39, top + 35);
  ctx.lineTo(center + 38, top + 23);
  ctx.quadraticCurveTo(center + 34, top + 19, center + 34, top + 17);
  ctx.closePath();
  ctx.fillStyle = cream;
  ctx.fill();
  ctx.shadowOffsetY = 0;
  ctx.shadowBlur = 0;

  ctx.beginPath();
  ctx.moveTo(center - 34, top + 6);
  ctx.bezierCurveTo(center - 20, top + 1, center - 11, top + 14, center + 1, top + 8);
  ctx.bezierCurveTo(center + 13, top + 1, center + 23, top + 9, center + 34, top + 7);
  ctx.strokeStyle = 'rgba(196,166,139,0.28)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.strokeStyle = palette.drizzle;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(center - 36, top + 1);
  ctx.bezierCurveTo(center - 27, top + 11, center - 17, top + 4, center - 10, top + 8);
  ctx.bezierCurveTo(center - 3, top + 13, center + 4, top + 3, center + 11, top + 7);
  ctx.bezierCurveTo(center + 21, top + 12, center + 26, top + 1, center + 32, top + 3);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(center - 20, top - 6);
  ctx.quadraticCurveTo(center - 12, top - 11, center - 5, top - 5);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(center + 34, top + 11);
  ctx.quadraticCurveTo(center + 40, top + 21, center + 36, top + 32);
  ctx.stroke();

  const brandCenterY = top + 103;
  const brandWidth = 61.2;
  const brandHeight = 64.6;
  const brandRadiusX = brandWidth / 2;
  const brandRadiusY = brandHeight / 2;

  ctx.fillStyle = '#09090b';
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(center, brandCenterY, brandRadiusX, brandRadiusY, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (brandImage) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(center, brandCenterY, brandRadiusX - 1, brandRadiusY - 1, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(brandImage, center - brandRadiusX, brandCenterY - brandRadiusY, brandWidth, brandHeight);
    ctx.restore();
  } else {
    ctx.fillStyle = '#fbbf24';
    ctx.font = '900 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DRIP', center, brandCenterY + 3);
  }

  const condensation = [
    [-31, 92, 1.1], [35, 101, 1], [-26, 137, 0.8], [31, 151, 1.2],
  ];
  condensation.forEach(([x, y, radius]) => {
    ctx.beginPath();
    ctx.arc(center + x, top + y, radius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fill();
  });
  ctx.restore();
  ctx.restore();
}

export default function HeroShakeCanvas({ shakes = [], onAddShake }) {
  const canvasRef = useRef(null);
  const [isExpanded, setIsExpanded] = useState(true);
  const [brandImage, setBrandImage] = useState(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [slideDirection, setSlideDirection] = useState(1);
  const [isCarouselHovered, setIsCarouselHovered] = useState(false);
  const [isCarouselFocused, setIsCarouselFocused] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  const { format } = useCurrency();
  const selectedIndex = shakes.length ? activeIndex % shakes.length : 0;
  const carouselShakes = useMemo(() => {
    if (!shakes.length) return [];
    return Array.from(
      { length: Math.min(2, shakes.length) },
      (_, offset) => shakes[(selectedIndex + offset) % shakes.length]
    );
  }, [selectedIndex, shakes]);

  useEffect(() => {
    if (
      !isExpanded
      || prefersReducedMotion
      || isCarouselHovered
      || isCarouselFocused
      || shakes.length < 2
    ) return undefined;

    const timerId = window.setInterval(() => {
      setSlideDirection(1);
      setActiveIndex((index) => (index + 1) % shakes.length);
    }, SHAKE_CAROUSEL_INTERVAL_MS);

    return () => window.clearInterval(timerId);
  }, [isCarouselFocused, isCarouselHovered, isExpanded, prefersReducedMotion, shakes.length]);

  useEffect(() => {
    const image = new window.Image();
    image.onload = () => setBrandImage(image);
    image.onerror = () => console.error('Unable to load the Drip cup logo image.');
    image.src = `${import.meta.env.BASE_URL}drip-cup-brand.png`;

    return () => {
      image.onload = null;
      image.onerror = null;
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !shakes.length) return undefined;

    let frameId;
    const draw = (now) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      const pixelWidth = Math.round(rect.width * pixelRatio);
      const pixelHeight = Math.round(rect.height * pixelRatio);
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
      }
      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      ctx.clearRect(0, 0, rect.width, rect.height);
      const time = prefersReducedMotion ? 0 : now / 1000;
      const scale = Math.min(rect.width / CANVAS_WIDTH, 1.15);
      const centers = carouselShakes.length === 1
        ? [rect.width / 2]
        : [rect.width * 0.16, rect.width * 0.84];
      const topOffset = (rect.height - CUP_RENDER_HEIGHT * scale) / 2 - CUP_MIN_Y * scale;
      carouselShakes.forEach((shake, index) => {
        drawCup(
          ctx,
          centers[index],
          getShakePalette(shake.name),
          brandImage,
          time,
          scale,
          topOffset
        );
      });

      if (!prefersReducedMotion) frameId = window.requestAnimationFrame(draw);
    };

    const resizeObserver = typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(() => draw(performance.now()));
    const handleResize = () => draw(performance.now());
    resizeObserver?.observe(canvas);
    window.addEventListener('resize', handleResize);
    draw(performance.now());

    return () => {
      if (frameId) window.cancelAnimationFrame(frameId);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', handleResize);
    };
  }, [brandImage, carouselShakes, prefersReducedMotion]);

  if (!shakes.length) return null;

  const handleCanvasClick = (event) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const scale = Math.min(rect.width / CANVAS_WIDTH, 1.15);
    const centers = carouselShakes.length === 1
      ? [rect.width / 2]
      : [rect.width * 0.16, rect.width * 0.84];
    const topOffset = (rect.height - CUP_RENDER_HEIGHT * scale) / 2 - CUP_MIN_Y * scale;
    if (
      y < topOffset + CUP_MIN_Y * scale
      || y > topOffset + CUP_MAX_Y * scale
    ) return;
    const shakeIndex = centers.findIndex((center) => Math.abs(x - center) < 53 * scale);
    if (shakeIndex >= 0) onAddShake(carouselShakes[shakeIndex]);
  };

  const shiftCarousel = (direction) => {
    setSlideDirection(direction);
    setActiveIndex((index) => (index + direction + shakes.length) % shakes.length);
  };

  return (
    <section
      aria-label="Featured milkshakes"
      className="relative z-20 mx-auto w-full max-w-none px-2 pb-3 pt-1 md:absolute md:bottom-0 md:left-1/2 md:-translate-x-1/2 md:pb-14"
    >
      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            key="featured-shakes-content"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.24 }}
            className="overflow-hidden"
          >
            <canvas
              ref={canvasRef}
              aria-hidden="true"
              onClick={handleCanvasClick}
              className="h-[clamp(12rem,32vw,20rem)] w-full cursor-pointer touch-manipulation drop-shadow-[0_12px_28px_rgba(0,0,0,0.45)]"
            />
            <div
              className="mx-auto -mt-2 flex max-w-md items-center justify-center gap-2"
              onMouseEnter={() => setIsCarouselHovered(true)}
              onMouseLeave={() => setIsCarouselHovered(false)}
              onFocusCapture={() => setIsCarouselFocused(true)}
              onBlurCapture={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) {
                  setIsCarouselFocused(false);
                }
              }}
            >
              {shakes.length > 1 && (
                <button
                  type="button"
                  aria-label="Previous available shake"
                  onClick={() => shiftCarousel(-1)}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 bg-black/55 text-white/80 transition hover:border-amber-300/70 hover:text-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              )}
              <div aria-live="polite" aria-atomic="true" className="min-w-0 flex-1">
                <AnimatePresence mode="wait" initial={false}>
                  {carouselShakes[0] && (
                    <motion.button
                      key={carouselShakes[0].documentId || carouselShakes[0].id}
                      type="button"
                      initial={{ opacity: 0, x: slideDirection * 16 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: slideDirection * -16 }}
                      transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
                      onClick={() => onAddShake(carouselShakes[0])}
                      aria-label={`Add ${carouselShakes[0].name} to cart for ${formatMenuPrice(carouselShakes[0], format)}`}
                      className="inline-flex min-h-10 w-full min-w-0 flex-col items-center justify-center gap-1 rounded-xl border border-white/15 bg-black/55 px-2 py-1.5 text-[9px] font-black uppercase tracking-wide text-white backdrop-blur-md transition hover:border-amber-300/70 hover:bg-black/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 active:scale-[0.98] sm:flex-row sm:gap-2 sm:px-3 sm:text-[11px]"
                    >
                      <span className="flex min-w-0 items-center gap-1.5">
                        <Plus className="h-3 w-3 shrink-0 text-amber-300" />
                        <span className="truncate">{carouselShakes[0].name}</span>
                      </span>
                      <span className="shrink-0 text-amber-200">
                        {formatMenuPrice(carouselShakes[0], format)}
                      </span>
                    </motion.button>
                  )}
                </AnimatePresence>
              </div>
              {shakes.length > 1 && (
                <button
                  type="button"
                  aria-label="Next available shake"
                  onClick={() => shiftCarousel(1)}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 bg-black/55 text-white/80 transition hover:border-amber-300/70 hover:text-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <div role="group" aria-label="Featured shake display" className="mt-1 flex h-8 items-center justify-center gap-2">
        <button
          type="button"
          aria-label="Show cups and suggested prices"
          aria-pressed={isExpanded}
          title="Show cups and suggested prices"
          onClick={() => setIsExpanded(true)}
          className="flex h-8 w-8 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
        >
          <span className={`h-2 w-2 rounded-full transition-colors ${isExpanded ? 'bg-amber-300' : 'bg-white/45 hover:bg-white/75'}`} />
        </button>
        <button
          type="button"
          aria-label="Collapse cups and suggested prices"
          aria-pressed={!isExpanded}
          title="Collapse cups and suggested prices"
          onClick={() => setIsExpanded(false)}
          className="flex h-8 w-8 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
        >
          <span className={`h-2 w-2 rounded-full transition-colors ${!isExpanded ? 'bg-amber-300' : 'bg-white/45 hover:bg-white/75'}`} />
        </button>
      </div>
    </section>
  );
}
