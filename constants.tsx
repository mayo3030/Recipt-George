import React from 'react';
import { BusinessProfile } from './types';

export const SOMA_PROFILE: BusinessProfile = {
  name: "Soma Healthcare PTY LTD",
  address: "7/154-156 Chuter Avenue, Sans Souci 2219",
  phone: "0435 944 642",
  abn: "93650987992",
  email: "info.somahealthcare@gmail.com",
  bankDetails: {
    accountName: "George A Salama",
    bsb: "062235",
    accountNumber: "10580613",
    terms: "3 days please."
  }
};

// EmailJS Configuration - User should replace these with actual IDs from EmailJS Dashboard
export const EMAILJS_SERVICE_ID = 'service_soma';
export const EMAILJS_TEMPLATE_ID = 'template_invoice';
export const EMAILJS_PUBLIC_KEY = 'YOUR_PUBLIC_KEY';

export const SomaLogo = ({ className = "", size = "large" }: { className?: string, size?: "small" | "large" }) => {
  const isLarge = size === "large";
  const containerSize = isLarge ? "w-64 h-64" : "w-20 h-20";
  const iconSize = isLarge ? "w-40 h-40" : "w-12 h-12";
  const textSize = isLarge ? "text-5xl mt-12" : "text-xl mt-3";

  return (
    <div className={`flex flex-col items-center ${className}`}>
      {/* Circle Background matching the reference image blue */}
      <div className={`${containerSize} bg-[#8ccfff] rounded-full flex items-center justify-center shadow-sm`}>
        <svg viewBox="0 0 100 100" className={iconSize} fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Exact Heart Outline from reference */}
          <path 
            d="M50 42 C50 36, 43 31, 37 36 C31 41, 50 56, 50 56 C50 56, 69 41, 63 36 C57 31, 50 36, 50 42" 
            stroke="white" 
            strokeWidth="3" 
            strokeLinecap="round" 
            strokeLinejoin="round" 
          />
          {/* Exact Hand Outline from reference */}
          <path 
            d="M22 55 C22 55 21 65 35 65 L60 65 C70 65 80 62 82 58 C84 54 78 52 75 55 C72 58 65 60 55 60 C45 60 30 57 22 55" 
            stroke="white" 
            strokeWidth="3" 
            strokeLinecap="round" 
            strokeLinejoin="round" 
          />
          {/* Wrist detail */}
          <path 
            d="M22 55 C20 54 18 58 22 58" 
            stroke="white" 
            strokeWidth="3" 
            strokeLinecap="round"
          />
        </svg>
      </div>
      {/* Text matching the specific blue and bold style of the reference */}
      <span className={`font-bold text-[#3d85c6] ${textSize} tracking-tight`}>
        Soma Healthcare
      </span>
    </div>
  );
};