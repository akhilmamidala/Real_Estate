import React from 'react';
import { Check, ArrowRight, Sparkles } from 'lucide-react';

const AboutAISection: React.FC = () => {
  const imgVerticalArchitecturalDetail = "https://images.unsplash.com/photo-1695067440629-b5e513976100?w=600";

  const features = [
    "Predictive Market Analysis",
    "Hyper-local Neighborhood Data",
    "Investment Value Projection",
    "Lifestyle Compatibility Scoring"
  ];

  return (
    <section className="bg-muted border-t border-border py-24">
      <div className="max-w-[1280px] mx-auto px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          {/* Left - Content */}
          <div>
            {/* Label */}
            <div className="mb-6">
              <p className="font-space-mono text-xs text-accent uppercase tracking-[1.2px]">
                The Engine
              </p>
            </div>

            {/* Headline */}
            <h2 className="mb-6">
              <span className="font-syne text-5xl leading-[48px] text-foreground block font-semibold">
                AI-Powered
              </span>
              <span className="font-fraunces font-light italic text-5xl leading-[48px] text-accent block">
                Property Intelligence
              </span>
            </h2>

            {/* Description */}
            <p className="font-manrope font-extralight text-lg leading-[29.25px] text-muted-foreground mb-8">
              Our proprietary algorithms analyze millions of data points—from sun
              patterns and neighborhood noise levels to architectural styles and
              historical value trends—to present you with opportunities others
              miss.
            </p>

            {/* Features List */}
            <ul className="space-y-5 mb-8">
              {features.map((feature, index) => (
                <li key={index} className="flex items-center gap-3">
                  <div className="w-6 h-6 flex items-center justify-center">
                    <Check className="w-5 h-5 text-accent" />
                  </div>
                  <span className="font-manrope font-extralight text-base text-foreground">
                    {feature}
                  </span>
                </li>
              ))}
            </ul>

            {/* Link */}
            <a
              href="#"
              className="inline-flex items-center gap-2 border-b border-foreground pb-1 group hover:border-accent transition-[border-color]"
            >
              <span className="font-space-mono text-sm text-foreground group-hover:text-accent transition-[color]">
                Learn about our Tech
              </span>

              <ArrowRight className="w-4 h-4 text-foreground group-hover:text-accent transition-[color]" />
            </a>
          </div>

          {/* Right - Image with AI Card Overlay */}
          <div className="relative">
            {/* Background overlay (rotated) */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-[592px] h-[732px] bg-border/50 rounded-lg rotate-2" />
            </div>

            {/* Main Image Container */}
            <div className="relative aspect-[560/700] rounded-lg overflow-hidden shadow-xl">
              <img
                src={imgVerticalArchitecturalDetail}
                alt="AI Property Intelligence"
                loading="lazy"
                decoding="async"
                className="absolute h-full left-[-12.5%] w-[125%] object-cover"
              />

              {/* AI Match Card Overlay */}
              <div className="absolute bottom-6 left-6 right-6 backdrop-blur-md bg-card/90 border border-border rounded p-4 flex items-center gap-4">
                {/* Icon */}
                <div className="w-10 h-[46px] bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
                  <Sparkles className="w-6 h-6 text-accent" />
                </div>

                {/* Content */}
                <div>
                  <p className="font-space-mono text-xs text-muted-foreground uppercase mb-1">
                    Match Score
                  </p>
                  <p className="font-manrope font-extralight text-lg text-foreground">
                    98.5% Compatibility
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AboutAISection;
