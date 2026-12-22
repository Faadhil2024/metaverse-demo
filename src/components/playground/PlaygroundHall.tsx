"use client";

import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Grid, Html } from "@react-three/drei";
import { Mesh, SRGBColorSpace, Texture, TextureLoader, Vector2 } from "three";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from "@phosphor-icons/react/dist/ssr";
import { useToast } from "@/components/ui/ToastProvider";
import { isFilledSlot, type Playground, type PlaygroundSlot } from "@/lib/playground-types";
import { clampPosition, fitImage, FRAME_X, FRAME_Y, FRAME_Z, NEAR, withinInspectionRange } from "@/lib/playground-geometry";

type Index = number;
type Props = {
  wall: number;
  slots: Playground["slots"];
  ownerMode: boolean;
  blocked: boolean;
  onSelect: (index: Index) => void;
  onInspect: (index: Index | null) => void;
  onMove: () => void;
};

function ProductImage({ image }: { image: NonNullable<PlaygroundSlot["image"]> }) {
  const [texture, setTexture] = useState<Texture | null>(null);
  const { showToast } = useToast();
  useEffect(() => {
    let active = true;
    const loaded = new TextureLoader().load(image.dataUrl, (value) => {
      value.colorSpace = SRGBColorSpace;
      if (active) setTexture(value);
    }, undefined, () => {
      if (active) showToast("error", "Couldn't load this canvas image.");
    });
    return () => { active = false; loaded.dispose(); };
  }, [image.dataUrl, showToast]);
  const size = fitImage(image.width, image.height);
  return texture ? (
    <mesh position={[0, 0, 0.055]}>
      <planeGeometry args={[size.width, size.height]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  ) : null;
}

function Frame({ slot, hovered, ownerMode, register }: {
  slot: PlaygroundSlot;
  hovered: boolean;
  ownerMode: boolean;
  register: (mesh: Mesh | null) => void;
}) {
  return (
    <group position={[FRAME_X[slot.index % FRAME_X.length], FRAME_Y, FRAME_Z]}>
      <mesh>
        <boxGeometry args={[2.64, 1.84, 0.14]} />
        <meshStandardMaterial color={hovered ? "#ff6b4a" : "#514451"} metalness={0.55} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0, 0.08]} ref={register} userData={{ slotIndex: slot.index }}>
        <planeGeometry args={[2.4, 1.6]} />
        <meshStandardMaterial color="#dbd4c9" roughness={1} />
      </mesh>
      {slot.image ? <group position={[0, 0, 0.04]}><ProductImage key={slot.image.dataUrl} image={slot.image} /></group> : (
        <Html center transform zIndexRange={[1, 0]} distanceFactor={3} position={[0, 0, 0.1]} style={{ pointerEvents: "none" }}>
          <div className="w-48 text-center text-[#544b55]">
            <p className="font-display text-xl">{ownerMode && hovered ? "+ Add product" : "Coming soon"}</p>
            <p className="mt-2 text-[10px] uppercase tracking-[0.2em]">Canvas 0{slot.index + 1}</p>
          </div>
        </Html>
      )}
      <Html center transform zIndexRange={[1, 0]} distanceFactor={3} position={[0, -1.16, 0.1]} style={{ pointerEvents: "none" }}>
        <p className="w-52 truncate text-center text-xs tracking-wide text-[#c7becc]">{slot.title || `Canvas 0${slot.index + 1}`}</p>
      </Html>
      <mesh position={[0, 1.1, -0.01]}>
        <boxGeometry args={[1.6, 0.035, 0.06]} />
        <meshBasicMaterial color="#ff9879" />
      </mesh>
    </group>
  );
}

