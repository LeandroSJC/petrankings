import React from 'react';
import { HelpCircle, ChevronDown } from 'lucide-react';

interface FaqItem {
  q: string;
  a: string;
}

export default function FaqAccordion({ faqs }: { faqs: FaqItem[] }) {
  return (
    <div className="faq-list">
      {faqs.map((faq, idx) => (
        <details key={idx} className="faq-item">
          <summary className="faq-trigger">
            <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <HelpCircle
                size={19}
                color="var(--brand-forest-600)"
                style={{ flexShrink: 0 }}
                aria-hidden="true"
              />
              <span>{faq.q}</span>
            </span>
            <ChevronDown
              size={20}
              aria-hidden="true"
              className="faq-chevron"
            />
          </summary>

          <div className="faq-panel">{faq.a}</div>
        </details>
      ))}
    </div>
  );
}
