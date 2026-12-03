'use client';

import React, { useState } from 'react';
import { HelpCircle, ChevronDown } from 'lucide-react';

interface FaqItem {
  q: string;
  a: string;
}

export default function FaqAccordion({ faqs }: { faqs: FaqItem[] }) {
  const [faqOpen, setFaqOpen] = useState<number | null>(null);

  return (
    <div
      style={{
        maxWidth: '840px',
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
      }}
    >
      {faqs.map((faq, idx) => {
        const isOpen = faqOpen === idx;
        const buttonId = `faq-trigger-${idx}`;
        const panelId = `faq-panel-${idx}`;

        return (
          <div
            key={idx}
            style={{
              backgroundColor: '#ffffff',
              border: '1.5px solid var(--border-cream)',
              borderRadius: 'var(--radius-md)',
              overflow: 'hidden',
              transition: 'var(--transition)',
              boxShadow: isOpen ? 'var(--shadow-sm)' : 'var(--shadow-xs)',
            }}
          >
            <button
              id={buttonId}
              type="button"
              onClick={() => setFaqOpen(isOpen ? null : idx)}
              aria-expanded={isOpen}
              aria-controls={panelId}
              className="faq-trigger"
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <HelpCircle size={19} color="var(--brand-forest-600)" style={{ flexShrink: 0 }} aria-hidden="true" />
                {faq.q}
              </span>
              <ChevronDown
                size={20}
                aria-hidden="true"
                style={{
                  transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.22s ease',
                  flexShrink: 0,
                  color: 'var(--brand-forest-700)',
                }}
              />
            </button>

            {isOpen && (
              <div
                id={panelId}
                role="region"
                aria-labelledby={buttonId}
                className="faq-panel"
              >
                {faq.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
