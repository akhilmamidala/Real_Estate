import React from 'react';
import mapLocationImage from '../../images/Map_Location.jpg';

const ContactMapSection: React.FC = () => {
  return (
    <section className="bg-muted py-16">
      <div className="max-w-[1280px] mx-auto px-8">
        <div className="relative aspect-[1280/400] rounded-2xl overflow-hidden border border-border bg-muted">
          {/* Map Image */}
          <img
            src={mapLocationImage}
            alt="Office location map"
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover"
          />

          {/* Map Overlay Button */}
          <div className="absolute inset-0 flex items-center justify-center">
            <a
              href="https://maps.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-card shadow-2xl rounded-xl px-8 py-4 flex items-center gap-3 hover:shadow-2xl hover:brightness-95 active:scale-[0.96] transition-[filter,box-shadow,transform] group"
            >
              <span className="material-icons text-2xl text-accent group-hover:scale-110 transition-transform">
                location_on
              </span>
              <div className="text-left">
                <p className="font-syne font-bold text-base text-foreground mb-0.5">
                  BuildEstate Office
                </p>
                <p className="font-manrope font-extralight text-xs text-muted-foreground">
                  Click to view on Google Maps
                </p>
              </div>
              <span className="material-icons text-accent">
                arrow_forward
              </span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ContactMapSection;
