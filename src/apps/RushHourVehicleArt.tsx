import { isLegacyDevice } from '../core/legacyDevice';
import type { Vehicle } from './rushHourLogic';

interface VehicleArtProps {
  vehicle: Vehicle;
  isSelected: boolean;
  isGrabbed: boolean;
  isHinted: boolean;
  isBlocker: boolean;
}

type VehicleKind = 'target' | 'taxi' | 'police' | 'sport' | 'pickup' | 'sedan' | 'bus' | 'tanker' | 'semi';

function detectKind(v: Vehicle): VehicleKind {
  if (v.isTarget) return 'target';
  const lower = v.name.toLowerCase();
  if (v.length === 3) {
    if (lower.includes('bus') || v.icon === '🚌') return 'bus';
    if (lower.includes('tanker') || v.icon === '🚚') return 'tanker';
    return 'semi';
  }
  if (lower.includes('taxi') || v.icon === '🚕') return 'taxi';
  if (lower.includes('cruiser') || lower.includes('police') || v.icon === '🚓') return 'police';
  if (lower.includes('pickup') || v.icon === '🛻') return 'pickup';
  if (lower.includes('bug') || lower.includes('racer') || v.icon === '🏎️') return 'sport';
  return 'sedan';
}

/**
 * Top-down toy vehicle SVG artwork for Rush Hour.
 * Every vehicle is authored in horizontal space (200x100 for 2-tile cars, 300x100 for 3-tile trucks)
 * facing right, and rotated natively via SVG transform for vertical orientation.
 * Fully compatible with legacy Safari (iOS 9.3.5) and Android TV WebView.
 */
