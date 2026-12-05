import { describe, expect, it } from "vite-plus/test";

import {
  FRAME_SPECS,
  buildFramePaths,
  computeFrameGeometry,
  frameSpecFor,
} from "./paneFrameGeometry";

describe("paneFrame geometry", () => {
  it("covers the 1px tab-bar rule and 1px neighbor seams with exact headerBottom tracking", () => {
    const topLeft = computeFrameGeometry({
      cellLeft: 0,
      cellTop: 0,
      cellWidth: 552,
      cellHeight: 416,
      gridWidth: 1104,
      gridHeight: 832,
      headerHeight: 28,
      nativeWindowControls: true,
      sidebarCollapsed: false,
      expandOuterLeft: false,
      neighbors: [
        { direction: "right", mid: 208, hue: 2 },
        { direction: "down", mid: 276, hue: 1 },
      ],
    });
    expect(topLeft).toMatchObject({
      left: 0,
      top: -1,
      width: 553,
      height: 418,
      headerTop: 1,
      headerBottom: 29,
      radiusBR: 0,
      radiusBL: 0,
    });
    expect(topLeft.edges.right).toEqual({ direction: "right", pos: 209, hue: 2 });
    expect(topLeft.edges.down).toEqual({ direction: "down", pos: 276, hue: 1 });

    const bottomRight = computeFrameGeometry({
      cellLeft: 552,
      cellTop: 416,
      cellWidth: 552,
      cellHeight: 416,
      gridWidth: 1104,
      gridHeight: 832,
      headerHeight: 28,
      nativeWindowControls: true,
      sidebarCollapsed: false,
      expandOuterLeft: false,
      neighbors: [
        { direction: "left", mid: 624, hue: 1 },
        { direction: "up", mid: 828, hue: 2 },
      ],
    });
    expect(bottomRight).toMatchObject({
      left: 552,
      top: 416,
      width: 552,
      height: 416,
      headerTop: 0,
      headerBottom: 28,
      radiusBR: 16,
      radiusBL: 0,
    });
    expect(bottomRight.edges.left).toEqual({ direction: "left", pos: 208, hue: 1 });
    expect(bottomRight.edges.up).toEqual({ direction: "up", pos: 276, hue: 2 });
  });

  it("expands outer-left by 1px only when requested and rounds bottom-left when sidebar is collapsed", () => {
    const bottomLeft = computeFrameGeometry({
      cellLeft: 0,
      cellTop: 416,
      cellWidth: 552,
      cellHeight: 416,
      gridWidth: 1104,
      gridHeight: 832,
      headerHeight: 28,
      nativeWindowControls: true,
      sidebarCollapsed: true,
      expandOuterLeft: true,
      neighbors: [],
    });
    expect(bottomLeft).toMatchObject({
      left: -1,
      top: 416,
      width: 554,
      height: 416,
      radiusBL: 16,
      radiusBR: 0,
    });
  });

  it("generates valid paths for every theme spec and anchors kida L-bracket to exact headerBottom", () => {
    const geom = computeFrameGeometry({
      cellLeft: 0,
      cellTop: 0,
      cellWidth: 552,
      cellHeight: 416,
      gridWidth: 1104,
      gridHeight: 832,
      headerHeight: 28,
      nativeWindowControls: true,
      sidebarCollapsed: false,
      expandOuterLeft: false,
      neighbors: [
        { direction: "right", mid: 208, hue: 2 },
        { direction: "down", mid: 276, hue: 1 },
        { direction: "left", mid: 208, hue: 3 },
        { direction: "up", mid: 276, hue: 0 },
      ],
    });

    for (const id of ["z3", ...Object.keys(FRAME_SPECS)]) {
      const spec = frameSpecFor(id);
      const rendered = buildFramePaths(geom, spec);
      expect(rendered.perimeterPath.length, id).toBeGreaterThan(10);
      expect(rendered.marks.length, id).toBe(4);
    }

    const kida = buildFramePaths(geom, frameSpecFor("kida"));
    expect(kida.cornerAccentPath).toBe("M 1 29 L 1 1 L 64 1");
    expect(kida.cornerAccentWidth).toBe(2);

    const boards = buildFramePaths(geom, frameSpecFor("boards"));
    expect(boards.lineCap).toBe("round");
    // Open doorways produce 4 disconnected subpaths (one between each adjacent doorway) and never close with Z.
    expect(boards.perimeterPath.split(" M ").length).toBe(4);
    expect(boards.perimeterPath).not.toContain("Z");

    const vanisher = buildFramePaths(geom, frameSpecFor("vanisher"));
    expect(vanisher.perimeterPath.split(" M ").length).toBe(4);
    expect(vanisher.perimeterPath).not.toContain("Z");

    const phoenix = buildFramePaths(geom, frameSpecFor("phoenix"));
    expect(phoenix.perimeterPath.split(" M ").length).toBe(4);
    expect(phoenix.perimeterPath).not.toContain("Z");
  });

  it("omits edge marks cleanly when a pane edge is too short to fit without hitting corners", () => {
    const tiny = computeFrameGeometry({
      cellLeft: 0,
      cellTop: 0,
      cellWidth: 12,
      cellHeight: 12,
      gridWidth: 100,
      gridHeight: 100,
      headerHeight: 28,
      nativeWindowControls: false,
      sidebarCollapsed: false,
      expandOuterLeft: false,
      neighbors: [
        { direction: "right", mid: 6, hue: 1 },
        { direction: "down", mid: 6, hue: 2 },
      ],
    });
    const boards = buildFramePaths(tiny, frameSpecFor("boards"));
    expect(boards.marks).toEqual([]);
  });
});
