import React, { lazy, Suspense } from "react";
import Hero from "./Hero";

// Below-the-fold sections are lazy-loaded so the Swiper bundle stays out of
// the initial page load
const ExploreCategory = lazy(() => import("./ExploreCategory"));
const CategorySwiperSection = lazy(() => import("./CategorySwiperSection"));

const Home = () => {
  return (
    <div>
      <Hero />
      <Suspense fallback={null}>
        <ExploreCategory />
      </Suspense>
      <Suspense fallback={null}>
        <CategorySwiperSection />
      </Suspense>
    </div>
  );
};

export default Home;
