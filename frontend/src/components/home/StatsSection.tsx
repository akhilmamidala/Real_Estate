import React from 'react';

const StatsSection: React.FC = () => {
  return (
    <section className="bg-secondary border-y border-accent/5 py-12">
      <div className="max-w-[1280px] mx-auto px-8">
        <div className="grid grid-cols-4 divide-x divide-accent/10">
          <div className="text-center">
            <div className="font-space-mono font-bold text-4xl text-accent mb-2">2,450+</div>
            <div className="font-syne font-medium text-sm text-muted-foreground uppercase tracking-wider">Properties Sold</div>
          </div>
          <div className="text-center">
            <div className="font-space-mono font-bold text-4xl text-accent mb-2">98%</div>
            <div className="font-syne font-medium text-sm text-muted-foreground uppercase tracking-wider">Client Satisfaction</div>
          </div>
          <div className="text-center">
            <div className="font-space-mono font-bold text-4xl text-accent mb-2">150+</div>
            <div className="font-syne font-medium text-sm text-muted-foreground uppercase tracking-wider">Cities Covered</div>
          </div>
          <div className="text-center">
            <div className="font-space-mono font-bold text-4xl text-accent mb-2">$1.2B</div>
            <div className="font-syne font-medium text-sm text-muted-foreground uppercase tracking-wider">Market Value</div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default StatsSection;
