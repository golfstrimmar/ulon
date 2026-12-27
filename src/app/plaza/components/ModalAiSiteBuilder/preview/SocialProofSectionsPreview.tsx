"use client";
import React from "react";
import { Btn, Card, Heading, SplitWrap, type SectionPreviewRenderProps } from "./previewPrimitives";

export function SocialProofSectionsPreview({
  block,
  theme,
  isMobile,
  activeSlide,
  setActiveSlide,
  openFaq,
  setOpenFaq,
  interactive,
  pillBox,
  inputBox,
}: SectionPreviewRenderProps): React.ReactNode {
  const layout = block.layoutVariant ?? "auto";
  const mode = block.displayMode ?? "default";
  const stack = isMobile || layout === "alternating" || layout === "sticky-sidebar";
  if (block.type === "testimonials") {
    const rev = [
      [
        "We fixed a 22% onboarding drop-off on day one.",
        "Elena R.",
        "VP Product",
      ],
      ["Our designers and engineers open it daily.", "Marcus V.", "Founder"],
      ["Replaced three separate reporting scripts.", "Sarah C.", "Growth Lead"],
    ];
    if (mode === "center-slider") {
      return (
        <div className="px-7 py-7 space-y-5">
          <Heading
            theme={theme}
            eyebrow="Spotlight Slider"
            title="Trusted by teams"
            subtitle="Center-scaled active review."
          />
          <div
            className={`grid gap-3 items-center ${isMobile ? "grid-cols-1" : "grid-cols-12"}`}
          >
            {!isMobile && (
              <Card
                theme={theme}
                className="col-span-3 p-3.5 opacity-60 scale-95"
              >
                <div className="text-[11px] text-amber-400">★★★★★</div>
                <p className="text-[11px] mt-1">{rev[0][0]}</p>
              </Card>
            )}
            <Card
              theme={theme}
              active
              className={`${isMobile ? "" : "col-span-6"} p-5 space-y-2`}
            >
              <div className="text-[13px] text-amber-400">★★★★★</div>
              <p className="text-[14px] font-medium">
                &ldquo;{rev[1][0]}&rdquo;
              </p>
              <div className="text-[12px] font-bold">
                {rev[1][1]} · {rev[1][2]}
              </div>
            </Card>
            {!isMobile && (
              <Card
                theme={theme}
                className="col-span-3 p-3.5 opacity-60 scale-95"
              >
                <div className="text-[11px] text-amber-400">★★★★★</div>
                <p className="text-[11px] mt-1">{rev[2][0]}</p>
              </Card>
            )}
          </div>
        </div>
      );
    }
    if (mode === "carousel") {
      return (
        <div className="px-7 py-7 grid gap-6 items-center grid-cols-12">
          <div className={isMobile ? "col-span-12" : "col-span-4"}>
            <Heading
              theme={theme}
              eyebrow="Carousel"
              title="Customer Stories"
              subtitle="Split intro + reviews."
              align="left"
            />
          </div>
          <div
            className={`${isMobile ? "col-span-12 grid-cols-1" : "col-span-8 grid-cols-2"} grid gap-3`}
          >
            {rev.slice(0, 2).map(([q, a]) => (
              <Card key={a} theme={theme} className="p-4 space-y-2">
                <div className="text-[12px] text-amber-400">★★★★★</div>
                <p className="text-[12px]">&ldquo;{q}&rdquo;</p>
                <div className="text-[12px] font-bold">{a}</div>
              </Card>
            ))}
          </div>
        </div>
      );
    }
    return (
      <div className="px-7 py-7">
        <SplitWrap
          theme={theme}
          layout={mode === "slider" ? "centered" : layout}
          isMobile={isMobile}
          eyebrow={mode === "slider" ? "Reviews Slider" : "Testimonials"}
          title="What customers say"
          subtitle="Verified production feedback."
        >
          <div
            className={`grid gap-3.5 ${stack ? "grid-cols-1" : "grid-cols-3"}`}
          >
            {rev.map(([q, a, r]) => (
              <Card key={a} theme={theme} className="p-4 space-y-2">
                <div className="text-[12px] text-amber-400">★★★★★</div>
                <p className="text-[12px]">&ldquo;{q}&rdquo;</p>
                <div className="text-[12px] font-bold">
                  {a} ·{" "}
                  <span
                    className="font-normal"
                    style={{ color: theme.colors.textMuted }}
                  >
                    {r}
                  </span>
                </div>
              </Card>
            ))}
          </div>
        </SplitWrap>
      </div>
    );
  }

  if (block.type === "team") {
    return (
      <div className="px-7 py-7">
        <SplitWrap
          theme={theme}
          layout={layout}
          isMobile={isMobile}
          eyebrow="Our Team"
          title="Meet the experts"
          subtitle="Engineers and designers from top SaaS teams."
        >
          <div
            className={`grid gap-3.5 ${stack ? "grid-cols-1" : "grid-cols-3"}`}
          >
            {[
              ["Alex Mercer", "Architect"],
              ["Hannah Klein", "Design Lead"],
              ["David Park", "ML Lead"],
            ].map(([n, r]) => (
              <Card
                key={n}
                theme={theme}
                className={`p-3.5 ${layout === "alternating" ? "flex items-center gap-3" : "space-y-2"}`}
              >
                <div
                  className={
                    layout === "alternating"
                      ? "h-12 w-12 flex items-center justify-center shrink-0"
                      : "h-20 flex items-center justify-center"
                  }
                  style={pillBox}
                >
                  👤
                </div>
                <div>
                  <div className="text-[14px] font-bold">{n}</div>
                  <div
                    className="text-[11px]"
                    style={{ color: theme.colors.primary }}
                  >
                    {r}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </SplitWrap>
      </div>
    );
  }

  if (block.type === "faq") {
    const faqs = [
      ["How fast is setup?", "Under 5 minutes with our snippet."],
      ["Can we cancel anytime?", "Yes, month-to-month billing."],
      [
        "Is it GDPR compliant?",
        "100% EU-hosted with zero third-party cookies.",
      ],
    ];
    return (
      <div className="px-7 py-7">
        <SplitWrap
          theme={theme}
          layout={layout}
          isMobile={isMobile}
          eyebrow={
            mode === "tab-hover"
              ? "Hover Reveal"
              : mode === "tab-uno"
                ? "Single Tabs"
                : "Accordion"
          }
          title="FAQ"
          subtitle="Common questions answered."
        >
          <div className="space-y-2.5">
            {faqs.map(([q, a], i) => {
              const open = openFaq % 3 === i;
              return (
                <Card key={q} theme={theme} active={open} className="p-3.5">
                  <button
                    type="button"
                    disabled={!interactive}
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenFaq(i);
                    }}
                    className="w-full flex justify-between text-left text-[13px] font-bold cursor-pointer"
                  >
                    <span>{q}</span>
                    <span style={{ color: theme.colors.primary }}>
                      {mode === "tab-hover"
                        ? open
                          ? "Hover ✓"
                          : "Hover"
                        : open
                          ? "−"
                          : "+"}
                    </span>
                  </button>
                  {open && (
                    <p
                      className="mt-2 text-[12px]"
                      style={{ color: theme.colors.textMuted }}
                    >
                      {a}
                    </p>
                  )}
                </Card>
              );
            })}
          </div>
        </SplitWrap>
      </div>
    );
  }

  if (block.type === "lead-magnet") {
    return (
      <div className="px-7 py-7 space-y-5">
        <Heading
          theme={theme}
          eyebrow="Free Playbook"
          title="Download our 2026 Blueprint"
          subtitle="28 pages of real teardowns and checklists."
        />
        <Card
          theme={theme}
          active
          className={`p-5 grid gap-5 items-center ${isMobile ? "grid-cols-1" : "grid-cols-12"}`}
        >
          <div
            className={`${isMobile ? "" : "col-span-6"} p-4 space-y-2`}
            style={pillBox}
          >
            <span
              className="text-[10px] font-mono font-bold"
              style={{ color: theme.colors.primary }}
            >
              PDF · 28 PAGES
            </span>
            <div className="text-[15px] font-bold">
              Modern Conversion Architecture
            </div>
            <div
              className="text-[11px]"
              style={{ color: theme.colors.textMuted }}
            >
              ✓ 12 page teardowns · ✓ Launch checklist
            </div>
          </div>
          <div className={`${isMobile ? "" : "col-span-6"} space-y-2.5`}>
            <div className="px-3 py-2 text-[11px]" style={inputBox}>
              Work email...
            </div>
            <Btn theme={theme} label="Download Free PDF" small />
          </div>
        </Card>
      </div>
    );
  }

  if (block.type === "countdown") {
    const isCard = mode === "countdown-card";
    return (
      <div className="px-7 py-7">
        <Card
          theme={theme}
          active
          className={`p-6 flex ${
            isCard
              ? "flex-col items-center text-center gap-4 max-w-[540px] mx-auto"
              : "flex-wrap items-center justify-between gap-4"
          }`}
        >
          <div>
            <div
              className="text-[11px] font-mono font-bold"
              style={{ color: theme.colors.primary }}
            >
              Registration closes in:
            </div>
            <div className="text-[16px] font-bold mt-0.5">
              Early-access cohort window
            </div>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[
              ["05", "Days"],
              ["14", "Hrs"],
              ["38", "Min"],
              ["52", "Sec"],
            ].map(([n, u]) => (
              <div key={u} className="px-3 py-2 text-center" style={pillBox}>
                <div
                  className="text-[18px] font-extrabold font-mono tabular-nums"
                  style={{ color: theme.colors.primary }}
                >
                  {n}
                </div>
                <div
                  className="text-[9px] uppercase font-mono"
                  style={{ color: theme.colors.textMuted }}
                >
                  {u}
                </div>
              </div>
            ))}
          </div>
          <Btn theme={theme} label="Reserve Access" small />
        </Card>
      </div>
    );
  }

  if (block.type === "cta") {
    return (
      <div className="px-7 py-7">
        <Card theme={theme} active className="p-7 text-center space-y-4">
          <h4
            className="text-[25px] font-bold"
            style={{ fontFamily: theme.typography.fontDisplay }}
          >
            Ready to launch faster?
          </h4>
          <p className="text-[13px]" style={{ color: theme.colors.textMuted }}>
            Start your 14-day free trial or schedule a demo.
          </p>
          <div className="flex justify-center gap-3">
            <Btn
              theme={theme}
              label={
                mode === "modal-cta" ? "Open Booking Modal" : "Start Free Trial"
              }
            />
            {mode !== "modal-cta" && (
              <Btn theme={theme} label="Talk to Sales" secondary />
            )}
          </div>
          {mode === "modal-cta" && (
            <div
              className="mx-auto max-w-[260px] p-2.5 text-[11px]"
              style={{
                ...inputBox,
                borderStyle: "dashed",
                borderColor: theme.colors.primary,
              }}
            >
              Popup Modal Attached ✕
            </div>
          )}
        </Card>
      </div>
    );
  }

  // contact
  const form = (
    <Card theme={theme} active className="p-5 space-y-3">
      <div className="grid grid-cols-2 gap-2.5">
        <div className="px-3 py-2 text-[11px]" style={inputBox}>
          Full Name
        </div>
        <div className="px-3 py-2 text-[11px]" style={inputBox}>
          Work Email
        </div>
      </div>
      {mode === "request-card" && (
        <div className="px-3 py-2 text-[11px]" style={inputBox}>
          Phone Number
        </div>
      )}
      <div className="px-3 py-2 h-14 text-[11px]" style={inputBox}>
        Message...
      </div>
      <Btn theme={theme} label="Send Request" />
    </Card>
  );
  if (mode === "split-contacts") {
    return (
      <div className="px-7 py-7 grid gap-6 items-start grid-cols-12">
        <div className={`${isMobile ? "col-span-12" : "col-span-5"} space-y-3`}>
          <Heading
            theme={theme}
            eyebrow="Direct Contacts"
            title="Get in touch"
            subtitle="Reply within 2 hours."
            align="left"
          />
          <Card theme={theme} className="p-4 space-y-1.5 text-[12px]">
            <div>📞 +1 415 555-0192</div>
            <div>✉️ hello@pulse.io</div>
            <div>📍 San Francisco</div>
          </Card>
        </div>
        <div className={isMobile ? "col-span-12" : "col-span-7"}>{form}</div>
      </div>
    );
  }
  if (mode === "contact-form") {
    return (
      <div className="px-7 py-7 max-w-[640px] mx-auto space-y-5">
        <Heading
          theme={theme}
          eyebrow="Contact Form"
          title="Start a conversation"
          subtitle="We reply within 2 hours."
        />
        {form}
      </div>
    );
  }
  return (
    <div className="px-7 py-7">
      <SplitWrap
        theme={theme}
        layout={layout}
        isMobile={isMobile}
        eyebrow={mode === "request-card" ? "Request Card" : "Contact"}
        title="Book a consultation"
        subtitle="Get a tailored roadmap."
        showCta={false}
      >
        {form}
      </SplitWrap>
    </div>
  );
}
