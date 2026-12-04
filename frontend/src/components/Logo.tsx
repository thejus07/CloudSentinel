import React from "react";

export const Logo: React.FC<{ size?: "sm" | "md" | "lg"; showSubtitle?: boolean }> = ({
  size = "md",
  showSubtitle = false,
}) => {
  const iconSize = size === "lg" ? "w-11 h-11" : size === "sm" ? "w-7 h-7" : "w-9 h-9";
  const textSize = size === "lg" ? "text-2xl" : size === "sm" ? "text-base" : "text-lg";

  return (
    <div className="flex items-center gap-3 select-none">
      <div
        className={`${iconSize} rounded-2xl bg-gradient-to-br from-[#648CFF] to-[#9275FF] p-[1px] shadow-lg shadow-[#648CFF]/25 shrink-0`}
      >
        <div className="w-full h-full rounded-[15px] bg-[#0B1020]/90 flex items-center justify-center">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="w-5 h-5"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M12 2.5L4.5 5.8V11.4C4.5 16.3 7.7 20.8 12 22C16.3 20.8 19.5 16.3 19.5 11.4V5.8L12 2.5Z"
              stroke="url(#cs_grad)"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <path
              d="M7.8 12.2H10.1L11.4 9.2L13.1 14.8L14.4 12.2H16.4"
              stroke="#FFFFFF"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <defs>
              <linearGradient id="cs_grad" x1="4.5" y1="2.5" x2="19.5" y2="22" gradientUnits="userSpaceOnUse">
                <stop stopColor="#648CFF" />
                <stop offset="1" stopColor="#9275FF" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>
      <div className="leading-tight">
        <div className={`font-semibold tracking-tight ${textSize} text-slate-900 dark:text-white`}>
          Cloud<span className="text-[#648CFF]">Sentinel</span>
        </div>
        {showSubtitle && (
          <div className="text-[11px] font-medium tracking-wider uppercase text-slate-500 dark:text-slate-400">
            Reliability & Self-Healing
          </div>
        )}
      </div>
    </div>
  );
};