function Room(props: Props & { touchKeys: React.RefObject<Set<string>> }) {
  const { slots, ownerMode, blocked, onSelect, onInspect, onMove, touchKeys } = props;
  const { camera, gl, raycaster } = useThree();
  const keys = useRef(new Set<string>());
  const pointer = useRef(new Vector2());
  const pointerActive = useRef(false);
  const overPanel = useRef(false);
  const frames = useRef<(Mesh | null)[]>([null, null, null]);
  const inspected = useRef<Index | null>(null);
  const hoveredRef = useRef<Index | null>(null);
  const nearest = useRef<Index | null>(null);
  const velocity = useRef({ x: 0, z: 0 });
  const moved = useRef(false);
  const reducedMotion = useRef(false);
  const [hovered, setHovered] = useState<Index | null>(null);
  const callbacks = useRef({ onSelect, onMove, onInspect });
  useEffect(() => { callbacks.current = { onSelect, onMove, onInspect }; }, [onSelect, onMove, onInspect]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => { reducedMotion.current = media.matches; };
    update();
    media.addEventListener("change", update);
    const editable = () => document.activeElement instanceof HTMLElement && Boolean(document.activeElement.closest("input,textarea,select,[contenteditable=true],[data-playground-drawer]"));
    const down = (event: KeyboardEvent) => {
      if (blocked || editable() || event.ctrlKey || event.metaKey || event.altKey) return;
      const key = event.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
        event.preventDefault();
        keys.current.add(key);
      }
      if (key === "e" && !event.repeat && ownerMode && nearest.current !== null) callbacks.current.onSelect(nearest.current);
    };
    const up = (event: KeyboardEvent) => { keys.current.delete(event.key.toLowerCase()); };
    const clear = () => { keys.current.clear(); touchKeys.current.clear(); velocity.current = { x: 0, z: 0 }; };
    const move = (event: MouseEvent) => {
      const target = event.target;
      overPanel.current = target instanceof Element && Boolean(target.closest("[data-playground-info]"));
      if (overPanel.current && inspected.current !== null) return;
      pointerActive.current = target === gl.domElement;
      if (!pointerActive.current) return;
      const rect = gl.domElement.getBoundingClientRect();
      pointer.current.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    };
    const leave = () => { pointerActive.current = false; overPanel.current = false; clear(); };
    const click = (event: MouseEvent) => {
      move(event);
      if (blocked || !ownerMode) return;
      raycaster.setFromCamera(pointer.current, camera);
      const hit = raycaster.intersectObjects(frames.current.filter((mesh): mesh is Mesh => mesh !== null), false)[0];
      if (hit) callbacks.current.onSelect(hit.object.userData.slotIndex as Index);
    };
    const releaseTouch = () => touchKeys.current.clear();
    const leaveCanvas = (event: PointerEvent) => { if (!event.relatedTarget) leave(); };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", leave);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerdown", move);
    window.addEventListener("pointerup", releaseTouch);
    document.addEventListener("visibilitychange", clear);
    document.addEventListener("focusin", clear);
    gl.domElement.addEventListener("click", click);
    gl.domElement.addEventListener("pointerleave", leaveCanvas);
    return () => {
      clear();
      media.removeEventListener("change", update);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", leave);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", move);
      window.removeEventListener("pointerup", releaseTouch);
      gl.domElement.removeEventListener("pointerleave", leaveCanvas);
      document.removeEventListener("visibilitychange", clear);
      document.removeEventListener("focusin", clear);
      gl.domElement.removeEventListener("click", click);
      gl.domElement.style.cursor = "auto";
    };
  }, [blocked, camera, gl, ownerMode, raycaster, touchKeys]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.25);
    const focused = document.activeElement instanceof HTMLElement && Boolean(document.activeElement.closest("input,textarea,select,[contenteditable=true],[data-playground-drawer]"));
    const held = (key: string) => keys.current.has(key) || touchKeys.current.has(key);
    let x = Number(held("d") || held("arrowright")) - Number(held("a") || held("arrowleft"));
    let z = Number(held("s") || held("arrowdown")) - Number(held("w") || held("arrowup"));
    if (blocked || focused) { x = 0; z = 0; velocity.current = { x: 0, z: 0 }; }
    const length = Math.hypot(x, z) || 1;
    const blend = reducedMotion.current ? 1 : 1 - Math.exp(-14 * delta);
    velocity.current.x += ((x / length) * 2.8 - velocity.current.x) * blend;
    velocity.current.z += ((z / length) * 2.8 - velocity.current.z) * blend;
    const position = clampPosition(camera.position.x + velocity.current.x * delta, camera.position.z + velocity.current.z * delta);
    camera.position.set(position.x, 1.65, position.z);
    camera.updateMatrixWorld();
    if ((x || z) && !moved.current) { moved.current = true; callbacks.current.onMove(); }
    nearest.current = null;
    let nearestDistance = NEAR;
    for (let i = 0; i < 3; i++) {
      const distance = Math.hypot(camera.position.x - FRAME_X[i], camera.position.y - FRAME_Y, camera.position.z - FRAME_Z);
      if (distance <= nearestDistance) { nearestDistance = distance; nearest.current = props.wall * FRAME_X.length + i; }
    }
    let hit: Index | null = null;
    if (!blocked && overPanel.current && inspected.current !== null) hit = inspected.current;
    else if (!blocked && pointerActive.current) {
      raycaster.setFromCamera(pointer.current, camera);
      const meshes = frames.current.filter((mesh): mesh is Mesh => mesh !== null);
      hit = (raycaster.intersectObjects(meshes, false)[0]?.object.userData.slotIndex as Index | undefined) ?? null;
    }
    if (hoveredRef.current !== hit) { hoveredRef.current = hit; setHovered(hit); }
    gl.domElement.style.setProperty("cursor", hit !== null && (ownerMode || isFilledSlot(slots[hit])) ? "pointer" : "auto");
    let next: Index | null = null;
    if (!ownerMode && hit !== null && isFilledSlot(slots[hit])) {
      const distance = Math.hypot(camera.position.x - FRAME_X[hit % FRAME_X.length], camera.position.y - FRAME_Y, camera.position.z - FRAME_Z);
      if (withinInspectionRange(distance, inspected.current === hit)) next = hit;
    }
    if (next !== inspected.current) { inspected.current = next; callbacks.current.onInspect(next); }
  });

  return (
    <>
      <color attach="background" args={["#19151f"]} />
      <fog attach="fog" args={["#19151f", 12, 28]} />
      <ambientLight intensity={0.9} />
      <hemisphereLight args={["#fff1df", "#302338", 1.5]} />
      <pointLight position={[0, 4, 1]} intensity={24} color="#ffe4d3" decay={2} />
      <pointLight position={[-5, 2.8, -3]} intensity={8} color="#ff6b4a" decay={2} />
      <pointLight position={[5, 2.8, -3]} intensity={8} color="#ff6b4a" decay={2} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0.5]}>
        <planeGeometry args={[13, 12]} /><meshStandardMaterial color="#29252f" roughness={0.7} metalness={0.15} />
      </mesh>
      <Grid position={[0, 0.005, 0.5]} args={[12.4, 11]} cellSize={1} cellThickness={0.4} cellColor="#453b49" sectionSize={4} sectionThickness={0.6} sectionColor="#59444e" fadeDistance={22} />
      <mesh position={[0, 2.5, -4.55]}><boxGeometry args={[13, 5, 0.2]} /><meshStandardMaterial color="#302633" roughness={0.95} /></mesh>
      <mesh position={[-6.4, 2.5, 0.6]}><boxGeometry args={[0.2, 5, 10.5]} /><meshStandardMaterial color="#241f2b" /></mesh>
      <mesh position={[6.4, 2.5, 0.6]}><boxGeometry args={[0.2, 5, 10.5]} /><meshStandardMaterial color="#241f2b" /></mesh>
      <mesh position={[0, 2.5, 5.9]}><boxGeometry args={[13, 5, 0.2]} /><meshStandardMaterial color="#241f2b" /></mesh>
      <mesh position={[0, 0.12, -4.4]}><boxGeometry args={[12.5, 0.035, 0.035]} /><meshBasicMaterial color="#ff6b4a" /></mesh>
      {slots.slice(props.wall * FRAME_X.length, (props.wall + 1) * FRAME_X.length).map((slot) => <Frame key={slot.index} slot={slot} hovered={hovered === slot.index} ownerMode={ownerMode} register={(mesh) => { frames.current[slot.index] = mesh; }} />)}
    </>
  );
}

