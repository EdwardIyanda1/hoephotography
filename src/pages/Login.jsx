import { useEffect, useState } from "react";
import { useNavigate, useSearchParams, useLocation, Link } from "react-router-dom";
import { api } from "../lib/api";
import Icon from "../components/DriveIcon";

const inputClass =
  "min-h-12 w-full border-0 border-b border-[#cdbfa9] bg-transparent px-0 py-2 text-base text-[#241c16] placeholder:text-[#b3a692] transition-colors focus:border-[#b08a4e] focus:outline-none focus-visible:border-[#b08a4e] disabled:text-[#80705d] [&:-webkit-autofill]:shadow-[inset_0_0_0_1000px_#f7f3ec]";
const labelClass = "text-xs font-medium text-[#8c7a63]";
const buttonBase =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-md border px-8 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b08a4e] disabled:cursor-wait disabled:opacity-50";

const blades = [0, 1, 2, 3, 4, 5];

function LensArt() {
  return (
    <svg
      viewBox="0 0 540 680"
      preserveAspectRatio="xMidYMid slice"
      className="h-full w-full"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="540" height="680" fill="#241c16" />

      {/* scattered marks */}
      <g fill="none" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
        <polygon points="400,70 440,92 400,114" stroke="#d4b980" />
        <polygon points="470,150 540,190 470,250" stroke="#d4b980" />
        <polygon points="90,200 40,250 100,290" stroke="#a45c4b" />
        <polygon points="450,330 500,400 430,400" stroke="#f7f3ec" />
        <polygon points="70,420 120,450 70,480" stroke="#6f6152" />
        <polygon points="390,500 450,530 390,560" stroke="#a45c4b" />
        <path d="M60 90 L78 76" stroke="#a45c4b" />
        <path d="M330 60 L342 84" stroke="#b08a4e" />
        <path d="M150 140 L162 164" stroke="#d4b980" />
        <path d="M480 70 L496 54" stroke="#a45c4b" />
        <path d="M90 360 L104 340" stroke="#a45c4b" />
        <path d="M410 440 L422 462" stroke="#b08a4e" />
      </g>

      {/* viewfinder corners */}
      <g fill="none" stroke="#d4b980" strokeWidth="2" strokeLinecap="square" opacity=".7">
        <path d="M28 64 V28 H64" />
        <path d="M476 28 H512 V64" />
        <path d="M28 616 V652 H64" opacity="0" />
        <path d="M512 616 V652 H476" opacity="0" />
      </g>

      {/* light beam under the lens */}
      <path d="M232 430 L186 620 H354 L308 430 Z" fill="#f7f3ec" opacity=".07" />

      {/* lens */}
      <g transform="translate(270 300)">
        <circle r="128" fill="#362a21" stroke="#b08a4e" strokeWidth="3" />
        <circle r="112" fill="none" stroke="#4a392b" strokeWidth="10" />
        <circle r="96" fill="#1b140f" stroke="#d4b980" strokeWidth="1.5" />
        {blades.map((i) => (
          <path
            key={i}
            d="M0 -90 L58 -44 L0 -14 Z"
            transform={`rotate(${i * 60})`}
            fill={i % 2 ? "#4a392b" : "#3d2f24"}
            stroke="#b08a4e"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        ))}
        <circle r="26" fill="#0f0a07" />
        <circle cx="-9" cy="-9" r="7" fill="#d4b980" opacity=".9" />
        <circle cx="8" cy="10" r="3" fill="#f7f3ec" opacity=".6" />
        <circle r="128" fill="none" stroke="#f7f3ec" strokeWidth="1" opacity=".15" />
      </g>

      {/* ground waves */}
      <path
        d="M0 570 C90 530 170 560 250 600 C340 645 430 610 540 545 V680 H0 Z"
        fill="#362a21"
      />
      <path
        d="M0 610 C110 585 190 625 280 640 C380 656 460 625 540 600 V680 H0 Z"
        fill="#4a392b"
        opacity=".7"
      />
    </svg>
  );
}

