'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { cn, formatCurrency, getAvailabilityColor, formatTime } from '../lib/utils';

// ── Floor 1 layout: The Grid ────────────────────────────────────────
// Open layout: desk clusters center, meeting rooms sides, phone booths corners
const FLOOR1_LAYOUT = {
  viewBox: '0 0 900 600',
  commonAreas: [
    { x: 0, y: 0, w: 900, h: 600, label: '', fill: '#0a0a0f' },
    { x: 380, y: 250, w: 140, h: 100, label: 'Lounge', fill: '#12121a' },
    { x: 20, y: 280, w: 100, h: 40, label: 'Kitchen', fill: '#12121a' },
    { x: 780, y: 280, w: 100, h: 40, label: 'Restrooms', fill: '#12121a' },
    { x: 400, y: 560, w: 100, h: 30, label: 'Entrance', fill: '#12121a' },
  ],
  spaces: [
    // Hot Desks A cluster (top-left)
    { spaceId: 1, x: 40, y: 40, w: 90, h: 55, shape: 'rect' },   // Circuit A1
    { spaceId: 2, x: 140, y: 40, w: 90, h: 55, shape: 'rect' },  // Pixel A2
    { spaceId: 3, x: 40, y: 110, w: 90, h: 55, shape: 'rect' },  // Byte A3
    { spaceId: 4, x: 140, y: 110, w: 90, h: 55, shape: 'rect' }, // Node A4
    // Hot Desks B cluster (top-right)
    { spaceId: 5, x: 670, y: 40, w: 90, h: 55, shape: 'rect' },  // Render B1
    { spaceId: 6, x: 770, y: 40, w: 90, h: 55, shape: 'rect' },  // Kernel B2
    { spaceId: 7, x: 670, y: 110, w: 90, h: 55, shape: 'rect' }, // Syntax B3
    { spaceId: 8, x: 770, y: 110, w: 90, h: 55, shape: 'rect' }, // Cache B4
    // Dedicated Desks C (center-top)
    { spaceId: 9, x: 300, y: 40, w: 100, h: 55, shape: 'rect' },  // Terminal C1
    { spaceId: 10, x: 410, y: 40, w: 100, h: 55, shape: 'rect' },  // Compile C2
    { spaceId: 11, x: 300, y: 110, w: 100, h: 55, shape: 'rect' }, // Runtime C3
    { spaceId: 12, x: 410, y: 110, w: 100, h: 55, shape: 'rect' }, // Debug C4
    // Phone Booths (corners bottom)
    { spaceId: 13, x: 40, y: 200, w: 65, h: 65, shape: 'roundedRect' },  // Ping 1A
    { spaceId: 14, x: 795, y: 200, w: 65, h: 65, shape: 'roundedRect' }, // Echo 1B
    // Meeting Rooms (bottom sides)
    { spaceId: 15, x: 40, y: 400, w: 160, h: 120, shape: 'rect' },  // Sync 1A
    { spaceId: 16, x: 700, y: 400, w: 160, h: 120, shape: 'rect' }, // Merge 1B
    // Private Office (bottom center)
    { spaceId: 17, x: 360, y: 400, w: 180, h: 120, shape: 'rect' }, // Firewall
  ],
};

