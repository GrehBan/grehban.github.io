import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const mm = gsap.matchMedia();

mm.add("(prefers-reduced-motion: no-preference)", () => {
  // Subtle hero entrance (elements stay readable even before animation starts)
  const heroItems = document.querySelectorAll("[data-hero-reveal]");
  if (heroItems.length) {
    gsap.from(heroItems, {
      y: 18,
      opacity: 0,
      duration: 0.72,
      stagger: 0.08,
      ease: "power3.out",
      clearProps: "transform,opacity",
    });
  }

  // Scroll-triggered reveal for sections and cards
  const sections = document.querySelectorAll("[data-reveal]");
  sections.forEach((el) => {
    gsap.from(el, {
      y: 14,
      opacity: 0,
      duration: 0.45,
      ease: "power2.out",
      clearProps: "transform,opacity",
      scrollTrigger: {
        trigger: el,
        start: "top 95%",
        once: true,
      },
    });
  });

  // Subtle horizontal nudge on the watermark monogram while scrolling
  const watermark = document.querySelector("[data-watermark]");
  if (watermark) {
    gsap.to(watermark, {
      y: 48,
      ease: "none",
      scrollTrigger: {
        trigger: watermark.parentElement,
        start: "top top",
        end: "bottom top",
        scrub: 0.6,
      },
    });
  }
});
