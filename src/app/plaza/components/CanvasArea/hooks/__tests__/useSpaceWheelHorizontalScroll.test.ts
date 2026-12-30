import { describe, expect, it } from "vitest";
import {
  computeHorizontalWheelDelta,
  computeNextScrollLeft,
  isEditableElementLike,
  isInsideDialogLike,
  isInteractiveControlLike,
  isSpaceKeyEvent,
} from "../useSpaceWheelHorizontalScroll";

describe("useSpaceWheelHorizontalScroll helpers", () => {
  it("detects Space key events by code or key", () => {
    expect(isSpaceKeyEvent({ code: "Space", key: " " })).toBe(true);
    expect(isSpaceKeyEvent({ code: "Space" })).toBe(true);
    expect(isSpaceKeyEvent({ key: " " })).toBe(true);
    expect(isSpaceKeyEvent({ code: "Enter", key: "Enter" })).toBe(false);
    expect(isSpaceKeyEvent({ code: "Escape", key: "Escape" })).toBe(false);
  });

  it("identifies editable targets so typing spaces is never intercepted", () => {
    expect(isEditableElementLike({ tagName: "INPUT" })).toBe(true);
    expect(isEditableElementLike({ tagName: "textarea" })).toBe(true);
    expect(isEditableElementLike({ tagName: "SELECT" })).toBe(true);
    expect(
      isEditableElementLike({ tagName: "DIV", isContentEditable: true }),
    ).toBe(true);
    expect(
      isEditableElementLike({
        tagName: "DIV",
        closest: (sel) => (sel.includes(".monaco-editor") ? {} : null),
      }),
    ).toBe(true);
    expect(
      isEditableElementLike({
        tagName: "DIV",
        isContentEditable: false,
        closest: () => null,
      }),
    ).toBe(false);
    expect(isEditableElementLike(null)).toBe(false);
  });

  it("identifies interactive controls and dialog containers", () => {
    expect(isInteractiveControlLike({ tagName: "BUTTON" })).toBe(true);
    expect(isInteractiveControlLike({ tagName: "A" })).toBe(true);
    expect(
      isInteractiveControlLike({
        tagName: "SPAN",
        closest: (sel) => (sel.includes("button") ? {} : null),
      }),
    ).toBe(true);
    expect(
      isInteractiveControlLike({ tagName: "DIV", closest: () => null }),
    ).toBe(false);

    expect(
      isInsideDialogLike({
        tagName: "DIV",
        closest: (sel) => (sel.includes("[role='dialog']") ? {} : null),
      }),
    ).toBe(true);
    expect(
      isInsideDialogLike({ tagName: "DIV", closest: () => null }),
    ).toBe(false);
  });

  it("computes horizontal wheel deltas across deltaModes and axes", () => {
    expect(
      computeHorizontalWheelDelta({
        deltaX: 0,
        deltaY: 100,
        deltaMode: 0,
        clientWidth: 800,
      }),
    ).toBe(150);

    expect(
      computeHorizontalWheelDelta({
        deltaX: 0,
        deltaY: -100,
        deltaMode: 0,
        clientWidth: 800,
      }),
    ).toBe(-150);

    expect(
      computeHorizontalWheelDelta({
        deltaX: -60,
        deltaY: 10,
        deltaMode: 0,
        clientWidth: 800,
      }),
    ).toBe(-90);

    expect(
      computeHorizontalWheelDelta({
        deltaX: 0,
        deltaY: 3,
        deltaMode: 1,
        clientWidth: 800,
      }),
    ).toBe(72);

    expect(
      computeHorizontalWheelDelta({
        deltaX: 0,
        deltaY: 1,
        deltaMode: 2,
        clientWidth: 1000,
      }),
    ).toBe(850);

    expect(
      computeHorizontalWheelDelta({
        deltaX: 0,
        deltaY: 0,
        deltaMode: 0,
        clientWidth: 800,
      }),
    ).toBe(0);
  });

  it("clamps next scrollLeft cleanly within scrollable bounds", () => {
    expect(computeNextScrollLeft(0, 2000, 800, 150)).toBe(150);
    expect(computeNextScrollLeft(1150, 2000, 800, 150)).toBe(1200);
    expect(computeNextScrollLeft(50, 2000, 800, -150)).toBe(0);
    expect(computeNextScrollLeft(0, 800, 800, 150)).toBe(0);
    expect(computeNextScrollLeft(0, 600, 800, 150)).toBe(0);
  });
});