export default function Login() {
  const [email, setEmail] = useState(""),
    [code, setCode] = useState(""),
    [sent, setSent] = useState(false),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [error, setError] = useState("");
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const register = pathname === "/register";

  useEffect(() => {
    document.title = sent
      ? "Enter your sign-in code | Hoe Studio"
      : register
        ? "Set up your project access | Hoe Studio"
        : "Sign in to your projects | Hoe Studio";
  }, [sent, register]);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setNotice("");
    setError("");
    try {
      if (!sent) {
        const r = await api("/auth/request", {
          method: "POST",
          body: { email },
        });
        setSent(true);
        setNotice(r.message || "");
      } else {
        const user = await api("/auth/verify", {
          method: "POST",
          body: { email, code },
        });
        const next = params.get("next");
        navigate(
          next?.startsWith("/projects/")
            ? next
            : user.studio
              ? "/studio"
              : "/dashboard",
        );
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const heading = sent
    ? "Check your inbox"
    : register
      ? "Set up your project access"
      : "Access your projects";

  return (
    <main className="mx-auto box-border h-[100svh] max-w-[1240px] overflow-y-auto px-4 pb-6 pt-28 font-body text-[#241c16] sm:px-8 lg:overflow-hidden lg:pt-[7.5rem]">
      <div className="grid gap-8 lg:h-full lg:grid-cols-2 lg:gap-16">
        <section
          aria-labelledby="login-heading"
          className="mx-auto flex w-full max-w-lg flex-col justify-center lg:min-h-0"
        >
          <h1
            id="login-heading"
            className="font-display text-4xl leading-[1.1]"
          >
            {heading}
          </h1>
          <p className="mt-3 text-sm leading-6 text-[#66594e]">
            {sent ? (
              <>
                We sent a six-digit code to{" "}
                <strong className="break-all font-medium text-[#241c16]">
                  {email}
                </strong>
                . Enter it below to continue. Each code works once.
              </>
            ) : (
              "Use the email the studio invited or the project owner registered. We email you a code, so there is no password to remember."
            )}
          </p>

          <form onSubmit={submit} className="mt-6 grid gap-5">
            <div className="grid gap-1">
              <label htmlFor="login-email" className={labelClass}>
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={sent}
                className={inputClass}
              />
            </div>

            {sent && (
              <div className="grid gap-1">
                <label htmlFor="login-code" className={labelClass}>
                  Six-digit code
                </label>
                <input
                  id="login-code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  required
                  autoFocus
                  className={`${inputClass} tracking-[.3em]`}
                />
              </div>
            )}

            <div className="flex flex-col items-center gap-2 pt-1">
              <button
                disabled={busy}
                className={`${buttonBase} border-[#241c16] bg-[#241c16] text-[#fbf8f2] shadow-[0_10px_24px_-10px_#241c16] hover:bg-[#46372a]`}
              >
                {busy
                  ? "Please wait…"
                  : sent
                    ? "Verify and continue"
                    : "Send sign-in code"}
              </button>
              {sent && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setSent(false);
                    setCode("");
                    setNotice("");
                    setError("");
                  }}
                  className="min-h-11 px-3 text-sm text-[#7f5c30] underline underline-offset-4 hover:text-[#241c16] focus-visible:outline-2 focus-visible:outline-[#b08a4e] disabled:opacity-50"
                >
                  Use a different email or get a new code
                </button>
              )}
            </div>

            {notice && (
              <p
                role="status"
                className="rounded-md border border-[#cfd8bf] bg-[#eef2e6] p-4 text-sm leading-6 text-[#4a5c36]"
              >
                {notice}
              </p>
            )}
            {error && (
              <p
                role="alert"
                className="rounded-md border border-[#d6aca0] bg-[#f4e6df] p-4 text-sm leading-6 text-[#934c39]"
              >
                {error}
              </p>
            )}
          </form>

          {/* {!sent && (
            <p className="mt-6 flex items-start gap-3 text-sm leading-6 text-[#80705d] [@media(max-height:720px)]:hidden">
              <span className="mt-0.5 shrink-0 text-[#8d6c3d]">
                <Icon name="lock" size={16} />
              </span>
              New customer? Open your studio invitation, verify your email, then
              add the recipients who should see your projects.
            </p>
          )} */}
          <p className="mt-4 text-xs leading-6 text-[#8d7c66]">
            By continuing you agree to our{" "}
            <Link className="underline underline-offset-4" to="/terms">
              Terms and Conditions
            </Link>{" "}
            and{" "}
            <Link className="underline underline-offset-4" to="/privacy">
              Privacy Policy
            </Link>
            .
          </p>
        </section>

        <div className="hidden min-h-0 overflow-hidden rounded-lg lg:block">
          <LensArt />
        </div>
      </div>
    </main>
  );
}