import * as Three from 'three';
import type { BuildingParameters } from '../model/parameters';

const initialOrbit = { radius: 16.5, theta: Math.PI * 0.22, phi: Math.PI * 0.35 };
type Point = { x: number; y: number };
type Orbit = typeof initialOrbit;

export interface CameraPose {
  target: readonly [number, number, number];
  orbit: Orbit;
}

export type CameraPreset = 'iso' | 'front' | 'side' | 'back' | 'top';

const cameraPresetAngles: Record<CameraPreset, { theta: number; phi: number }> = {
  iso: { theta: initialOrbit.theta, phi: initialOrbit.phi },
  front: { theta: 0, phi: Math.PI * 0.41 },
  side: { theta: Math.PI * 0.5, phi: Math.PI * 0.41 },
  back: { theta: Math.PI, phi: Math.PI * 0.41 },
  top: { theta: 0, phi: 0.16 },
};

export function getPortraitFramingScale(aspect: number) {
  return Math.min(2.45, Math.max(1, 0.85 / aspect));
}

export function createCameraControls(camera: Three.PerspectiveCamera, canvas: HTMLCanvasElement) {
  const target = new Three.Vector3(0, 3, 0);
  const desiredTarget = target.clone();
  const orbit = { ...initialOrbit };
  const desiredOrbit = { ...initialOrbit };
  let maximumRadius = 55;
  let dragMode: 'orbit' | 'pan' | 'pinch' | null = null;
  let previousPoint: Point = { x: 0, y: 0 };
  let previousPinchDistance = 0;
  let primaryGesture: 'orbit' | 'pan' = 'orbit';

  const cameraRight = new Three.Vector3();
  const cameraUp = new Three.Vector3();

  function orbitBy(deltaX: number, deltaY: number, sensitivity: number) {
    desiredOrbit.theta -= deltaX * sensitivity;
    desiredOrbit.phi = Three.MathUtils.clamp(desiredOrbit.phi - deltaY * sensitivity, 0.12, Math.PI * 0.48);
  }

  function panBy(deltaX: number, deltaY: number) {
    const panFactor = desiredOrbit.radius * 0.0014;
    cameraRight.setFromMatrixColumn(camera.matrix, 0);
    cameraUp.setFromMatrixColumn(camera.matrix, 1);
    desiredTarget.addScaledVector(cameraRight, -deltaX * panFactor);
    desiredTarget.addScaledVector(cameraUp, deltaY * panFactor);
    desiredTarget.y = Three.MathUtils.clamp(desiredTarget.y, 0, 22);
  }

  function moveMouse(event: MouseEvent) {
    if (!dragMode) return;
    const deltaX = event.clientX - previousPoint.x;
    const deltaY = event.clientY - previousPoint.y;
    previousPoint = { x: event.clientX, y: event.clientY };
    if (dragMode === 'orbit') orbitBy(deltaX, deltaY, 0.008);
    else if (dragMode === 'pan') panBy(deltaX, deltaY);
  }

  function startTouch(event: TouchEvent) {
    const touch = event.touches.item(0);
    if (!touch) return;
    if (event.touches.length === 1) {
      dragMode = primaryGesture;
      previousPoint = { x: touch.clientX, y: touch.clientY };
    } else if (event.touches.length === 2) {
      const pinch = getPinch(event.touches);
      if (!pinch) return;
      dragMode = 'pinch';
      previousPoint = pinch.center;
      previousPinchDistance = pinch.distance;
    }
  }

  function moveTouch(event: TouchEvent) {
    event.preventDefault();
    if (!dragMode) return;
    const touch = event.touches.item(0);
    if (event.touches.length === 1 && dragMode !== 'pinch' && touch) {
      const deltaX = touch.clientX - previousPoint.x;
      const deltaY = touch.clientY - previousPoint.y;
      if (dragMode === 'orbit') orbitBy(deltaX, deltaY, 0.01);
      else panBy(deltaX, deltaY);
      previousPoint = { x: touch.clientX, y: touch.clientY };
    } else if (event.touches.length === 2 && dragMode === 'pinch') {
      const pinch = getPinch(event.touches);
      if (!pinch) return;
      const zoomOffset = (previousPinchDistance - pinch.distance) * 0.05;
      desiredOrbit.radius = Three.MathUtils.clamp(desiredOrbit.radius + zoomOffset, 5, maximumRadius);
      panBy(pinch.center.x - previousPoint.x, pinch.center.y - previousPoint.y);
      previousPoint = pinch.center;
      previousPinchDistance = pinch.distance;
    }
  }

  function preventContextMenu(event: MouseEvent) {
    event.preventDefault();
  }

  function releaseMouse() {
    dragMode = null;
  }

  function releaseTouch() {
    dragMode = null;
  }

  function zoomWheel(event: WheelEvent) {
    event.preventDefault();
    const zoomSpeed = desiredOrbit.radius * 0.0012;
    desiredOrbit.radius = Three.MathUtils.clamp(desiredOrbit.radius + event.deltaY * zoomSpeed, 5, maximumRadius);
  }

  function startMouse(event: MouseEvent) {
    previousPoint = { x: event.clientX, y: event.clientY };
    dragMode = event.shiftKey || event.button === 1 || event.button === 2 ? 'pan' : primaryGesture;
  }

  function bindInput() {
    canvas.addEventListener('contextmenu', preventContextMenu);
    canvas.addEventListener('mousedown', startMouse);
    window.addEventListener('mousemove', moveMouse);
    window.addEventListener('mouseup', releaseMouse);
    canvas.addEventListener('wheel', zoomWheel, { passive: false });
    canvas.addEventListener('touchstart', startTouch);
    canvas.addEventListener('touchmove', moveTouch, { passive: false });
    canvas.addEventListener('touchend', releaseTouch);
    canvas.addEventListener('touchcancel', releaseTouch);
    canvas.addEventListener('keydown', moveKeyboard);
  }

  function dispose() {
    canvas.removeEventListener('contextmenu', preventContextMenu);
    canvas.removeEventListener('mousedown', startMouse);
    window.removeEventListener('mousemove', moveMouse);
    window.removeEventListener('mouseup', releaseMouse);
    canvas.removeEventListener('wheel', zoomWheel);
    canvas.removeEventListener('touchstart', startTouch);
    canvas.removeEventListener('touchmove', moveTouch);
    canvas.removeEventListener('touchend', releaseTouch);
    canvas.removeEventListener('touchcancel', releaseTouch);
    canvas.removeEventListener('keydown', moveKeyboard);
  }

  function zoomIn() { desiredOrbit.radius = Math.max(5.5, desiredOrbit.radius * 0.82); }
  function zoomOut() { desiredOrbit.radius = Math.min(maximumRadius, desiredOrbit.radius * 1.22); }

  function moveKeyboard(event: KeyboardEvent) {
    const offsets = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] } as const;
    const offset = offsets[event.key as keyof typeof offsets];
    if (offset) {
      if (event.shiftKey || primaryGesture === 'pan') panBy(offset[0], offset[1]);
      else orbitBy(offset[0], offset[1], 0.008);
    } else if (event.key === '+' || event.key === '=') zoomIn();
    else if (event.key === '-') zoomOut();
    else return;
    event.preventDefault();
  }

  function getPose(): CameraPose {
    return { target: [target.x, target.y, target.z], orbit: { ...orbit } };
  }

  function restorePose(pose: CameraPose) {
    target.set(...pose.target);
    desiredTarget.copy(target);
    Object.assign(orbit, pose.orbit);
    Object.assign(desiredOrbit, pose.orbit);
    maximumRadius = Math.max(maximumRadius, orbit.radius * 1.6);
    update(0, false);
  }

  function frameBuilding(parameters: BuildingParameters, preserveAngle = false, bounds?: Three.Box3, immediate = false) {
    const totalHeight = parameters.foundationHeight + parameters.floors * parameters.floorHeight + parameters.roofHeight;
    const dimensions = bounds?.getSize(new Three.Vector3());
    const center = bounds?.getCenter(new Three.Vector3());
    const maximumDimension = dimensions
      ? Math.max(dimensions.x, dimensions.y, dimensions.z)
      : Math.max(parameters.width, parameters.depth, totalHeight);
    if (center) desiredTarget.copy(center);
    else desiredTarget.set(0, totalHeight * 0.44, 0);
    desiredOrbit.radius = Math.max(12, maximumDimension * 1.9) * getPortraitFramingScale(camera.aspect);
    maximumRadius = Math.max(55, desiredOrbit.radius * 1.6);
    if (!preserveAngle) {
      desiredOrbit.theta = initialOrbit.theta;
      desiredOrbit.phi = initialOrbit.phi;
    }
    if (immediate) restorePose({ target: [desiredTarget.x, desiredTarget.y, desiredTarget.z], orbit: desiredOrbit });
  }

  function adaptToAspect(previousAspect: number) {
    const ratio = getPortraitFramingScale(camera.aspect) / getPortraitFramingScale(previousAspect);
    desiredOrbit.radius = Math.max(5.5, desiredOrbit.radius * ratio);
    orbit.radius = Math.max(5.5, orbit.radius * ratio);
    maximumRadius = Math.max(55, maximumRadius * ratio);
  }

  function update(deltaSeconds: number, autoRotate: boolean) {
    if (autoRotate && !dragMode) desiredOrbit.theta += deltaSeconds * 0.45;
    const damping = Math.min(1, deltaSeconds * 10);
    orbit.radius = Three.MathUtils.lerp(orbit.radius, desiredOrbit.radius, damping);
    orbit.theta = Three.MathUtils.lerp(orbit.theta, desiredOrbit.theta, damping);
    orbit.phi = Three.MathUtils.lerp(orbit.phi, desiredOrbit.phi, damping);
    target.lerp(desiredTarget, damping);

    const { radius, theta, phi } = orbit;
    camera.position.set(
      target.x + radius * Math.sin(phi) * Math.sin(theta),
      target.y + radius * Math.cos(phi),
      target.z + radius * Math.sin(phi) * Math.cos(theta),
    );
    camera.lookAt(target);
  }

  function setPreset(preset: CameraPreset) {
    const angles = cameraPresetAngles[preset];
    desiredOrbit.theta = angles.theta;
    desiredOrbit.phi = angles.phi;
  }

  bindInput();
  return {
    frameBuilding,
    setPreset,
    update,
    zoomIn, zoomOut, getPose, restorePose, adaptToAspect, dispose,
    setPrimaryGesture: (mode: 'orbit' | 'pan') => { primaryGesture = mode; },
  };
}

function getPinch(touches: TouchList) {
  const firstTouch = touches.item(0);
  const secondTouch = touches.item(1);
  if (!firstTouch || !secondTouch) return null;
  return {
    distance: Math.hypot(firstTouch.clientX - secondTouch.clientX, firstTouch.clientY - secondTouch.clientY),
    center: { x: (firstTouch.clientX + secondTouch.clientX) / 2, y: (firstTouch.clientY + secondTouch.clientY) / 2 },
  };
}
