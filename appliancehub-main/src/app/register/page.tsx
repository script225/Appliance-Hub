"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Eye, EyeOff, ShieldCheck, QrCode, Bot } from "lucide-react";
import { useAuth } from "@/lib/hooks";
import { ScanaLogo, ScanaMascot } from "@/components/ui/scana-mascot";

const CANVAS   = "#F7F5FF";
const CREAM    = "#1E1B4B";
const MUTED    = "#5B5B7E";
const DIVIDER  = "#DDD6FE";
const CORK     = "#EDE9FE";
const ACCENT   = "#DB2777";
const FONT     = "'Plus Jakarta Sans', sans-serif";

const inputStyle: React.CSSProperties = {
  width: "100%",
  background: "transparent",
  border: "none",
  borderBottom: `1px solid ${DIVIDER}`,
  borderRadius: 0,
  color: CREAM,
  fontSize: "15px",
  fontFamily: FONT,
  padding: "10px 0",
  outline: "none",
};

const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: "10px",
  color: MUTED,
  letterSpacing: "0.12em",
  marginBottom: "8px",
  fontFamily: FONT,
};

export default function RegisterPage() {
  const router = useRouter();
  const { register, loading: authLoading, error: authError } = useAuth();

  const [formData, setFormData] = useState({
    name: "", email: "", password: "", confirmPassword: "", businessName: "",
  });
  const [showPassword,        setShowPassword]        = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!formData.name.trim())                                          { setError("Please enter your full name.");          return; }
    if (!formData.email.trim())                                         { setError("Please enter your email address.");      return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email))            { setError("Please enter a valid email address.");   return; }
    if (!formData.password)                                             { setError("Please enter a password.");              return; }
    if (formData.password.length < 8)                                   { setError("Password must be at least 8 characters."); return; }
    if (formData.password !== formData.confirmPassword)                 { setError("Passwords do not match.");               return; }
    if (!formData.businessName.trim())                                  { setError("Please enter your business name.");      return; }

    try {
      const result = await register(formData.email, formData.password, formData.name, formData.businessName);
      if (result?.user?.business_id) router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed. Please try again.");
    }
  };

  return (
    <div
      className="min-h-screen grid md:grid-cols-2"
      style={{ fontFamily: FONT, backgroundColor: CANVAS }}
    >

      {/* ── Left — branding ── */}
      <div
        className="hidden md:flex flex-col justify-between p-12"
        style={{ background: "var(--sec-auth)", borderRight: `1px dashed ${DIVIDER}` }}
      >
        {/* Wordmark */}
        <Link href="/" style={{ textDecoration: "none" }}>
          <ScanaLogo size={34} textSize={22} animated />
        </Link>

        {/* Middle */}
        <div>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            style={{
              fontSize: "clamp(28px, 3vw, 41px)",
              fontWeight: 500,
              lineHeight: 1.00,
              color: CREAM,
              letterSpacing: "normal",
              maxWidth: "18ch",
              marginBottom: "40px",
            }}
          >
            Join brands managing appliances smarter with AI.
          </motion.h2>

          <div className="flex flex-col gap-6" style={{ borderTop: `1px dashed ${DIVIDER}`, paddingTop: "32px" }}>
            {[
              { icon: QrCode,      text: "QR code per SKU — generated instantly" },
              { icon: Bot,         text: "AI chatbot trained on your own PDFs" },
              { icon: ShieldCheck, text: "Warranty claims resolved in under 60 seconds" },
            ].map(({ icon: Icon, text }, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.15 + i * 0.1, duration: 0.5, ease: "easeOut" }}
                className="flex items-center gap-4"
              >
                <Icon size={14} strokeWidth={1} style={{ color: ACCENT, flexShrink: 0 }} />
                <span style={{ fontSize: "14px", color: MUTED }}>{text}</span>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Testimonial */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          style={{ borderTop: `1px dashed ${DIVIDER}`, paddingTop: "24px" }}
        >
          <p style={{ fontSize: "14px", color: MUTED, lineHeight: 1.6, marginBottom: "16px" }}>
            "Scana cut our warranty call volume by 78% in the first month."
          </p>
          <div className="flex items-center gap-3">
            <div style={{
              width: "28px", height: "28px", borderRadius: "50%",
              background: CORK, border: `1px solid ${DIVIDER}`,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "10px", color: CREAM, fontWeight: 600,
            }}>TK</div>
            <div>
              <p style={{ fontSize: "12px", color: CREAM, margin: 0 }}>Thomas K.</p>
              <p style={{ fontSize: "10px", color: MUTED, margin: 0, letterSpacing: "0.04em" }}>Head of After-Sales, Bosch</p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* ── Right — form ── */}
      <div
        className="flex items-center justify-center p-8 md:p-16 overflow-y-auto"
        style={{ backgroundColor: CANVAS }}
      >
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="w-full max-w-sm py-8"
        >
          {/* Mobile wordmark */}
          <Link href="/" className="md:hidden block mb-10" style={{ textDecoration: "none" }}>
            <ScanaLogo size={34} textSize={22} animated />
          </Link>

          <p style={{ fontSize: "10px", color: MUTED, letterSpacing: "0.12em", marginBottom: "16px" }}>CREATE ACCOUNT</p>
          <h1 style={{ fontSize: "clamp(24px, 3vw, 32px)", fontWeight: 500, lineHeight: 1.0, color: CREAM, margin: "0 0 32px", letterSpacing: "normal" }}>
            Get started.
          </h1>

          <form onSubmit={handleSubmit} className="flex flex-col gap-7">

            {/* Full Name */}
            <div>
              <label style={labelStyle}>FULL NAME</label>
              <input
                type="text" name="name" value={formData.name} onChange={handleChange}
                placeholder="John Doe" disabled={authLoading}
                style={{ ...inputStyle, opacity: authLoading ? 0.5 : 1 }}
                onFocus={(e) => (e.currentTarget.style.borderBottomColor = CREAM)}
                onBlur={(e)  => (e.currentTarget.style.borderBottomColor = DIVIDER)}
              />
            </div>

            {/* Email */}
            <div>
              <label style={labelStyle}>WORK EMAIL</label>
              <input
                type="email" name="email" value={formData.email} onChange={handleChange}
                placeholder="you@company.com" disabled={authLoading}
                style={{ ...inputStyle, opacity: authLoading ? 0.5 : 1 }}
                onFocus={(e) => (e.currentTarget.style.borderBottomColor = CREAM)}
                onBlur={(e)  => (e.currentTarget.style.borderBottomColor = DIVIDER)}
              />
            </div>

            {/* Business Name */}
            <div>
              <label style={labelStyle}>BUSINESS NAME</label>
              <input
                type="text" name="businessName" value={formData.businessName} onChange={handleChange}
                placeholder="Your Company Ltd." disabled={authLoading}
                style={{ ...inputStyle, opacity: authLoading ? 0.5 : 1 }}
                onFocus={(e) => (e.currentTarget.style.borderBottomColor = CREAM)}
                onBlur={(e)  => (e.currentTarget.style.borderBottomColor = DIVIDER)}
              />
            </div>

            {/* Password */}
            <div>
              <label style={labelStyle}>PASSWORD</label>
              <div style={{ position: "relative" }}>
                <input
                  type={showPassword ? "text" : "password"} name="password"
                  value={formData.password} onChange={handleChange}
                  placeholder="••••••••" disabled={authLoading}
                  style={{ ...inputStyle, paddingRight: "32px", opacity: authLoading ? 0.5 : 1 }}
                  onFocus={(e) => (e.currentTarget.style.borderBottomColor = CREAM)}
                  onBlur={(e)  => (e.currentTarget.style.borderBottomColor = DIVIDER)}
                />
                <button type="button" onClick={() => setShowPassword(v => !v)} disabled={authLoading}
                  style={{ position: "absolute", right: 0, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: MUTED, cursor: "pointer", padding: 0 }}>
                  {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
              <p style={{ fontSize: "10px", color: MUTED, marginTop: "6px", letterSpacing: "0.06em" }}>MIN. 8 CHARACTERS</p>
            </div>

            {/* Confirm Password */}
            <div>
              <label style={labelStyle}>CONFIRM PASSWORD</label>
              <div style={{ position: "relative" }}>
                <input
                  type={showConfirmPassword ? "text" : "password"} name="confirmPassword"
                  value={formData.confirmPassword} onChange={handleChange}
                  placeholder="••••••••" disabled={authLoading}
                  style={{ ...inputStyle, paddingRight: "32px", opacity: authLoading ? 0.5 : 1 }}
                  onFocus={(e) => (e.currentTarget.style.borderBottomColor = CREAM)}
                  onBlur={(e)  => (e.currentTarget.style.borderBottomColor = DIVIDER)}
                />
                <button type="button" onClick={() => setShowConfirmPassword(v => !v)} disabled={authLoading}
                  style={{ position: "absolute", right: 0, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: MUTED, cursor: "pointer", padding: 0 }}>
                  {showConfirmPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            {/* Error */}
            {(error || authError) && (
              <motion.p
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                style={{ fontSize: "12px", color: ACCENT, borderLeft: `1px solid ${ACCENT}`, paddingLeft: "12px", margin: "-4px 0" }}
              >
                {error || (authError instanceof Error ? authError.message : "An error occurred")}
              </motion.p>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={authLoading}
              className="scana-btn"
              style={{
                border: "none",
                borderRadius: "36px",
                fontWeight: 600,
                fontSize: "14px",
                fontFamily: FONT,
                letterSpacing: "0.04em",
                padding: "14px 24px",
                cursor: authLoading ? "not-allowed" : "pointer",
                opacity: authLoading ? 0.6 : 1,
                transition: "opacity 0.2s ease",
                marginTop: "4px",
              }}
            >
              {authLoading ? "CREATING ACCOUNT…" : "CREATE ACCOUNT →"}
            </button>
          </form>

          {/* Link */}
          <p style={{ fontSize: "12px", color: MUTED, marginTop: "28px", textAlign: "center" }}>
            Already have an account?{" "}
            <Link
              href="/login"
              style={{ color: CREAM, textDecoration: "none", borderBottom: `1px solid ${DIVIDER}` }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLAnchorElement).style.borderBottomColor = CREAM)}
              onMouseLeave={(e) => ((e.currentTarget as HTMLAnchorElement).style.borderBottomColor = DIVIDER)}
            >
              Sign in
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