// ── Floor 2 layout: The Vault ───────────────────────────────────────
// More private: larger offices, meeting rooms, fewer desks
const FLOOR2_LAYOUT = {
  viewBox: '0 0 900 600',
  commonAreas: [
    { x: 0, y: 0, w: 900, h: 600, label: '', fill: '#0a0a0f' },
    { x: 380, y: 270, w: 140, h: 60, label: 'Executive Lounge', fill: '#12121a' },
    { x: 20, y: 280, w: 100, h: 40, label: 'Pantry', fill: '#12121a' },
    { x: 780, y: 280, w: 100, h: 40, label: 'Restrooms', fill: '#12121a' },
  ],
  spaces: [
    // Hot Desks D (top-left)
    { spaceId: 18, x: 40, y: 40, w: 100, h: 55, shape: 'rect' },   // Phantom D1
    { spaceId: 19, x: 150, y: 40, w: 100, h: 55, shape: 'rect' },  // Cipher D2
    { spaceId: 20, x: 40, y: 110, w: 100, h: 55, shape: 'rect' },  // Stealth D3
    { spaceId: 21, x: 150, y: 110, w: 100, h: 55, shape: 'rect' }, // Shadow D4
    // Dedicated Desks E (top-right)
    { spaceId: 22, x: 600, y: 40, w: 100, h: 55, shape: 'rect' },  // Vault E1
    { spaceId: 23, x: 710, y: 40, w: 100, h: 55, shape: 'rect' },  // Keystone E2
    { spaceId: 24, x: 600, y: 110, w: 100, h: 55, shape: 'rect' }, // Archive E3
    { spaceId: 25, x: 710, y: 110, w: 100, h: 55, shape: 'rect' }, // Nexus E4
    // Phone Booths 2 (mid sides)
    { spaceId: 26, x: 40, y: 200, w: 70, h: 70, shape: 'roundedRect' },  // Signal 2A
    { spaceId: 27, x: 790, y: 200, w: 70, h: 70, shape: 'roundedRect' }, // Beacon 2B
    // Meeting Rooms (bottom-left, bottom-right)
    { spaceId: 28, x: 40, y: 400, w: 170, h: 130, shape: 'rect' },  // Bandwidth 2A
    { spaceId: 29, x: 690, y: 400, w: 170, h: 130, shape: 'rect' }, // Protocol 2B
    // Private Offices (center)
    { spaceId: 30, x: 310, y: 40, w: 140, h: 100, shape: 'rect' },  // Mainframe 2A
    { spaceId: 31, x: 310, y: 155, w: 140, h: 80, shape: 'rect' },  // Bastion 2B
    // Event Space (bottom center)
    { spaceId: 32, x: 290, y: 390, w: 320, h: 150, shape: 'rect' }, // Hyperion
  ],
};

function SpaceShape({ layout, space, status, onHover, onLeave, onClick }) {
  const colors = getAvailabilityColor(status);
  const isMaintenance = status === 'maintenance';

  const commonProps = {
    className: cn(
      'cursor-pointer transition-all duration-300',
      colors.glow,
      isMaintenance && 'cursor-not-allowed'
    ),
    style: {
      fill: colors.fill,
      stroke: colors.stroke,
      strokeWidth: 2,
      strokeDasharray: isMaintenance ? '5,5' : 'none',
    },
    onMouseEnter: onHover,
    onMouseLeave: onLeave,
    onClick: () => !isMaintenance && onClick(),
  };

  if (layout.shape === 'roundedRect') {
    return (
      <rect
        x={layout.x}
        y={layout.y}
        width={layout.w}
        height={layout.h}
        rx={12}
        ry={12}
        {...commonProps}
      />
    );
  }

  return (
    <rect
      x={layout.x}
      y={layout.y}
      width={layout.w}
      height={layout.h}
      rx={4}
      ry={4}
      {...commonProps}
    />
  );
}

