"use client";

import React from "react";
import type {
  ActiveSkeletonConfig,
  PageSkeletonPreset,
  SkeletonColumnVisualKind,
  SkeletonWireframeColumn,
} from "./pageSkeletonPresets";

export interface PageSkeletonDiagramProps {
  preset: PageSkeletonPreset;
  config?: Partial<ActiveSkeletonConfig>;
  active?: boolean;
  compact?: boolean;
}

function renderColumnInner(
  kind: SkeletonColumnVisualKind,
  x: number,
  y: number,
  w: number,
  h: number,
  rows = 3,
  palette: {
    accent: string;
    accentSoft: string;
    card: string;
    line: string;
    muted: string;
    stroke: string;
  },
): React.ReactNode {
  const pad = 4;
  const ix = x + pad;
  const iy = y + pad;
  const iw = Math.max(8, w - pad * 2);
  const ih = Math.max(8, h - pad * 2);

  if (kind === "filters") {
    const groups = [0, 1, 2];
    const groupH = ih / 3;
    return (
      <>
        {groups.map((g) => {
          const gy = iy + g * groupH;
          return (
            <g key={g}>
              <rect
                x={ix}
                y={gy + 1}
                width={iw * 0.65}
                height="2.5"
                rx="1"
                className={palette.line}
              />
              {g === 2 ? (
                <>
                  <rect
                    x={ix}
                    y={gy + 7}
                    width={iw}
                    height="2"
                    rx="1"
                    className={palette.muted}
                  />
                  <rect
                    x={ix}
                    y={gy + 7}
                    width={iw * 0.6}
                    height="2"
                    rx="1"
                    className={palette.accent}
                  />
                  <circle
                    cx={ix + iw * 0.6}
                    cy={gy + 8}
                    r="2"
                    className={palette.accent}
                  />
                </>
              ) : (
                [0, 1].map((cb) => (
                  <g key={cb}>
                    <rect
                      x={ix}
                      y={gy + 6 + cb * 5.5}
                      width="3.5"
                      height="3.5"
                      rx="0.8"
                      className={
                        g === 0 && cb === 0 ? palette.accent : palette.muted
                      }
                    />
                    <rect
                      x={ix + 5.5}
                      y={gy + 6.7 + cb * 5.5}
                      width={Math.max(4, iw - 7)}
                      height="2.2"
                      rx="0.8"
                      className={palette.muted}
                    />
                  </g>
                ))
              )}
            </g>
          );
        })}
      </>
    );
  }

  if (kind === "category-tree") {
    const count = 6;
    const step = ih / count;
    return (
      <>
        {Array.from({ length: count }).map((_, idx) => (
          <g key={idx}>
            <rect
              x={ix}
              y={iy + idx * step + 1}
              width="3"
              height="3"
              rx="1"
              className={idx === 0 ? palette.accent : palette.muted}
            />
            <rect
              x={ix + 5}
              y={iy + idx * step + 1.2}
              width={Math.max(4, iw * (idx % 2 === 0 ? 0.72 : 0.56))}
              height="2.4"
              rx="1"
              className={idx === 0 ? palette.accent : palette.line}
            />
          </g>
        ))}
      </>
    );
  }

  if (kind === "product-grid") {
    const cols = iw > 95 ? 4 : iw > 62 ? 3 : 2;
    const rCount = Math.min(3, Math.max(2, rows));
    const gap = 3;
    const cw = (iw - gap * (cols - 1)) / cols;
    const ch = (ih - gap * (rCount - 1)) / rCount;
    return (
      <>
        {Array.from({ length: rCount }).map((_, r) =>
          Array.from({ length: cols }).map((__, c) => {
            const cx = ix + c * (cw + gap);
            const cy = iy + r * (ch + gap);
            return (
              <g key={`${r}-${c}`}>
                <rect
                  x={cx}
                  y={cy}
                  width={cw}
                  height={ch}
                  rx="2"
                  className={`${palette.card} ${palette.stroke}`}
                  strokeWidth="0.6"
                />
                <rect
                  x={cx + 2}
                  y={cy + 2}
                  width={Math.max(2, cw - 4)}
                  height={Math.max(3, ch * 0.48)}
                  rx="1.2"
                  className={palette.accentSoft}
                />
                <rect
                  x={cx + 2}
                  y={cy + ch * 0.6}
                  width={Math.max(2, cw * 0.68)}
                  height="2"
                  rx="0.8"
                  className={palette.line}
                />
                <rect
                  x={cx + 2}
                  y={cy + ch * 0.77}
                  width={Math.max(2, cw * 0.42)}
                  height="2.2"
                  rx="0.8"
                  className={palette.accent}
                />
              </g>
            );
          }),
        )}
      </>
    );
  }

  if (kind === "product-list" || kind === "cart-items") {
    const rCount = Math.min(4, Math.max(3, rows));
    const gap = 3;
    const rh = (ih - gap * (rCount - 1)) / rCount;
    return (
      <>
        {Array.from({ length: rCount }).map((_, r) => {
          const ry = iy + r * (rh + gap);
          return (
            <g key={r}>
              <rect
                x={ix}
                y={ry}
                width={iw}
                height={rh}
                rx="2"
                className={`${palette.card} ${palette.stroke}`}
                strokeWidth="0.6"
              />
              <rect
                x={ix + 2.5}
                y={ry + 2.5}
                width={Math.min(16, Math.max(6, rh - 5))}
                height={Math.max(4, rh - 5)}
                rx="1.5"
                className={palette.accentSoft}
              />
              <rect
                x={ix + Math.min(20, rh) + 2}
                y={ry + 3}
                width={Math.max(6, iw * 0.42)}
                height="2.5"
                rx="1"
                className={palette.line}
              />
              <rect
                x={ix + Math.min(20, rh) + 2}
                y={ry + 7.5}
                width={Math.max(4, iw * 0.28)}
                height="2"
                rx="0.8"
                className={palette.muted}
              />
              <rect
                x={ix + iw - 14}
                y={ry + Math.max(2, (rh - 5) / 2)}
                width="11"
                height="5"
                rx="1.5"
                className={palette.accent}
              />
            </g>
          );
        })}
      </>
    );
  }

  if (kind === "gallery") {
    const mainH = ih * 0.72;
    const thumbY = iy + mainH + 3;
    const thumbH = Math.max(4, ih - mainH - 3);
    const thumbW = (iw - 9) / 4;
    return (
      <>
        <rect
          x={ix}
          y={iy}
          width={iw}
          height={mainH}
          rx="2.5"
          className={palette.accentSoft}
        />
        {[0, 1, 2, 3].map((i) => (
          <rect
            key={i}
            x={ix + i * (thumbW + 3)}
            y={thumbY}
            width={thumbW}
            height={thumbH}
            rx="1.5"
            className={i === 0 ? palette.accent : palette.muted}
          />
        ))}
      </>
    );
  }

  if (kind === "buybox" || kind === "summary" || kind === "mini-cart") {
    return (
      <>
        <rect
          x={ix}
          y={iy}
          width={iw * 0.75}
          height="3.5"
          rx="1"
          className={palette.line}
        />
        <rect
          x={ix}
          y={iy + 6}
          width={iw * 0.45}
          height="5"
          rx="1.5"
          className={palette.accent}
        />
        <rect
          x={ix}
          y={iy + 14}
          width={iw * 0.88}
          height="2.5"
          rx="1"
          className={palette.muted}
        />
        <rect
          x={ix}
          y={iy + 19}
          width={iw * 0.7}
          height="2.5"
          rx="1"
          className={palette.muted}
        />
        <rect
          x={ix}
          y={iy + 25}
          width={iw * 0.25}
          height="5"
          rx="1.5"
          className={palette.card}
        />
        <rect
          x={ix + iw * 0.29}
          y={iy + 25}
          width={iw * 0.25}
          height="5"
          rx="1.5"
          className={palette.accentSoft}
        />
        <rect
          x={ix}
          y={Math.max(iy + 33, iy + ih - 9)}
          width={iw}
          height="8"
          rx="2"
          className={palette.accent}
        />
      </>
    );
  }

  if (kind === "checkout-form") {
    return (
      <>
        <rect
          x={ix}
          y={iy}
          width={iw * 0.55}
          height="3.5"
          rx="1"
          className={palette.line}
        />
        <rect
          x={ix}
          y={iy + 7}
          width={(iw - 3) / 2}
          height="7"
          rx="1.5"
          className={palette.card}
        />
        <rect
          x={ix + (iw - 3) / 2 + 3}
          y={iy + 7}
          width={(iw - 3) / 2}
          height="7"
          rx="1.5"
          className={palette.card}
        />
        <rect
          x={ix}
          y={iy + 17}
          width={iw}
          height="7"
          rx="1.5"
          className={palette.card}
        />
        <rect
          x={ix}
          y={iy + 27}
          width={iw}
          height="9"
          rx="1.5"
          className={palette.accentSoft}
        />
        <rect
          x={ix}
          y={Math.max(iy + 39, iy + ih - 8)}
          width={iw * 0.5}
          height="7"
          rx="2"
          className={palette.accent}
        />
      </>
    );
  }

  if (kind === "hero-bento") {
    const leftW = iw * 0.62;
    const rightW = iw - leftW - 3;
    const topH = ih * 0.52;
    const botY = iy + topH + 3;
    const botH = Math.max(6, ih - topH - 3);
    const tileW = (iw - 6) / 3;
    return (
      <>
        <rect
          x={ix}
          y={iy}
          width={leftW}
          height={topH}
          rx="2.5"
          className={palette.accentSoft}
        />
        <rect
          x={ix + leftW + 3}
          y={iy}
          width={rightW}
          height={topH * 0.46}
          rx="2"
          className={palette.card}
        />
        <rect
          x={ix + leftW + 3}
          y={iy + topH * 0.54}
          width={rightW}
          height={topH * 0.46}
          rx="2"
          className={palette.accent}
        />
        {[0, 1, 2].map((i) => (
          <rect
            key={i}
            x={ix + i * (tileW + 3)}
            y={botY}
            width={tileW}
            height={botH}
            rx="2"
            className={palette.card}
          />
        ))}
      </>
    );
  }

  if (kind === "preview-pane") {
    return (
      <>
        <rect
          x={ix}
          y={iy}
          width={iw}
          height={ih * 0.5}
          rx="2.5"
          className={palette.accentSoft}
        />
        <rect
          x={ix}
          y={iy + ih * 0.56}
          width={iw * 0.7}
          height="3.5"
          rx="1"
          className={palette.line}
        />
        <rect
          x={ix}
          y={iy + ih * 0.67}
          width={iw * 0.9}
          height="2.5"
          rx="1"
          className={palette.muted}
        />
        <rect
          x={ix}
          y={Math.max(iy + ih * 0.76, iy + ih - 8)}
          width={iw * 0.55}
          height="7"
          rx="2"
          className={palette.accent}
        />
      </>
    );
  }

  if (kind === "toc") {
    return (
      <>
        <rect
          x={ix}
          y={iy}
          width={iw * 0.65}
          height="2.5"
          rx="1"
          className={palette.accent}
        />
        {[0, 1, 2, 3].map((idx) => (
          <rect
            key={idx}
            x={ix + (idx > 0 ? 3 : 0)}
            y={iy + 6 + idx * 6.5}
            width={Math.max(4, iw * (idx === 0 ? 0.85 : 0.68))}
            height="2.2"
            rx="0.8"
            className={idx === 0 ? palette.accent : palette.muted}
          />
        ))}
      </>
    );
  }

  // prose
  return (
    <>
      <rect
        x={ix}
        y={iy}
        width={iw * 0.68}
        height="4"
        rx="1.2"
        className={palette.line}
      />
      <rect
        x={ix}
        y={iy + 7}
        width={iw}
        height="7"
        rx="1.5"
        className={palette.accentSoft}
      />
      <rect
        x={ix}
        y={iy + 17}
        width={iw * 0.92}
        height="2.5"
        rx="1"
        className={palette.muted}
      />
      <rect
        x={ix}
        y={iy + 22}
        width={iw * 0.85}
        height="2.5"
        rx="1"
        className={palette.muted}
      />
      <rect
        x={ix}
        y={iy + 27}
        width={iw * 0.78}
        height="2.5"
        rx="1"
        className={palette.muted}
      />
    </>
  );
}

