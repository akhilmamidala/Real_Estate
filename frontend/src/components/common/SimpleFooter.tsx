import React from 'react';

const SimpleFooter: React.FC = () => {
  return (
    <footer className="bg-muted border-t border-border py-8">
      <div className="max-w-[1280px] mx-auto px-8 text-center">
        {/* Logo */}
        <div className="flex items-center gap-3 mb-3">
          <div className="w-2 h-2 bg-accent rounded-full" />
          <span className="font-manrope font-extralight text-sm text-foreground uppercase tracking-widest">
            BuildEstate
          </span>
        </div>

        {/* Copyright */}
        <p className="font-manrope font-extralight text-xs text-muted-foreground">
          © 2023 BuildEstate. All rights reserved.
        </p>
      </div>
    </footer>
  );
};

export default SimpleFooter;