import * as Three from 'three';
import type { BuildingDiagnostics } from '../building/diagnostics';
import type { BuildingParameters } from '../model/parameters';
import { getDiagnosticOutlines } from './diagnostic-outlines';
import type { DiagnosticKind } from './diagnostic-outlines';
import { pickDiagnosticOutline } from './diagnostic-picking';

const overlayStyles = {
  opening: { color: 0x075ec5, dashed: false, depthTest: true },
  reservation: { color: 0xb45309, dashed: true, depthTest: true },
  rejected: { color: 0xc21f45, dashed: true, depthTest: true },
  roof: { color: 0x7e22ce, dashed: false, depthTest: false },
  connector: { color: 0x0e7490, dashed: false, depthTest: true },
} satisfies Record<DiagnosticKind, { color: number; dashed: boolean; depthTest: boolean }>;

export function createDiagnosticOverlay(parameters: BuildingParameters, diagnostics: BuildingDiagnostics) {
  const outlines = getDiagnosticOutlines(parameters, diagnostics);
  const group = new Three.Group();
  const lines = (Object.keys(overlayStyles) as DiagnosticKind[]).flatMap(kind => {
    const points = outlines.filter(outline => outline.kind === kind).flatMap(outline => toSegments(outline.points));
    if (!points.length) return [];
    const style = overlayStyles[kind];
    const options = { color: style.color, depthTest: style.depthTest, depthWrite: false, toneMapped: false };
    const material = style.dashed
      ? new Three.LineDashedMaterial({ ...options, dashSize: 0.12, gapSize: 0.075 })
      : new Three.LineBasicMaterial(options);
    const line = new Three.LineSegments(new Three.BufferGeometry().setFromPoints(points), material);
    line.name = kind;
    line.renderOrder = kind === 'rejected' ? 13 : 12;
    if (style.dashed) line.computeLineDistances();
    return [line];
  });
  const highlight = new Three.LineSegments(new Three.BufferGeometry(),
    new Three.LineBasicMaterial({ color: 0x00765b, depthTest: false, depthWrite: false, toneMapped: false }));
  highlight.renderOrder = 14;
  highlight.visible = false;
  group.add(...lines, highlight);

  return {
    group,
    entries: outlines.map(({ points: _points, facing: _facing, ...entry }) => entry),
    pick: (camera: Three.Camera, point: Parameters<typeof pickDiagnosticOutline>[2], isVisible: (position: Three.Vector3) => boolean) =>
      pickDiagnosticOutline(outlines, camera, point, isVisible),
    select(index: number | undefined) {
      const outline = index === undefined ? undefined : outlines[index];
      highlight.geometry.dispose();
      highlight.geometry = new Three.BufferGeometry();
      highlight.visible = Boolean(outline);
      if (outline) highlight.geometry.setFromPoints(toSegments(outline.points));
    },
    dispose() {
      for (const line of [...lines, highlight]) {
        line.geometry.dispose();
        for (const material of [line.material].flat()) material.dispose();
      }
    },
  };
}

function toSegments(points: readonly Three.Vector3[]) {
  return points.flatMap((point, index) => [point, points[(index + 1) % points.length]!]);
}
