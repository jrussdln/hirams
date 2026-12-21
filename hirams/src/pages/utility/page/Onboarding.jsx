import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useTheme } from "@mui/material/styles";
import getThemeColors from "../../../utils/style/getThemeColors";

const useColors = (c) => ({
  pageBg: c.decor.pageBg,
  orbIndigo: c.decor.orbIndigo,
  orbViolet: c.decor.orbViolet,
  orbPink: c.decor.orbPink,
  cardBg: c.decor.cardBg,
  cardBorder: c.decor.cardBorder,
  cardShadow: c.decor.cardShadow,
  pulseRing: c.decor.pulseRing,
  pulseRingSoft: c.decor.pulseRingSoft,
  iconBg: c.decor.iconBg,
  iconBorder: c.decor.iconBorder,
  iconStroke: c.decor.iconStroke,
  shimmerText: c.decor.shimmerText,
  title: c.decor.title,
  desc: c.slate.mutedColor,
  divider: c.decor.divider,
  btnBg: c.decor.btnBg,
  btnBgHover: c.decor.btnBgHover,
  btnText: c.gray.textOnFill,
  btnShadow: c.decor.btnShadow,
  btnShadowHover: c.decor.btnShadowHover,
  footNote: c.gray.textMuted,
});

export default function Onboarding() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const reason = searchParams.get("reason") || "inactive"; // "inactive" or "approval"
  const [mounted, setMounted] = useState(false);

  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const base = React.useMemo(() => getThemeColors(isDark), [isDark]);
  const colors = useColors(base);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isApproval = reason === "approval";

  return (
    <div
      style={{
        minHeight: "100vh",
        background: colors.pageBg,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
        fontFamily: "'Georgia', serif",
        overflow: "hidden",
        position: "relative",
      }}
    >
      {/* Soft background orbs */}
      <div
        style={{
          position: "absolute",
          width: "500px",
          height: "500px",
          borderRadius: "50%",
          background: colors.orbIndigo,
          top: "-150px",
          left: "-150px",
          animation: "float 8s ease-in-out infinite",
        }}
      />
      <div
        style={{
          position: "absolute",
          width: "400px",
          height: "400px",
          borderRadius: "50%",
          background: colors.orbViolet,
          bottom: "-100px",
          right: "-100px",
          animation: "float 6s ease-in-out infinite reverse",
        }}
      />
      <div
        style={{
          position: "absolute",
          width: "250px",
          height: "250px",
          borderRadius: "50%",
          background: colors.orbPink,
          top: "40%",
          right: "15%",
          animation: "float 10s ease-in-out infinite 2s",
        }}
      />

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&family=DM+Sans:wght@300;400;500&display=swap');

        @keyframes float {
          0%, 100% { transform: translateY(0px) scale(1); }
          50% { transform: translateY(-30px) scale(1.05); }
        }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(24px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes pulseRing {
          0% { transform: scale(0.85); opacity: 0.8; }
          100% { transform: scale(2); opacity: 0; }
        }
        @keyframes shimmer {
          0% { background-position: -200% center; }
          100% { background-position: 200% center; }
        }
        .go-back-btn:hover {
          background: ${colors.btnBgHover} !important;
          transform: translateY(-2px) !important;
          box-shadow: ${colors.btnShadowHover} !important;
        }
        .go-back-btn:active {
          transform: translateY(0px) !important;
        }
      `}</style>

      <div
        style={{
          position: "relative",
          background: colors.cardBg,
          backdropFilter: "blur(24px)",
          border: `1px solid ${colors.cardBorder}`,
          borderRadius: "24px",
          padding: "52px 44px",
          maxWidth: "480px",
          width: "100%",
          textAlign: "center",
          boxShadow: colors.cardShadow,
          animation: mounted ? "fadeUp 0.7s ease forwards" : "none",
          opacity: mounted ? 1 : 0,
        }}
      >
        {/* Icon with pulse rings */}
        <div
          style={{
            position: "relative",
            display: "inline-block",
            marginBottom: "32px",
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: "50%",
              border: `2px solid ${colors.pulseRing}`,
              animation: "pulseRing 2s ease-out infinite",
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: "50%",
              border: `2px solid ${colors.pulseRingSoft}`,
              animation: "pulseRing 2s ease-out infinite 0.5s",
            }}
          />
          <div
            style={{
              width: "80px",
              height: "80px",
              borderRadius: "50%",
              background: colors.iconBg,
              border: `1px solid ${colors.iconBorder}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              position: "relative",
            }}
          >
            {isApproval ? (
              <svg
                width="32"
                height="32"
                viewBox="0 0 24 24"
                fill="none"
                stroke={colors.iconStroke}
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            ) : (
              <svg
                width="32"
                height="32"
                viewBox="0 0 24 24"
                fill="none"
                stroke={colors.iconStroke}
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M18.36 6.64a9 9 0 1 1-12.73 0" />
                <line x1="12" y1="2" x2="12" y2="12" />
              </svg>
            )}
          </div>
        </div>

        {/* Badge */}
        <div
          style={{
            fontFamily: "'DM Sans', sans-serif",
            fontSize: "0.7rem",
            fontWeight: 500,
            letterSpacing: "3px",
            textTransform: "uppercase",
            marginBottom: "12px",
            background: colors.shimmerText,
            backgroundSize: "200% auto",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            animation: "shimmer 3s linear infinite",
          }}
        >
          {isApproval ? "Access Verification · Pending Review" : "Account Notice · Suspended Access"}
        </div>

        {/* Title */}
        <h1
          style={{
            fontFamily: "'Playfair Display', serif",
            fontSize: "1.9rem",
            fontWeight: 700,
            color: colors.title,
            margin: "0 0 16px 0",
            lineHeight: 1.2,
            letterSpacing: "-0.3px",
          }}
        >
          {isApproval ? "Awaiting Management Approval" : "Your Account is Inactive"}
        </h1>

        {/* Description */}
        <p
          style={{
            fontFamily: "'DM Sans', sans-serif",
            fontSize: "0.92rem",
            color: colors.desc,
            lineHeight: 1.75,
            margin: "0 0 32px 0",
            fontWeight: 300,
          }}
        >
          {isApproval
            ? "Your registration credentials have been successfully received and are currently queued for verification by the enterprise management team. You will be granted system access once approved."
            : "Your account is currently set to inactive status and cannot access workspace operations. Please contact the management administration team to reactivate your credentials."}
        </p>

        {/* Divider */}
        <div
          style={{
            height: "1px",
            background: colors.divider,
            marginBottom: "28px",
          }}
        />

        {/* Button */}
        <button
          className="go-back-btn"
          onClick={() => {
            localStorage.clear();
            navigate("/");
          }}
          style={{
            width: "100%",
            padding: "14px",
            background: colors.btnBg,
            color: colors.btnText,
            border: "none",
            borderRadius: "12px",
            fontFamily: "'DM Sans', sans-serif",
            fontSize: "0.9rem",
            fontWeight: 500,
            cursor: "pointer",
            letterSpacing: "0.3px",
            transition: "all 0.25s ease",
            boxShadow: colors.btnShadow,
          }}
        >
          ← Go Back to Login
        </button>

        {/* Footer note */}
        <p
          style={{
            fontFamily: "'DM Sans', sans-serif",
            fontSize: "0.72rem",
            color: colors.footNote,
            marginTop: "20px",
            marginBottom: 0,
            fontWeight: 300,
          }}
        >
          Need immediate assistance? Contact your system administrator.
        </p>
      </div>
    </div>
  );
}