class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

function Unavailable() {
  const { showToast } = useToast();
  useEffect(() => { showToast("error", "The 3D hall needs WebGL. Please enable hardware acceleration or try another browser."); }, [showToast]);
  return <div className="flex h-full items-center justify-center px-8 text-center text-[var(--text-muted)]">3D is unavailable in this browser. Enable hardware acceleration and reload to enter the hall.</div>;
}

export default function PlaygroundHall(props: Props) {
  const touchKeys = useRef(new Set<string>());
  const directions = [{ key: "w", label: "Walk forward", Icon: ArrowUp }, { key: "a", label: "Walk left", Icon: ArrowLeft }, { key: "s", label: "Walk backward", Icon: ArrowDown }, { key: "d", label: "Walk right", Icon: ArrowRight }];
  return (
    <div className="absolute inset-0" role="region" aria-label="Walkable three-canvas gallery">
      <SceneBoundary fallback={<Unavailable />}>
        <Canvas dpr={[1, 2]} camera={{ position: [0, 1.65, 4.8], rotation: [0, 0, 0], fov: 70, near: 0.1, far: 40 }} gl={{ antialias: true }} fallback={<p>This browser does not support the gallery canvas.</p>}>
          <Room {...props} touchKeys={touchKeys} />
        </Canvas>
      </SceneBoundary>
      {!props.blocked && <div className="absolute top-4 left-4 z-10 flex gap-1 md:top-auto md:bottom-32 rounded-xl border border-[var(--border)] bg-[var(--bg)]/85 p-1.5" aria-label="Walk controls">
        {directions.map(({ key, label, Icon }) => <button key={key} type="button" aria-label={label} className="touch-none rounded-lg p-2 text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--text)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]" onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); touchKeys.current.add(key); }} onPointerUp={() => touchKeys.current.delete(key)} onPointerCancel={() => touchKeys.current.clear()} onLostPointerCapture={() => touchKeys.current.clear()}><Icon size={18} /></button>)}
      </div>}
    </div>
  );
}