function resolveVisualColumnWidths(
  columns: SkeletonWireframeColumn[],
  config?: Partial<ActiveSkeletonConfig>,
): number[] {
  if (columns.length === 1) return [100];

  const customWidthPx = config?.sidebarWidthPx;
  if (
    customWidthPx &&
    columns.some(
      (c) =>
        (c.role === "sidebar-left" || c.role === "sidebar-right") &&
        c.widthPct < 35,
    )
  ) {
    const sidebarPct = Math.max(
      14,
      Math.min(34, Math.round((customWidthPx / 1280) * 100)),
    );
    const smallSidebarsCount = columns.filter(
      (c) =>
        (c.role === "sidebar-left" || c.role === "sidebar-right") &&
        c.widthPct < 35,
    ).length;
    const remaining = Math.max(30, 100 - smallSidebarsCount * sidebarPct);
    const nonSmallSum = columns
      .filter(
        (c) =>
          !(
            (c.role === "sidebar-left" || c.role === "sidebar-right") &&
            c.widthPct < 35
          ),
      )
      .reduce((acc, c) => acc + c.widthPct, 0);

    return columns.map((c) => {
      if (
        (c.role === "sidebar-left" || c.role === "sidebar-right") &&
        c.widthPct < 35
      ) {
        return sidebarPct;
      }
      return nonSmallSum > 0
        ? (c.widthPct / nonSmallSum) * remaining
        : remaining;
    });
  }

  const sum = columns.reduce((acc, c) => acc + c.widthPct, 0) || 100;
  return columns.map((c) => (c.widthPct / sum) * 100);
}

