"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";

const slides = [
  {
    src: "https://farm2hope.com/wp-content/uploads/2022/11/04-slide3a-gfd-1900-540.jpg",
    alt: "Entrepreneurship",
  },
  {
    src: "https://farm2hope.com/wp-content/uploads/2022/11/woman-supermarket-reading-nutrition-values-from-product-by-shelf-1900-540-scaled-1900x540.jpg",
    alt: "Choosing healthy food",
  },
  {
    src: "https://farm2hope.com/wp-content/uploads/2022/11/chest-up-shot-young-peasant-cultivating-strawberry-large-greenhouse1900-540-scaled-1900x540.jpg",
    alt: "A grower tending strawberry plants",
  },
  {
    src: "https://farm2hope.com/wp-content/uploads/2022/11/02-Mobile-Grapes_1900x540.jpg",
    alt: "Fresh grapes",
  },
  {
    src: "https://farm2hope.com/wp-content/uploads/2022/11/03-DP-Entreprenure_1900x540-2.jpg",
    alt: "Agritech entrepreneurship",
  },
];

export function Farm2HopeHero({ title }: { title: string }) {
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const timer = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % slides.length);
    }, 5000);

    return () => window.clearInterval(timer);
  }, []);

  function showPreviousSlide() {
    setActiveSlide((current) => (current - 1 + slides.length) % slides.length);
  }

  function showNextSlide() {
    setActiveSlide((current) => (current + 1) % slides.length);
  }

  return (
    <section className="f2h-hero" aria-label="Farm2Hope">
      <div className="f2h-hero__tagline">
        <h1>{title}</h1>
      </div>
      <div
        className="f2h-carousel"
        role="region"
        aria-label="Farm2Hope featured images"
        aria-roledescription="carousel"
      >
        {slides.map((slide, index) => (
          <div
            className={`f2h-carousel__slide${index === activeSlide ? " is-active" : ""}`}
            aria-hidden={index !== activeSlide}
            key={slide.src}
          >
            <Image
              src={slide.src}
              alt={slide.alt}
              fill
              priority={index === 0}
              sizes="100vw"
            />
          </div>
        ))}
        <button
          className="f2h-carousel__control f2h-carousel__control--previous"
          type="button"
          aria-label="Previous featured image"
          onClick={showPreviousSlide}
        >
          <ChevronLeft aria-hidden="true" />
        </button>
        <button
          className="f2h-carousel__control f2h-carousel__control--next"
          type="button"
          aria-label="Next featured image"
          onClick={showNextSlide}
        >
          <ChevronRight aria-hidden="true" />
        </button>
        <div className="f2h-carousel__progress" aria-hidden="true">
          <span style={{ transform: `translateX(${activeSlide * 100}%)` }} />
        </div>
      </div>
    </section>
  );
}
