import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Facebook, Twitter, Instagram, Linkedin, Youtube, MapPin, Phone, Mail } from 'lucide-react';

const Footer: React.FC = () => {
  const [email, setEmail] = useState('');

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Newsletter signup:', email);
    // TODO: Submit to backend
    setEmail('');
  };

  return (
    <footer className="bg-[#111827] text-white">
      <div className="max-w-[1280px] mx-auto px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-12">
          {/* Brand Column */}
          <div>
            <Link to="/" className="flex items-center gap-3 mb-6">
              <img src="/logo.png" alt="BuildEstate" loading="lazy" decoding="async" width="40" height="40" className="h-10 w-auto brightness-0 invert" />
              <span className="font-fraunces text-2xl font-bold">BuildEstate</span>
            </Link>
            <p className="font-manrope font-extralight text-white/60 text-sm leading-relaxed mb-6">
              AI-powered luxury real estate platform connecting you with your dream home through intelligent matching and personalized recommendations.
            </p>
            {/* Social Links */}
            <div className="flex gap-3">
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 bg-white/5 hover:bg-accent border border-white/10 rounded-lg flex items-center justify-center transition-[background-color] group active:scale-[0.96]"
              >
                <Facebook className="w-5 h-5 text-white/60 group-hover:text-accent-foreground transition-[color]" />
              </a>
              <a
                href="https://twitter.com"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 bg-white/5 hover:bg-accent border border-white/10 rounded-lg flex items-center justify-center transition-[background-color] group active:scale-[0.96]"
              >
                <Twitter className="w-5 h-5 text-white/60 group-hover:text-accent-foreground transition-[color]" />
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 bg-white/5 hover:bg-accent border border-white/10 rounded-lg flex items-center justify-center transition-[background-color] group active:scale-[0.96]"
              >
                <Instagram className="w-5 h-5 text-white/60 group-hover:text-accent-foreground transition-[color]" />
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 bg-white/5 hover:bg-accent border border-white/10 rounded-lg flex items-center justify-center transition-[background-color] group active:scale-[0.96]"
              >
                <Linkedin className="w-5 h-5 text-white/60 group-hover:text-accent-foreground transition-[color]" />
              </a>
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 bg-white/5 hover:bg-accent border border-white/10 rounded-lg flex items-center justify-center transition-[background-color] group active:scale-[0.96]"
              >
                <Youtube className="w-5 h-5 text-white/60 group-hover:text-accent-foreground transition-[color]" />
              </a>
            </div>
          </div>

          {/* Quick Links Column */}
          <div>
            <h4 className="font-syne font-bold text-white text-lg mb-6">Quick Links</h4>
            <ul className="space-y-3">
              <li>
                <Link to="/properties" className="font-manrope font-extralight text-white/60 text-sm hover:text-white hover:pl-2 transition-[color,padding-left] inline-block">
                  Browse Properties
                </Link>
              </li>
              <li>
                <Link to="/ai-hub" className="font-manrope font-extralight text-white/60 text-sm hover:text-white hover:pl-2 transition-[color,padding-left] inline-block">
                  AI Property Hub
                </Link>
              </li>
              <li>
                <Link to="/about" className="font-manrope font-extralight text-white/60 text-sm hover:text-white hover:pl-2 transition-[color,padding-left] inline-block">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="font-manrope font-extralight text-white/60 text-sm hover:text-white hover:pl-2 transition-[color,padding-left] inline-block">
                  Contact
                </Link>
              </li>
              <li>
                <a href="#" className="font-manrope font-extralight text-white/60 text-sm hover:text-white hover:pl-2 transition-[color,padding-left] inline-block">
                  Careers
                </a>
              </li>
              <li>
                <a href="#" className="font-manrope font-extralight text-white/60 text-sm hover:text-white hover:pl-2 transition-[color,padding-left] inline-block">
                  Blog
                </a>
              </li>
            </ul>
          </div>

          {/* Contact Info Column */}
          <div>
            <h4 className="font-syne font-bold text-white text-lg mb-6">Contact Info</h4>
            <ul className="space-y-4">
              <li>
                <a href="https://maps.google.com" target="_blank" rel="noopener noreferrer" className="flex items-start gap-3 font-manrope font-extralight text-white/60 text-sm hover:text-white transition-[color] group">
                  <MapPin className="w-5 h-5 mt-0.5 flex-shrink-0 text-accent" />
                  <span className="leading-relaxed">
                    502, Devpath Building,<br />
                    Near Torrent Lab,<br />
                    Ashram Road, Ahmedabad
                  </span>
                </a>
              </li>
              <li>
                <a href="tel:+919876543210" className="flex items-center gap-3 font-manrope font-extralight text-white/60 text-sm hover:text-white transition-[color]">
                  <Phone className="w-5 h-5 flex-shrink-0 text-accent" />
                  <span>+91 98765 43210</span>
                </a>
              </li>
              <li>
                <a href="mailto:hello@buildestate.com" className="flex items-center gap-3 font-manrope font-extralight text-white/60 text-sm hover:text-white transition-[color]">
                  <Mail className="w-5 h-5 flex-shrink-0 text-accent" />
                  <span>hello@buildestate.com</span>
                </a>
              </li>
            </ul>
          </div>

          {/* Newsletter Column */}
          <div>
            <h4 className="font-syne font-bold text-white text-lg mb-6">Stay Updated</h4>
            <p className="font-manrope font-extralight text-white/60 text-sm mb-4 leading-relaxed">
              Subscribe to our newsletter for the latest listings, market insights, and exclusive offers.
            </p>
            <form onSubmit={handleNewsletterSubmit} className="space-y-3">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your email address"
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 font-manrope font-extralight text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-accent transition-[border-color]"
                required
              />
              <button
                type="submit"
                className="w-full bg-accent hover:brightness-90 text-accent-foreground font-manrope font-bold text-sm px-4 py-3 rounded-lg transition-[filter,box-shadow] shadow-lg hover:shadow-xl active:scale-[0.96]"
              >
                Subscribe
              </button>
            </form>
            <p className="font-manrope font-extralight text-white/40 text-xs mt-3">
              We respect your privacy. Unsubscribe anytime.
            </p>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-white/10 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="font-manrope font-extralight text-white/40 text-sm text-center md:text-left">
              © 2026 BuildEstate. All rights reserved. Powered by AI.
            </p>
            <div className="flex flex-wrap justify-center gap-6">
              <a href="#" className="font-manrope font-extralight text-white/40 text-sm hover:text-white transition-[color]">
                Privacy Policy
              </a>
              <a href="#" className="font-manrope font-extralight text-white/40 text-sm hover:text-white transition-[color]">
                Terms of Service
              </a>
              <a href="#" className="font-manrope font-extralight text-white/40 text-sm hover:text-white transition-[color]">
                Cookie Policy
              </a>
              <a href="#" className="font-manrope font-extralight text-white/40 text-sm hover:text-white transition-[color]">
                Sitemap
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;