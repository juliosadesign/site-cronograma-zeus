"use client";

import Image from "next/image";
import { useSyncExternalStore } from "react";
import { isChristmasSeason } from "@/lib/domain";

const noopSubscribe = () => () => {};

function SantaHatSvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 52"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Back fold shadow */}
      <path
        d="M12 34C14 17 26 7 40 10C48 11.7 52 19 54 27L47 29C44 21 38 17 32 18C24 19.2 19 26 18 34H12Z"
        fill="#b91c1c"
      />
      {/* Main red body */}
      <path
        d="M11 35C12.5 16 25 6 39 9.5C47 11.5 52 18 54 26L46 28C43.5 21 38 17 32 19C26 21 24 27 25 35H11Z"
        fill="#dc2626"
        stroke="#991b1b"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Soft highlight */}
      <path
        d="M18 27C20 18 27 12.5 34.5 12.5"
        stroke="#fca5a5"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeOpacity="0.45"
      />
      {/* Fluffy white brim */}
      <rect
        x="7"
        y="31"
        width="38"
        height="11"
        rx="5.5"
        fill="#f8fafc"
        stroke="#cbd5e1"
        strokeWidth="1.2"
      />
      <circle cx="13" cy="36.5" r="4" fill="#f8fafc" />
      <circle cx="26" cy="37" r="4.3" fill="#f8fafc" />
      <circle cx="38" cy="36.5" r="4" fill="#f8fafc" />
      {/* Pompom */}
      <circle
        cx="53"
        cy="28"
        r="6"
        fill="#f8fafc"
        stroke="#cbd5e1"
        strokeWidth="1.2"
      />
    </svg>
  );
}

export function ZeusLogo({
  className = "h-6 w-auto",
  size = "md",
  priority = false,
  alt = "Zeus AeroDesign",
}: {
  className?: string;
  size?: "sm" | "md" | "lg";
  priority?: boolean;
  alt?: string;
}) {
  const showSantaHat = useSyncExternalStore(
    noopSubscribe,
    () => isChristmasSeason(),
    () => false
  );

  const hatClasses =
    size === "lg"
      ? "-top-[38%] left-[47%] -translate-x-1/2 h-[68%] rotate-[6deg]"
      : size === "sm"
      ? "-top-[40%] left-[47%] -translate-x-1/2 h-[74%] rotate-[6deg]"
      : "-top-[38%] left-[47%] -translate-x-1/2 h-[70%] rotate-[6deg]";

  return (
    <span className="relative inline-flex items-center overflow-visible shrink-0 leading-none">
      <Image
        src="/zeus-logo.png"
        alt={alt}
        width={948}
        height={496}
        priority={priority}
        className={`object-contain invert dark:invert-0 select-none ${className}`}
      />
      {showSantaHat && (
        <SantaHatSvg
          className={`pointer-events-none select-none absolute w-auto drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)] ${hatClasses}`}
        />
      )}
    </span>
  );
}