export function PageSkeletonDiagram({
  preset,
  config,
  active = false,
  compact = false,
}: PageSkeletonDiagramProps) {
  const wf = preset.wireframe;
  const showAnnouncement =
    config?.includeAnnouncementBar ?? Boolean(wf.hasAnnouncementBar);
  const showHero = Boolean(wf.hasHeroBand);
  const showToolbar = config?.includeTopToolbar ?? Boolean(wf.hasTopToolbar);
  const showBelowFold = config?.includeBelowFold ?? Boolean(wf.hasBelowFold);

  const palette = {
    accent: active ? "fill-indigo-400" : "fill-indigo-400/80",
    accentSoft: active ? "fill-indigo-500/30" : "fill-indigo-500/20",
    shell: "fill-zinc-900/90",
    card: "fill-zinc-800/85",
    muted: "fill-zinc-700/80",
    line: "fill-zinc-500/85",
    stroke: active ? "stroke-indigo-400/65" : "stroke-zinc-700/80",
  };

  const W = 180;
  const padX = 8;
  const innerW = W - padX * 2;
  let cursorY = 5;

  const annH = showAnnouncement ? 5 : 0;
  const annY = cursorY;
  if (showAnnouncement) cursorY += annH + 2.5;

  const headerH = wf.hasHeader ? 9 : 0;
  const headerY = cursorY;
  if (wf.hasHeader) cursorY += headerH + 3;

  const heroH = showHero ? 16 : 0;
  const heroY = cursorY;
  if (showHero) cursorY += heroH + 3;

  const toolbarH = showToolbar ? 7 : 0;
  const toolbarY = cursorY;
  if (showToolbar) cursorY += toolbarH + 3;

  const footerH = wf.hasFooter ? 8 : 0;
  const belowH = showBelowFold ? 11 : 0;
  const bottomReserved =
    (wf.hasFooter ? footerH + 3 : 0) + (showBelowFold ? belowH + 3 : 0) + 4;
  const bodyH = Math.max(36, 114 - cursorY - bottomReserved);
  const bodyY = cursorY;
  cursorY += bodyH + 3;

  const belowY = cursorY;
  if (showBelowFold) cursorY += belowH + 3;

  const footerY = cursorY;

  const colWidthsPct = resolveVisualColumnWidths(wf.columns, config);
  const colGap = 3.5;
  const usableColW = innerW - colGap * Math.max(0, wf.columns.length - 1);

  let colX = padX;

  return (
    <svg
      viewBox="0 0 180 116"
      aria-hidden="true"
        className={
        compact
          ? "w-40 h-28 shrink-0 rounded-md bg-zinc-950 border border-zinc-800"
          : "w-full aspect-[180/116] min-h-[224px] rounded-lg bg-zinc-950/95 border border-zinc-800/80"
      }
    >
      {showAnnouncement && (
        <rect
          x={padX}
          y={annY}
          width={innerW}
          height={annH}
          rx="1.5"
          className={palette.accent}
        />
      )}

      {wf.hasHeader && (
        <g>
          <rect
            x={padX}
            y={headerY}
            width={innerW}
            height={headerH}
            rx="2"
            className={`${palette.shell} ${palette.stroke}`}
            strokeWidth="0.7"
          />
          <rect
            x={padX + 4}
            y={headerY + 2.5}
            width="14"
            height="4"
            rx="1"
            className={palette.accent}
          />
          <rect
            x={padX + 34}
            y={headerY + 3.2}
            width="42"
            height="2.5"
            rx="1"
            className={palette.muted}
          />
          <rect
            x={padX + innerW - 18}
            y={headerY + 2.5}
            width="14"
            height="4"
            rx="1.2"
            className={palette.accentSoft}
          />
        </g>
      )}

      {showHero && (
        <g>
          <rect
            x={padX}
            y={heroY}
            width={innerW}
            height={heroH}
            rx="2.5"
            className={`${palette.accentSoft} ${palette.stroke}`}
            strokeWidth="0.7"
          />
          <rect
            x={padX + 8}
            y={heroY + 4}
            width="58"
            height="3.5"
            rx="1"
            className={palette.line}
          />
          <rect
            x={padX + 8}
            y={heroY + 9.5}
            width="24"
            height="3.5"
            rx="1"
            className={palette.accent}
          />
        </g>
      )}

      {showToolbar && (
        <g>
          <rect
            x={padX}
            y={toolbarY}
            width={innerW}
            height={toolbarH}
            rx="1.8"
            className={`${palette.shell} ${palette.stroke}`}
            strokeWidth="0.6"
          />
          <rect
            x={padX + 3}
            y={toolbarY + 2}
            width="22"
            height="3"
            rx="1"
            className={palette.accentSoft}
          />
          <rect
            x={padX + 28}
            y={toolbarY + 2}
            width="18"
            height="3"
            rx="1"
            className={palette.muted}
          />
          <rect
            x={padX + innerW - 24}
            y={toolbarY + 2}
            width="21"
            height="3"
            rx="1"
            className={palette.muted}
          />
        </g>
      )}

      {wf.columns.map((col, idx) => {
        const w = (colWidthsPct[idx] / 100) * usableColW;
        const x = colX;
        colX += w + colGap;
        const isSticky =
          col.sticky &&
          (config?.stickySidebar === undefined ? true : config.stickySidebar);
        const isSidebar = col.role !== "main";

        return (
          <g key={col.id}>
            <rect
              x={x}
              y={bodyY}
              width={w}
              height={bodyH}
              rx="2.5"
              className={`${isSidebar ? palette.shell : palette.shell} ${
                isSticky ? "stroke-indigo-400/75" : palette.stroke
              }`}
              strokeWidth={isSticky ? "0.9" : "0.7"}
              strokeDasharray={isSticky ? "2.2 1.4" : undefined}
            />
            {renderColumnInner(
              col.visualKind,
              x,
              bodyY,
              w,
              bodyH,
              col.rows,
              palette,
            )}
            {isSticky && (
              <circle
                cx={x + w - 4}
                cy={bodyY + 4}
                r="1.8"
                className="fill-indigo-400"
              />
            )}
          </g>
        );
      })}

      {showBelowFold && (
        <g>
          <rect
            x={padX}
            y={belowY}
            width={innerW}
            height={belowH}
            rx="2"
            className={`${palette.shell} ${palette.stroke}`}
            strokeWidth="0.6"
          />
          {[0, 1, 2, 3].map((i) => {
            const tileW = (innerW - 14) / 4;
            return (
              <rect
                key={i}
                x={padX + 4 + i * (tileW + 2)}
                y={belowY + 2.5}
                width={tileW}
                height={belowH - 5}
                rx="1.2"
                className={palette.card}
              />
            );
          })}
        </g>
      )}

      {wf.hasFooter && (
        <rect
          x={padX}
          y={footerY}
          width={innerW}
          height={footerH}
          rx="2"
          className={`${palette.shell} ${palette.stroke}`}
          strokeWidth="0.7"
        />
      )}
    </svg>
  );
}