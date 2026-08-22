import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import happyHomeowner1 from '../../images/Happy Homeowners_1.jpg';
import happyHomeowner2 from '../../images/Happy Homeowners_2.jpg';
import happyHomeowner3 from '../../images/Team section.jpg';
import rightFeatureCard from '../../images/Right side feature card.jpg';

const HeroSection: React.FC = () => {
  const prefersReducedMotion = useReducedMotion();
  const propertyImages = [
    happyHomeowner1,
    happyHomeowner2,
    happyHomeowner3,
    rightFeatureCard,
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2,
        delayChildren: 0.3
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.8, ease: "easeOut" as const }
    }
  };

  return (
    <section className="relative bg-muted pt-20 pb-32 overflow-hidden">
        {/* Background decorative blurs */}
        <motion.div
          animate={prefersReducedMotion ? {} : {
            scale: [1, 1.2, 1],
            opacity: [0.3, 0.5, 0.3],
            x: [0, 20, 0],
            y: [0, -20, 0],
          }}
          transition={{
            duration: 8,
            repeat: prefersReducedMotion ? 0 : Infinity,
            ease: "easeInOut" as const
          }}
          className="absolute right-0 top-14 w-64 h-64 bg-primary/10 rounded-full blur-[32px]"
        />
        <motion.div
          animate={prefersReducedMotion ? {} : {
            scale: [1, 1.1, 1],
            opacity: [0.2, 0.4, 0.2],
            x: [0, -30, 0],
            y: [0, 30, 0],
          }}
          transition={{
            duration: 10,
            delay: 1,
            repeat: prefersReducedMotion ? 0 : Infinity,
            ease: "easeInOut" as const
          }}
          className="absolute left-[738px] bottom-22 w-64 h-64 bg-accent/20 rounded-full blur-[32px]"
        />

        <div className="max-w-[1280px] mx-auto px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left Content */}
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
            >
              {/* Badge */}
              <motion.div variants={itemVariants} className="inline-flex items-center gap-3 bg-accent/10 border border-accent/20 rounded-full px-4 py-2 mb-10">
                <div className="w-2 h-2 bg-accent rounded-full" />
                <span className="font-manrope font-bold text-xs text-accent uppercase tracking-wider">
                  AI-Powered Real Estate
                </span>
              </motion.div>

              {/* Heading */}
              <motion.h1 data-speakable variants={itemVariants} className="font-fraunces text-[56px] lg:text-[70px] leading-[1.1] text-foreground mb-8">
                Discover Your<br />
                <span className="italic text-accent">Dream Home</span> with<br />
                AI Intelligence
              </motion.h1>

              {/* Description */}
              <motion.p data-speakable variants={itemVariants} className="font-manrope font-light text-xl leading-7 text-muted-foreground mb-12 max-w-[676px]">
                Find flats, villas, and apartments in Mumbai, Delhi, Bangalore, Ahmedabad, and Pune.
                BuildEstate uses AI-powered search and live market analysis to match you with the right property.
              </motion.p>

              {/* CTA Buttons */}
              <motion.div variants={itemVariants} className="flex flex-wrap gap-4 mb-10">
                <Link
                  to="/properties"
                  className="bg-accent text-accent-foreground font-manrope font-bold text-lg px-8 py-4 rounded-xl shadow-[0px_10px_15px_-3px_color-mix(in_srgb,var(--accent)_25%,transparent),0px_4px_6px_-4px_color-mix(in_srgb,var(--accent)_25%,transparent)] hover:brightness-90 hover:shadow-xl transition-[filter,box-shadow,transform] active:scale-[0.96] inline-flex items-center"
                >
                  Explore Properties
                  <span className="font-material-icons text-sm ml-2" aria-hidden="true">arrow_forward</span>
                </Link>
                <Link
                  to="/ai-hub"
                  className="border-2 border-border text-foreground font-manrope font-bold text-lg px-8 py-4 rounded-xl hover:border-accent hover:text-accent transition-[color,border-color] active:scale-[0.96] inline-flex items-center"
                >
                  <span className="font-material-icons text-2xl text-accent mr-2" aria-hidden="true">smart_toy</span>
                  {import.meta.env.PROD ? 'AI Property Hub' : 'Try AI Search'}
                </Link>
              </motion.div>

              {/* Social Proof */}
              <motion.div variants={itemVariants} className="flex items-center gap-4">
                <div className="flex -space-x-2">
                  <img src={propertyImages[0]} alt="" className="w-10 h-10 rounded-full border-2 border-muted object-cover" />
                  <img src={propertyImages[1]} alt="" className="w-10 h-10 rounded-full border-2 border-muted object-cover" />
                  <img src={propertyImages[2]} alt="" className="w-10 h-10 rounded-full border-2 border-muted object-cover" />
                  <div className="w-10 h-10 bg-foreground rounded-full border-2 border-muted flex items-center justify-center">
                    <span className="font-manrope font-bold text-xs text-background">+2k</span>
                  </div>
                </div>
                <span className="font-manrope text-sm text-muted-foreground">
                  Join 2,000+ happy homeowners
                </span>
              </motion.div>
            </motion.div>

            {/* Right - Featured Property Card */}
            <div className="relative">
              <div className="rounded-2xl overflow-hidden shadow-2xl">
                <div className="relative h-[625px]">
                  <img
                    src={propertyImages[3]}
                    alt="Villa Serenity"
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  {/* Property Info Overlay */}
                  <div className="absolute bottom-6 left-6 right-6 backdrop-blur-md bg-card/90 border border-border rounded-xl p-4 shadow-lg">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="font-fraunces font-bold text-lg text-foreground mb-1">Villa Serenity</h3>
                        <p className="font-space-mono text-xs text-muted-foreground uppercase tracking-wide">Beverly Hills, CA</p>
                      </div>
                      <div className="bg-accent/10 px-2 py-1 rounded">
                        <span className="font-manrope font-bold text-xs text-accent">AI MATCH: 98%</span>
                      </div>
                    </div>
                    <div className="border-t border-border pt-3 flex items-center justify-between">
                      <span className="font-space-mono text-sm text-muted-foreground">$4,250,000</span>
                      <div className="flex items-center gap-4 text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <span className="font-material-icons text-xs" aria-hidden="true">bed</span>
                          <span className="font-manrope text-sm">4</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="font-material-icons text-xs" aria-hidden="true">shower</span>
                          <span className="font-manrope text-sm">3.5</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
  );
};

export default HeroSection;
