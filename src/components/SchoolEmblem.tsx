import React, { useState } from 'react';

export const DEFAULT_SCHOOL_LOGO_PATH = '/assets/aistudio/Picture1_d6bb56c8.png';

interface SchoolEmblemProps {
  className?: string;
  customLogoDataUrl?: string | null;
  schoolName?: string;
  monochromeWatermark?: boolean;
}

export const SchoolEmblem: React.FC<SchoolEmblemProps> = ({
  className = 'w-16 h-16',
  customLogoDataUrl,
  schoolName = 'TK IT AL HAFIZH',
  monochromeWatermark = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const logoSrc = customLogoDataUrl || DEFAULT_SCHOOL_LOGO_PATH;

  if (logoSrc && !imgFailed) {
    return (
      <img
        src={logoSrc}
        alt={`Logo ${schoolName}`}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${className} object-contain`}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      aria-label={`Logo ${schoolName}`}
      role="img"
    >
      <defs>
        <path id="topArc" d="M 18,60 A 42,42 0 1,1 102,60" />
        <path id="bottomArc" d="M 16,62 A 44,44 0 0,0 104,62" />
      </defs>

      {/* Outer Ring */}
      <circle
        cx="60"
        cy="60"
        r="56"
        fill={monochromeWatermark ? 'none' : '#ffffff'}
        stroke={monochromeWatermark ? '#1e3a8a' : '#0f5c4d'}
        strokeWidth="3"
      />
      <circle
        cx="60"
        cy="60"
        r="51"
        fill={monochromeWatermark ? 'none' : '#0ea5e9'}
        fillOpacity={monochromeWatermark ? 0 : 0.08}
        stroke={monochromeWatermark ? '#1e3a8a' : '#0284c7'}
        strokeWidth="1.5"
      />

      {/* Inner Shield / Circle */}
      <circle
        cx="60"
        cy="60"
        r="34"
        fill={monochromeWatermark ? 'none' : '#ecfdf5'}
        stroke={monochromeWatermark ? '#1e3a8a' : '#0f766e'}
        strokeWidth="2"
      />

      {/* Circular Emblem Text */}
      <text
        fill={monochromeWatermark ? '#1e3a8a' : '#0f5c4d'}
        fontSize="7.4"
        fontWeight="700"
        letterSpacing="0.8"
      >
        <textPath href="#topArc" startOffset="50%" textAnchor="middle">
          TAMAN KANAK-KANAK ISLAM
        </textPath>
      </text>
      <text
        fill={monochromeWatermark ? '#1e3a8a' : '#0369a1'}
        fontSize="7.2"
        fontWeight="700"
        letterSpacing="0.9"
      >
        <textPath href="#bottomArc" startOffset="50%" textAnchor="middle">
          AL-HAFIZH · WOJA · DOMPU
        </textPath>
      </text>

      {/* Center Book / Rehal Motif */}
      <g
        transform="translate(60 62)"
        fill="none"
        stroke={monochromeWatermark ? '#1e3a8a' : '#0f766e'}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Open Quran Pages */}
        <path d="M 0,-6 C -8,-11 -18,-10 -22,-6 L -22,12 C -17,8 -8,8 0,13 Z" fill={monochromeWatermark ? 'none' : '#ffffff'} />
        <path d="M 0,-6 C 8,-11 18,-10 22,-6 L 22,12 C 17,8 8,8 0,13 Z" fill={monochromeWatermark ? 'none' : '#ffffff'} />
        {/* Rehal Stand */}
        <path d="M -14,16 L 14,16" strokeWidth="2.4" />
        <path d="M -8,13 L 0,21 L 8,13" />
        {/* Star above book */}
        <polygon
          points="0,-24 2.5,-17.5 9.5,-17.5 3.8,-13.5 6,-7 0,-11 -6,-7 -3.8,-13.5 -9.5,-17.5 -2.5,-17.5"
          fill={monochromeWatermark ? '#1e3a8a' : '#d97706'}
          stroke="none"
        />
      </g>
    </svg>
  );
};
