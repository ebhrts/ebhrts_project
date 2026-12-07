import React from 'react';
import { Phone } from 'lucide-react';

export const ENQUIRY_PHONE = '+91 98765 43210';

export const EnquiryBanner: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div
      className={className}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
        padding: '12px 16px',
        fontSize: '13px',
        color: '#475569',
        borderTop: '1px solid #e2e8f0',
        background: '#ffffff',
      }}
    >
      <Phone size={14} style={{ color: '#4f46e5' }} />
      <span>
        For any enquiries call: <strong style={{ color: '#0f172a' }}>{ENQUIRY_PHONE}</strong>
      </span>
    </div>
  );
};

export default EnquiryBanner;
