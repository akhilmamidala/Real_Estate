import React from 'react';

const CTASection: React.FC = () => {
  return (
    <section className="bg-primary py-24 relative overflow-hidden">
      {/* Background Pattern */}
        <img
          src="/src/images/Abstract architectural texture with light and shadow.png"
          alt=""
          loading="lazy"
          decoding="async"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover mix-blend-overlay"
        />
        <div className="absolute top-0 left-1/4 w-96"/>

      <div className="max-w-[1280px] mx-auto px-8 text-center relative z-10">
        <h2 className="font-fraunces text-5xl text-primary-foreground mb-6">
          Ready to Find Your Dream Home?
        </h2>
        <p className="font-manrope font-light text-xl text-primary-foreground/90 mb-10 max-w-[680px] mx-auto">
          Join thousands of satisfied homeowners who found their perfect property with BuildEstate's AI-powered platform.
        </p>
        <div className="flex gap-4 justify-center">
          <button className="bg-card text-primary font-manrope font-bold text-lg px-10 py-4 rounded-xl shadow-lg hover:shadow-2xl transition-[box-shadow,transform] active:scale-[0.96]">
            Get Started
          </button>
          <button className="border-2 border-primary-foreground text-primary-foreground font-manrope font-bold text-lg px-10 py-4 rounded-xl hover:bg-primary-foreground hover:text-primary transition-[background-color,color,transform] active:scale-[0.96]">
            Schedule a Demo
          </button>
        </div>
      </div>
    </section>
  );
};

export default CTASection;
