import { ImageResponse } from "next/og";

export function iconoApp(lado: number) {
  return new ImageResponse(
    (
      <svg width={lado} height={lado} viewBox="0 0 100 100">
        <defs>
          <linearGradient id="fondo" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="35%" stopColor="#1F2A44" />
            <stop offset="100%" stopColor="#124847" />
          </linearGradient>
        </defs>
        <rect width="100" height="100" fill="url(#fondo)" />

        {/* La alcancía y la moneda entran en el círculo seguro del ícono maskable. */}
        <circle cx="45" cy="25" r="8" fill="#CA8A04" />
        <circle cx="45" cy="25" r="5.5" fill="#F6C65C" />
        <path
          d="M28 55 Q19 56 19 49"
          fill="none"
          stroke="#F8F5EB"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M25 55 C25 44 35 37 49 37 Q54 37 58 39 L64 34
             Q67 32 67 36 V44 Q72 47 74 52 H78 Q81 52 81 55
             V60 Q81 63 78 63 H74 Q71 69 66 71 L65 76
             Q65 78 63 78 H57 Q55 78 55 76 L54 73 H43 L42 76
             Q42 78 40 78 H34 Q32 78 32 76 L31 68 Q25 63 25 55 Z"
          fill="#F8F5EB"
        />
        <rect x="37" y="43" width="16" height="4" rx="2" fill="#0F766E" />
        <circle cx="64" cy="52" r="2.8" fill="#1F2A44" />
      </svg>
    ),
    { width: lado, height: lado },
  );
}