export default function FloorMap({ floorId, spaces = [] }) {
  const router = useRouter();
  const [tooltip, setTooltip] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  const layout = floorId === 1 ? FLOOR1_LAYOUT : FLOOR2_LAYOUT;
  const spaceMap = new Map(spaces.map(s => [s.id, s]));

  const handleHover = useCallback((space, e) => {
    const svgRect = e.currentTarget.closest('svg').getBoundingClientRect();
    setTooltipPos({
      x: e.clientX - svgRect.left + 10,
      y: e.clientY - svgRect.top - 10,
    });
    setTooltip(space);
  }, []);

  const handleClick = useCallback((space) => {
    router.push(`/book/${space.id}`);
  }, [router]);

  return (
    <div className="relative">
      <svg
        viewBox={layout.viewBox}
        className="w-full h-auto"
        style={{ maxHeight: '70vh' }}
      >
        {/* Background */}
        <rect x="0" y="0" width="900" height="600" fill="#0a0a0f" />

        {/* Grid lines */}
        {Array.from({ length: 10 }).map((_, i) => (
          <line key={`hg-${i}`} x1="0" y1={i * 60} x2="900" y2={i * 60} stroke="#1a1a2e" strokeWidth="0.5" strokeDasharray="4,4" />
        ))}
        {Array.from({ length: 16 }).map((_, i) => (
          <line key={`vg-${i}`} x1={i * 60} y1="0" x2={i * 60} y2="600" stroke="#1a1a2e" strokeWidth="0.5" strokeDasharray="4,4" />
        ))}

        {/* Common areas */}
        {layout.commonAreas.filter(a => a.label).map((area, i) => (
          <g key={`area-${i}`}>
            <rect
              x={area.x} y={area.y} width={area.w} height={area.h}
              fill={area.fill} stroke="#2a2a3a" strokeWidth="1" rx="4"
            />
            <text
              x={area.x + area.w / 2} y={area.y + area.h / 2}
              textAnchor="middle" dominantBaseline="central"
              fill="#6b7280" fontSize="11" fontFamily="var(--font-inter)"
            >
              {area.label}
            </text>
          </g>
        ))}

        {/* Spaces */}
        {layout.spaces.map((layoutItem) => {
          const space = spaceMap.get(layoutItem.spaceId);
          if (!space) return null;

          const status = space.currentStatus || 'available';
          const colors = getAvailabilityColor(status);

          return (
            <g key={space.id}>
              <SpaceShape
                layout={layoutItem}
                space={space}
                status={status}
                onHover={(e) => handleHover(space, e)}
                onLeave={() => setTooltip(null)}
                onClick={() => handleClick(space)}
              />
              {/* Space label */}
              <text
                x={layoutItem.x + layoutItem.w / 2}
                y={layoutItem.y + layoutItem.h / 2 - 6}
                textAnchor="middle"
                dominantBaseline="central"
                fill="#f0f0f0"
                fontSize="10"
                fontFamily="var(--font-inter)"
                pointerEvents="none"
                fontWeight="600"
              >
                {space.name?.split(' -- ')[0] || space.name?.substring(0, 12)}
              </text>
              <text
                x={layoutItem.x + layoutItem.w / 2}
                y={layoutItem.y + layoutItem.h / 2 + 8}
                textAnchor="middle"
                dominantBaseline="central"
                fill={colors.stroke}
                fontSize="9"
                fontFamily="var(--font-jetbrains-mono)"
                pointerEvents="none"
              >
                {formatCurrency(space.hourlyRate)}/hr
              </text>
              {/* Maintenance icon */}
              {status === 'maintenance' && (
                <text
                  x={layoutItem.x + layoutItem.w - 12}
                  y={layoutItem.y + 12}
                  fontSize="12"
                  pointerEvents="none"
                >
                  &#x1F527;
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {/* Tooltip */}
      {tooltip && (
        <div
          className="absolute z-20 glass-card border border-neon-cyan/30 p-3 pointer-events-none animate-fade-in"
          style={{
            left: `${tooltipPos.x}px`,
            top: `${tooltipPos.y}px`,
            transform: 'translate(0, -100%)',
          }}
        >
          <p className="font-heading text-body-sm font-semibold text-text-primary">{tooltip.name}</p>
          <p className="text-caption text-text-secondary">{tooltip.spaceType?.name}</p>
          <p className="font-mono text-caption text-neon-cyan">{formatCurrency(tooltip.hourlyRate)}/hr</p>
          <p className="text-caption text-text-tertiary">Capacity: {tooltip.capacity}</p>
          <p className={cn(
            'text-caption font-medium mt-1',
            tooltip.currentStatus === 'available' && 'text-neon-green',
            tooltip.currentStatus === 'upcoming' && 'text-neon-amber',
            tooltip.currentStatus === 'occupied' && 'text-neon-red',
            tooltip.currentStatus === 'maintenance' && 'text-grey-muted',
          )}>
            {tooltip.currentStatus === 'available' && 'Available now'}
            {tooltip.currentStatus === 'upcoming' && `Available soon`}
            {tooltip.currentStatus === 'occupied' && (tooltip.nextAvailable ? `Next: ${formatTime(tooltip.nextAvailable)}` : 'Occupied')}
            {tooltip.currentStatus === 'maintenance' && 'Under Maintenance'}
          </p>
        </div>
      )}

      {/* Legend */}
      <div className="flex items-center justify-center gap-6 mt-4 text-caption text-text-secondary">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded border-2 border-neon-green bg-neon-green/20" />
          <span>Available</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded border-2 border-neon-amber bg-neon-amber/20" />
          <span>Soon Available</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded border-2 border-neon-red bg-neon-red/20" />
          <span>Occupied</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded border-2 border-grey-muted bg-bg-tertiary border-dashed" />
          <span>Maintenance</span>
        </div>
      </div>
    </div>
  );
}
