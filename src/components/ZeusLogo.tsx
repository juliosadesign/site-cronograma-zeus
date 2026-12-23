"use client";

import Image from "next/image";
import { useSyncExternalStore } from "react";
import { isChristmasSeason } from "@/lib/domain";

const noopSubscribe = () => () => {};

function SantaHatSvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 90"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Main bright red cone */}
      <path
        d="M17 61C27 42 42 15 56 10C66 7 76 20 84 35C89 44 93 51 96 55L82 61C77 52 72 44 68 38C72 47 75 56 76 64L17 61Z"
        fill="#ef1818"
        stroke="#0b0d12"
        strokeWidth="3.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* Darker red inner fold shadow */}
      <path
        d="M68 38C75 43 85 49 95 55L83 60C79 53 74 46 68 38Z"
        fill="#b91c1c"
      />
      {/* Subtle comic fold crease */}
      <path
        d="M63 34C69 40 73 48 76 58"
        stroke="#0b0d12"
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
      />
      {/* Crisp highlight curve on left slope */}
      <path
        d="M32 48C40 33 49 20 56 17"
        stroke="#ff7b7b"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeOpacity="0.6"
        fill="none"
      />
      {/* Tousled fluffy white pompom */}
      <path
        d="M90 54C91 49 96 47 100 49C102 45 108 46 109 50C114 51 115 56 112 60C115 64 112 69 107 69C106 74 100 75 96 72C91 74 87 70 88 65C85 62 86 56 90 54Z"
        fill="#ffffff"
        stroke="#0b0d12"
        strokeWidth="3.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* Subtle pompom underside shading */}
      <path
        d="M92 68C97 72 106 71 110 64C109 69 104 72 99 71C95 72 92 70 92 68Z"
        fill="#e2e8f0"
      />
      {/* Curved fluffy white brim with jagged fur top */}
      <path
        d="M14 64C14 59 19 56 26 57L31 53L36 58L44 54L49 59L57 56L62 61L71 59L77 63C82 64 85 68 84 73C83 77 79 79 74 78C56 72 34 70 19 74C15 75 13 70 14 64Z"
        fill="#ffffff"
        stroke="#0b0d12"
        strokeWidth="3.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* Subtle brim bottom shading */}
      <path
        d="M16 70C31 66 55 68 79 75C81 75.5 82.5 74.5 83 73C82.5 76.5 79 78.5 74 77.5C56 72 34 70 19 73.5C16.8 74 15.6 72 16 70Z"
        fill="#e2e8f0"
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
      ? "-top-[22%] left-[53.5%] -translate-x-1/2 h-[44%] rotate-[2deg]"
      : size === "sm"
      ? "-top-[24%] left-[53.5%] -translate-x-1/2 h-[48%] rotate-[2deg]"
      : "-top-[23%] left-[53.5%] -translate-x-1/2 h-[46%] rotate-[2deg]";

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