export function RushHourVehicleArt({
  vehicle,
  isSelected,
  isGrabbed,
  isHinted,
  isBlocker,
}: VehicleArtProps) {
  const isH = vehicle.orientation === 'H';
  const lengthUnits = vehicle.length === 3 ? 300 : 200;
  const vbWidth = isH ? lengthUnits : 100;
  const vbHeight = isH ? 100 : lengthUnits;
  const kind = detectKind(vehicle);

  // Determine outer outline glow color based on interactive state
  const ringStroke = isBlocker
    ? '#ef4444'
    : isGrabbed
    ? '#fde047'
    : isSelected
    ? '#facc15'
    : isHinted
    ? '#22c55e'
    : 'none';

  // Vertical vehicles face UP so headlights point upward (or down for variety based on column)
  const faceUp = !isH && vehicle.col % 2 === 0;
  const groupTransform = isH
    ? undefined
    : faceUp
    ? `translate(0, ${lengthUnits}) rotate(-90)`
    : `translate(100, 0) rotate(90)`;

  const gradId = `vh-grad-${vehicle.id}-${vehicle.length}`;
  const glassId = `vh-glass-${vehicle.id}`;

  // Lightweight HTML/CSS toy-car fallback for older browsers (e.g. iPad iOS 9.3.5 / WebKit 601)
  // Avoids chained SVG drop-shadow GPU filters while still looking unmistakably like a car/truck!
  if (isLegacyDevice()) {
    const borderCol =
      ringStroke !== 'none' ? ringStroke : vehicle.isTarget ? '#fef08a' : 'rgba(255,255,255,0.65)';
    return (
      <div
        aria-hidden="true"
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          borderRadius: vehicle.length === 3 ? '12px' : '18px',
          background: vehicle.color,
          border: `3px solid ${borderCol}`,
          boxShadow: 'inset 0 4px 8px rgba(255,255,255,0.35), 0 4px 8px rgba(0,0,0,0.4)',
          overflow: 'hidden',
          boxSizing: 'border-box',
        }}
      >
        {/* Windshield */}
        <div
          style={{
            position: 'absolute',
            top: isH ? '14%' : '14%',
            bottom: isH ? '14%' : undefined,
            left: isH ? '58%' : '16%',
            right: isH ? undefined : '16%',
            width: isH ? '22%' : undefined,
            height: isH ? undefined : '20%',
            background: '#bae6fd',
            borderRadius: '6px',
            border: '2px solid rgba(15,23,42,0.45)',
          }}
        />
        {/* Racing stripes on the Red Escape Car */}
        {vehicle.isTarget && (
          <div
            style={{
              position: 'absolute',
              top: '40%',
              left: '8%',
              right: '8%',
              height: '20%',
              borderTop: '3px solid rgba(255,255,255,0.85)',
              borderBottom: '3px solid rgba(255,255,255,0.85)',
            }}
          />
        )}
        {/* Headlights */}
        <div
          style={{
            position: 'absolute',
            right: isH ? '3px' : '18%',
            top: isH ? '16%' : '3px',
            width: isH ? '6px' : '16%',
            height: isH ? '18%' : '6px',
            background: '#fef08a',
            borderRadius: '3px',
          }}
        />
        <div
          style={{
            position: 'absolute',
            right: isH ? '3px' : undefined,
            left: isH ? undefined : '18%',
            bottom: isH ? '16%' : undefined,
            top: isH ? undefined : '3px',
            width: isH ? '6px' : '16%',
            height: isH ? '18%' : '6px',
            background: '#fef08a',
            borderRadius: '3px',
          }}
        />
        {/* Center icon badge */}
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            marginTop: '-12px',
            marginLeft: '-12px',
            width: '24px',
            height: '24px',
            lineHeight: '24px',
            textAlign: 'center',
            fontSize: '18px',
          }}
        >
          {vehicle.icon}
        </div>
      </div>
    );
  }

  return (
    <svg
      viewBox={`0 0 ${vbWidth} ${vbHeight}`}
      width="100%"
      height="100%"
      preserveAspectRatio="none"
      aria-hidden="true"
      style={{
        display: 'block',
        overflow: 'visible',
        filter: isBlocker
          ? 'drop-shadow(0 0 10px rgba(239, 68, 68, 0.95))'
          : isGrabbed
          ? 'drop-shadow(0 0 12px rgba(250, 204, 21, 0.95)) drop-shadow(0 8px 10px rgba(0, 0, 0, 0.5))'
          : isHinted
          ? 'drop-shadow(0 0 10px rgba(34, 197, 94, 0.95)) drop-shadow(0 4px 6px rgba(0,0,0,0.4))'
          : isSelected
          ? 'drop-shadow(0 0 8px rgba(250, 204, 21, 0.85)) drop-shadow(0 4px 6px rgba(0,0,0,0.45))'
          : 'drop-shadow(0 4px 6px rgba(0, 0, 0, 0.45))',
      }}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
          <stop offset="35%" stopColor="#ffffff" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.28" />
        </linearGradient>
        <linearGradient id={glassId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.92" />
          <stop offset="45%" stopColor="#1e3a5f" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0.98" />
        </linearGradient>
      </defs>

      <g transform={groupTransform}>
        {/* Optional Selection / Grab / Hint / Blocker Halo */}
        {ringStroke !== 'none' && (
          <rect
            x="4"
            y="4"
            width={lengthUnits - 8}
            height="92"
            rx="24"
            ry="24"
            fill="none"
            stroke={ringStroke}
            strokeWidth={isGrabbed || isBlocker ? 6 : 4.5}
          />
        )}

        {/* ==================== 2-TILE VEHICLES ==================== */}
        {vehicle.length === 2 && (
          <>
            {/* 4 Rubber Tires peeking out top & bottom */}
            <rect x="34" y="4" width="34" height="12" rx="5" fill="#111827" stroke="#374151" strokeWidth="1.5" />
            <rect x="132" y="4" width="34" height="12" rx="5" fill="#111827" stroke="#374151" strokeWidth="1.5" />
            <rect x="34" y="84" width="34" height="12" rx="5" fill="#111827" stroke="#374151" strokeWidth="1.5" />
            <rect x="132" y="84" width="34" height="12" rx="5" fill="#111827" stroke="#374151" strokeWidth="1.5" />

            {/* Side Mirrors */}
            <ellipse cx="132" cy="11" rx="6" ry="4" fill={vehicle.color} stroke="rgba(255,255,255,0.6)" strokeWidth="1.5" />
            <ellipse cx="132" cy="89" rx="6" ry="4" fill={vehicle.color} stroke="rgba(255,255,255,0.6)" strokeWidth="1.5" />

            {/* Main Sculpted Car Chassis */}
            <rect
              x="12"
              y="12"
              width="176"
              height="76"
              rx={kind === 'target' || kind === 'sport' ? 28 : 22}
              ry={kind === 'target' || kind === 'sport' ? 26 : 20}
              fill={vehicle.color}
              stroke="rgba(255,255,255,0.65)"
              strokeWidth="2.5"
            />
            {/* 3D Glossy Shading Overlay */}
            <rect
              x="12"
              y="12"
              width="176"
              height="76"
              rx={kind === 'target' || kind === 'sport' ? 28 : 22}
              ry={kind === 'target' || kind === 'sport' ? 26 : 20}
              fill={`url(#${gradId})`}
            />

            {/* Target Red Escape Car: Twin White Racing Stripes + Rear Wing + Gold Star */}
            {kind === 'target' && (
              <>
                {/* Rear Racing Spoiler */}
                <rect x="14" y="18" width="12" height="64" rx="4" fill="#991b1b" stroke="#fecaca" strokeWidth="1.5" />
                {/* Twin White Racing Stripes across hood & roof */}
                <rect x="26" y="40" width="158" height="7" rx="2" fill="rgba(255,255,255,0.9)" />
                <rect x="26" y="53" width="158" height="7" rx="2" fill="rgba(255,255,255,0.9)" />
                {/* Front Curved Windshield */}
                <path d="M 118 22 Q 146 25 148 50 Q 146 75 118 78 L 110 72 Q 124 50 110 28 Z" fill={`url(#${glassId})`} stroke="rgba(255,255,255,0.45)" strokeWidth="1.5" />
                {/* Rear Window */}
                <path d="M 52 25 Q 40 30 38 50 Q 40 70 52 75 L 62 70 Q 54 50 62 30 Z" fill={`url(#${glassId})`} stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
                {/* Cabin Roof */}
                <rect x="60" y="25" width="54" height="50" rx="14" fill="#dc2626" stroke="#fca5a5" strokeWidth="2" />
                {/* Gold Star Badge on Roof */}
                <polygon
                  points="87,36 91,45 101,46 93,52 96,62 87,56 78,62 81,52 73,46 83,45"
                  fill="#fde047"
                  stroke="#92400e"
                  strokeWidth="1.5"
                />
              </>
            )}

            {/* Yellow Taxi: Checkered Side/Hood Stripe & Glowing Roof Sign */}
            {kind === 'taxi' && (
              <>
                <path d="M 120 20 Q 144 24 146 50 Q 144 76 120 80 L 110 73 Q 122 50 110 27 Z" fill={`url(#${glassId})`} stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" />
                <path d="M 52 24 Q 40 28 38 50 Q 40 72 52 76 L 62 70 Q 54 50 62 30 Z" fill={`url(#${glassId})`} stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
                {/* Roof Panel */}
                <rect x="60" y="24" width="54" height="52" rx="12" fill="#facc15" stroke="#fef08a" strokeWidth="2" />
                {/* Black/White Checker Stripe on Hood */}
                <rect x="150" y="24" width="8" height="8" fill="#111827" />
                <rect x="158" y="32" width="8" height="8" fill="#111827" />
                <rect x="150" y="40" width="8" height="8" fill="#111827" />
                <rect x="158" y="48" width="8" height="8" fill="#111827" />
                <rect x="150" y="56" width="8" height="8" fill="#111827" />
                <rect x="158" y="64" width="8" height="8" fill="#111827" />
                {/* Glowing Taxi Roof Sign */}
                <rect x="79" y="30" width="16" height="40" rx="5" fill="#fef9c3" stroke="#1e293b" strokeWidth="2.5" />
                <rect x="84" y="38" width="6" height="24" rx="2" fill="#1e293b" />
              </>
            )}

            {/* Police / Cruiser: White Roof + Red/Blue Emergency Lightbar */}
            {kind === 'police' && (
              <>
                <path d="M 120 20 Q 144 24 146 50 Q 144 76 120 80 L 110 73 Q 122 50 110 27 Z" fill={`url(#${glassId})`} stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" />
                <path d="M 52 24 Q 40 28 38 50 Q 40 72 52 76 L 62 70 Q 54 50 62 30 Z" fill={`url(#${glassId})`} stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
                {/* Crisp White Cruiser Roof */}
                <rect x="60" y="24" width="54" height="52" rx="12" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
                {/* Red & Blue Lightbar */}
                <rect x="82" y="26" width="12" height="22" rx="4" fill="#ef4444" stroke="#fff" strokeWidth="1.5" />
                <rect x="82" y="52" width="12" height="22" rx="4" fill="#2563eb" stroke="#fff" strokeWidth="1.5" />
                <rect x="84" y="46" width="8" height="8" rx="2" fill="#e2e8f0" />
              </>
            )}

            {/* Pickup Truck: Front Cab + Dark Slatted Cargo Bed */}
            {kind === 'pickup' && (
              <>
                {/* Recessed Dark Cargo Bed */}
                <rect x="20" y="20" width="70" height="60" rx="8" fill="#1e293b" stroke="rgba(255,255,255,0.35)" strokeWidth="2" />
                <line x1="28" y1="32" x2="82" y2="32" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
                <line x1="28" y1="44" x2="82" y2="44" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
                <line x1="28" y1="56" x2="82" y2="56" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
                <line x1="28" y1="68" x2="82" y2="68" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
                {/* Cab Roof */}
                <rect x="94" y="20" width="38" height="60" rx="10" fill={vehicle.color} stroke="rgba(255,255,255,0.75)" strokeWidth="2" />
                {/* Front Windshield */}
                <path d="M 132 22 Q 152 26 154 50 Q 152 74 132 78 Z" fill={`url(#${glassId})`} stroke="rgba(255,255,255,0.45)" strokeWidth="1.5" />
              </>
            )}

            {/* Sport Bug / Coupe: Racing Stripe + Rear Spoiler */}
            {kind === 'sport' && (
              <>
                <rect x="16" y="20" width="10" height="60" rx="4" fill="rgba(0,0,0,0.35)" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" />
                <rect x="28" y="45" width="154" height="10" rx="3" fill="rgba(255,255,255,0.55)" />
                <path d="M 118 22 Q 146 26 148 50 Q 146 74 118 78 L 108 70 Q 120 50 108 30 Z" fill={`url(#${glassId})`} stroke="rgba(255,255,255,0.45)" strokeWidth="1.5" />
                <path d="M 54 26 Q 42 32 40 50 Q 42 68 54 74 L 64 68 Q 56 50 64 32 Z" fill={`url(#${glassId})`} stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
                <rect x="62" y="26" width="50" height="48" rx="14" fill={vehicle.color} stroke="rgba(255,255,255,0.75)" strokeWidth="2" />
              </>
            )}

            {/* Standard Sedan: Clean Curved Windshields + Glossy Roof */}
            {kind === 'sedan' && (
              <>
                {/* Hood contour lines */}
                <line x1="146" y1="32" x2="174" y2="35" stroke="rgba(255,255,255,0.35)" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="146" y1="68" x2="174" y2="65" stroke="rgba(255,255,255,0.35)" strokeWidth="2.5" strokeLinecap="round" />
                {/* Front Windshield */}
                <path d="M 120 20 Q 144 24 146 50 Q 144 76 120 80 L 110 73 Q 122 50 110 27 Z" fill={`url(#${glassId})`} stroke="rgba(255,255,255,0.45)" strokeWidth="1.5" />
                {/* Rear Window */}
                <path d="M 52 24 Q 40 28 38 50 Q 40 72 52 76 L 62 70 Q 54 50 62 30 Z" fill={`url(#${glassId})`} stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
                {/* Roof with Sunroof */}
                <rect x="60" y="24" width="54" height="52" rx="12" fill={vehicle.color} stroke="rgba(255,255,255,0.75)" strokeWidth="2" />
                <rect x="74" y="34" width="26" height="32" rx="6" fill="rgba(15, 23, 42, 0.35)" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" />
              </>
            )}

            {/* Bright Front Headlights (Right Edge) */}
            <ellipse cx="183" cy="27" rx="5" ry="9" fill="#fef08a" stroke="#f59e0b" strokeWidth="1.5" />
            <ellipse cx="183" cy="73" rx="5" ry="9" fill="#fef08a" stroke="#f59e0b" strokeWidth="1.5" />

            {/* Red Rear Taillights (Left Edge) */}
            <rect x="11" y="20" width="5" height="14" rx="2.5" fill="#ef4444" stroke="#fecaca" strokeWidth="1" />
            <rect x="11" y="66" width="5" height="14" rx="2.5" fill="#ef4444" stroke="#fecaca" strokeWidth="1" />
          </>
        )}

        {/* ==================== 3-TILE TRUCKS & BUSES ==================== */}
        {vehicle.length === 3 && (
          <>
            {/* 6 Heavy-Duty Tires */}
            <rect x="30" y="4" width="36" height="12" rx="5" fill="#111827" stroke="#374151" strokeWidth="1.5" />
            <rect x="86" y="4" width="36" height="12" rx="5" fill="#111827" stroke="#374151" strokeWidth="1.5" />
            <rect x="226" y="4" width="36" height="12" rx="5" fill="#111827" stroke="#374151" strokeWidth="1.5" />
            <rect x="30" y="84" width="36" height="12" rx="5" fill="#111827" stroke="#374151" strokeWidth="1.5" />
            <rect x="86" y="84" width="36" height="12" rx="5" fill="#111827" stroke="#374151" strokeWidth="1.5" />
            <rect x="226" y="84" width="36" height="12" rx="5" fill="#111827" stroke="#374151" strokeWidth="1.5" />

            {/* Side Mirrors near Front Cab */}
            <rect x="256" y="6" width="8" height="8" rx="3" fill="#e2e8f0" stroke="#1e293b" strokeWidth="1.5" />
            <rect x="256" y="86" width="8" height="8" rx="3" fill="#e2e8f0" stroke="#1e293b" strokeWidth="1.5" />

            {kind === 'bus' ? (
              <>
                {/* Full-Length City/School Bus Body */}
                <rect x="12" y="12" width="276" height="76" rx="18" ry="18" fill={vehicle.color} stroke="rgba(255,255,255,0.7)" strokeWidth="2.5" />
                <rect x="12" y="12" width="276" height="76" rx="18" ry="18" fill={`url(#${gradId})`} />
                {/* Side Window Strips */}
                <rect x="30" y="13" width="215" height="6" rx="3" fill="#0f172a" opacity="0.65" />
                <rect x="30" y="81" width="215" height="6" rx="3" fill="#0f172a" opacity="0.65" />
                {/* Panoramic Front Windshield */}
                <path d="M 256 18 Q 278 22 280 50 Q 278 78 256 82 L 248 74 Q 258 50 248 26 Z" fill={`url(#${glassId})`} stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" />
                {/* Roof AC Units & Emergency Escape Hatch */}
                <rect x="52" y="28" width="52" height="44" rx="8" fill="rgba(255,255,255,0.28)" stroke="rgba(255,255,255,0.7)" strokeWidth="2" />
                <rect x="124" y="32" width="36" height="36" rx="6" fill="rgba(15,23,42,0.25)" stroke="rgba(255,255,255,0.65)" strokeWidth="2" />
                <rect x="180" y="28" width="52" height="44" rx="8" fill="rgba(255,255,255,0.28)" stroke="rgba(255,255,255,0.7)" strokeWidth="2" />
              </>
            ) : (
              <>
                {/* Articulated Hitch Bar between Trailer & Tractor Cab */}
                <rect x="200" y="34" width="26" height="32" rx="4" fill="#1e293b" stroke="#475569" strokeWidth="2" />

                {/* Front Tractor Cab */}
                <rect x="216" y="14" width="72" height="72" rx="16" fill={vehicle.color} stroke="rgba(255,255,255,0.75)" strokeWidth="2.5" />
                <rect x="216" y="14" width="72" height="72" rx="16" fill={`url(#${gradId})`} />
                {/* Cab Windshield */}
                <path d="M 254 20 Q 274 24 276 50 Q 274 76 254 80 L 246 72 Q 254 50 246 28 Z" fill={`url(#${glassId})`} stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" />
                {/* Cab Roof Highlight */}
                <rect x="222" y="24" width="24" height="52" rx="6" fill="rgba(255,255,255,0.25)" stroke="rgba(255,255,255,0.6)" strokeWidth="1.5" />

                {kind === 'tanker' ? (
                  <>
                    {/* Cylindrical Tanker Trailer */}
                    <rect x="12" y="14" width="194" height="72" rx="34" fill={vehicle.color} stroke="rgba(255,255,255,0.8)" strokeWidth="2.5" />
                    <rect x="12" y="14" width="194" height="72" rx="34" fill={`url(#${gradId})`} />
                    {/* Tanker Metallic Gloss Band & Ribs */}
                    <rect x="26" y="24" width="166" height="16" rx="8" fill="rgba(255,255,255,0.32)" />
                    <line x1="66" y1="15" x2="66" y2="85" stroke="rgba(255,255,255,0.65)" strokeWidth="4" />
                    <line x1="112" y1="15" x2="112" y2="85" stroke="rgba(255,255,255,0.65)" strokeWidth="4" />
                    <line x1="158" y1="15" x2="158" y2="85" stroke="rgba(255,255,255,0.65)" strokeWidth="4" />
                    {/* Top Tank Hatch */}
                    <circle cx="112" cy="50" r="10" fill="#e2e8f0" stroke="#334155" strokeWidth="2.5" />
                  </>
                ) : (
                  <>
                    {/* Semi / Delivery Cargo Trailer Box */}
                    <rect x="12" y="12" width="194" height="76" rx="12" fill={vehicle.color} stroke="rgba(255,255,255,0.78)" strokeWidth="2.5" />
                    <rect x="12" y="12" width="194" height="76" rx="12" fill={`url(#${gradId})`} />
                    {/* Crisp White Cargo Roof Panel with Structural Ribs */}
                    <rect x="22" y="20" width="174" height="60" rx="7" fill="rgba(255,255,255,0.86)" />
                    <line x1="56" y1="20" x2="56" y2="80" stroke="rgba(15,23,42,0.16)" strokeWidth="3" />
                    <line x1="92" y1="20" x2="92" y2="80" stroke="rgba(15,23,42,0.16)" strokeWidth="3" />
                    <line x1="128" y1="20" x2="128" y2="80" stroke="rgba(15,23,42,0.16)" strokeWidth="3" />
                    <line x1="164" y1="20" x2="164" y2="80" stroke="rgba(15,23,42,0.16)" strokeWidth="3" />
                    {/* Colored Accent Center Stripe on Roof */}
                    <rect x="28" y="45" width="162" height="10" rx="5" fill={vehicle.color} opacity="0.85" />
                  </>
                )}
              </>
            )}

            {/* Bright Front Headlights */}
            <ellipse cx="284" cy="27" rx="4.5" ry="8.5" fill="#fef08a" stroke="#f59e0b" strokeWidth="1.5" />
            <ellipse cx="284" cy="73" rx="4.5" ry="8.5" fill="#fef08a" stroke="#f59e0b" strokeWidth="1.5" />

            {/* Red Rear Taillights */}
            <rect x="11" y="19" width="5" height="15" rx="2" fill="#ef4444" stroke="#fecaca" strokeWidth="1" />
            <rect x="11" y="66" width="5" height="15" rx="2" fill="#ef4444" stroke="#fecaca" strokeWidth="1" />
          </>
        )}
      </g>
    </svg>
  );
}
