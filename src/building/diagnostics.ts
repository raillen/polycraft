import type { FloorPlacement } from './parts';
import type { RoofAdjustment, RoofReservation, SampleRoofSurface } from './roof-surface';
import type { BayWindowRejection, FacadeAdjustment, WallOpenings, WallReservations, WallSpan } from './wall-layout';
import type { FloorWindowPlan } from './window-layout';
import type { ShutterAdjustment } from './window-shutter-layout';
import type { EntranceAdjustment } from './entrance-layout';
import type { GarageMotion } from './garage-motion';
import type { StairResolution } from './stair-layout';

export interface FloorDiagnostics {
  floor: FloorPlacement;
  openings: WallOpenings;
  windows: FloorWindowPlan;
  facadePlacementAdjustments: readonly FacadeAdjustment[];
  shutterAdjustments: readonly ShutterAdjustment[];
  entranceAdjustments: readonly EntranceAdjustment[];
  reservations: WallReservations;
  bayCirculation?: readonly WallSpan[];
  rejectedBayWindow?: BayWindowRejection;
}

export interface BuildingDiagnostics {
  floors: readonly FloorDiagnostics[];
  stair?: StairResolution;
  garage?: GarageMotion;
  roof: {
    footprints: readonly RoofReservation[];
    adjustments: readonly RoofAdjustment[];
    sample: SampleRoofSurface;
    baseY: number;
    offsetZ: number;
  };
}
