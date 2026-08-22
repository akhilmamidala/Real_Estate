import React from 'react';
import teamImage from '../../images/Team section.jpg';

const TrustSignalsSection: React.FC = () => {
  return (
    <section className="bg-muted py-24">
      <div className="max-w-[1280px] mx-auto px-8">
        {/* Section Header */}
        <div className="text-center mb-12">
          <h2 className="font-fraunces text-5xl text-foreground mb-6">Redefining Real Estate</h2>
          <div className="w-24 h-1 bg-accent mx-auto" />
        </div>

        {/* Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          {/* Left - Image with Border */}
          <div className="relative">
            <div className="border-2 border-accent/20 rounded-2xl p-4">
              <img
                src={teamImage}
                alt="Team meeting in modern office"
                className="rounded-2xl shadow-2xl w-full"
              />
            </div>
          </div>

          {/* Right - Features */}
          <div className="space-y-12">
            {/* Feature 1 */}
            <div className="flex gap-4">
              <div className="flex-shrink-0">
                <div className="w-12 h-12 bg-card rounded-lg shadow-md flex items-center justify-center">
                  <span className="font-material-icons text-2xl text-accent" aria-hidden="true">verified_user</span>
                </div>
              </div>
              <div>
                <h4 className="font-syne font-bold text-xl text-foreground mb-2">Verified Listings Only</h4>
                <p className="font-manrope text-base text-muted-foreground leading-relaxed">
                  Every property on our platform is physically verified by our team to
                  ensure what you see is what you get.
                </p>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="flex gap-4">
              <div className="flex-shrink-0">
                <div className="w-12 h-12 bg-card rounded-lg shadow-md flex items-center justify-center">
                  <span className="font-material-icons text-2xl text-accent" aria-hidden="true">support_agent</span>
                </div>
              </div>
              <div>
                <h4 className="font-syne font-bold text-xl text-foreground mb-2">24/7 Concierge Support</h4>
                <p className="font-manrope text-base text-muted-foreground leading-relaxed">
                  Our dedicated team is always available to answer questions,
                  schedule viewings, and provide expert advice.
                </p>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="flex gap-4">
              <div className="flex-shrink-0">
                <div className="w-12 h-12 bg-card rounded-lg shadow-md flex items-center justify-center">
                  <span className="font-material-icons text-2xl text-accent" aria-hidden="true">savings</span>
                </div>
              </div>
              <div>
                <h4 className="font-syne font-bold text-xl text-foreground mb-2">Transparent Pricing</h4>
                <p className="font-manrope text-base text-muted-foreground leading-relaxed">
                  No hidden fees. We provide clear, upfront cost breakdowns so you
                  can budget with confidence.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default TrustSignalsSection;
