import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Camera, Home, Smile, Sparkles, Users } from 'lucide-react';
import {
  applyPose3D,
  buildMom3D,
  buildMomo3D,
  buildTori3D,
  DAY_WARDROBES,
  StoryDayId,
  updateFace,
} from '../video3d/characters3d';
import { FaceEmotion } from '../video3d/faceController';
import { animateRoomActors, buildAllRooms, RoomId, RoomMeta } from '../video3d/rooms3d';
import { createSkyDome, detectSoftwareGl } from '../video3d/toonMaterials';

const ROOM_LIST: RoomId[] = [
  'cast-stage',
  'front-door',
  'bedroom',
  'kitchen',
  'classroom',
  'cafeteria',
  'hallway',
  'home-bathroom',
  'school-bathroom',
];

const EMOTIONS: { id: FaceEmotion; label: string }[] = [
  { id: 'happy', label: 'Happy D-Smile' },
  { id: 'wink', label: 'Cheeky Wink' },
  { id: 'sweet', label: 'Sweet' },
  { id: 'laugh', label: 'Laugh' },
  { id: 'shock', label: 'Shock' },
  { id: 'tired', label: 'Tired' },
  { id: 'beet', label: 'Beet Blush' },
  { id: 'sad', label: 'Soft Sad' },
];

export const Step4Preview3D: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [roomId, setRoomId] = useState<RoomId>('front-door');
  const [dayId, setDayId] = useState<StoryDayId>('day1');
  const [emotion, setEmotion] = useState<FaceEmotion>('happy');
  const [talking, setTalking] = useState(true);
  const [camIndex, setCamIndex] = useState(0);

  // Refs synced into Three.js animation loop without rebuilding renderer
  const stateRef = useRef({
    roomId: 'front-door' as RoomId,
    dayId: 'day1' as StoryDayId,
    emotion: 'happy' as FaceEmotion,
    talking: true,
    camIndex: 0,
    camDirty: true,
  });

  const [roomMetaList, setRoomMetaList] = useState<
    { id: RoomId; label: string; note: string; cameras: { label: string }[] }[]
  >([]);

  useEffect(() => {
    stateRef.current.roomId = roomId;
    stateRef.current.camIndex = 0;
    stateRef.current.camDirty = true;
    setCamIndex(0);
  }, [roomId]);

  useEffect(() => {
    stateRef.current.dayId = dayId;
  }, [dayId]);

  useEffect(() => {
    stateRef.current.emotion = emotion;
  }, [emotion]);

  useEffect(() => {
    stateRef.current.talking = talking;
  }, [talking]);

  const applyCameraPreset = (idx: number) => {
    setCamIndex(idx);
    stateRef.current.camIndex = idx;
    stateRef.current.camDirty = true;
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || 1280;
    const height = container.clientHeight || 720;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#dfcbe0');
    const sky = createSkyDome();
    scene.add(sky);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 200);
    camera.position.set(0, 1.55, 5.2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minDistance = 1.0;
    controls.maxDistance = 10.5;
    controls.target.set(0, 1.15, 0.15);

    const hemi = new THREE.HemisphereLight('#fff5f8', '#e4bfd0', 1.38);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight('#fff7e8', 0.92);
    sun.position.set(-4, 10, 9);
    sun.castShadow = !isSoftwareGl;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.bias = -0.0006;
    sun.shadow.camera.left = -8;
    sun.shadow.camera.right = 8;
    sun.shadow.camera.top = 8;
    sun.shadow.camera.bottom = -8;
    scene.add(sun);

    const rooms: Record<RoomId, RoomMeta> = buildAllRooms();
    ROOM_LIST.forEach((id) => {
      rooms[id].group.visible = id === stateRef.current.roomId;
      scene.add(rooms[id].group);
    });
    setRoomMetaList(
      ROOM_LIST.map((id) => ({
        id,
        label: rooms[id].label,
        note: rooms[id].note,
        cameras: rooms[id].cameras.map((c) => ({ label: c.label })),
      }))
    );

    const momo = buildMomo3D('hoodie');
    const tori = buildTori3D('day1-vest');
    const mom = buildMom3D('sage-cardi');
    scene.add(momo.root, tori.root, mom.root);

    let lastRoom: RoomId | null = null;
    let lastDay: StoryDayId | null = null;
    let disposed = false;
    let rafId = 0;
    let timerId = 0;
    const clock = new THREE.Clock();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          timerId = window.setTimeout(poll, 8);
        } else {
          if (sync && gl.deleteSync) gl.deleteSync(sync);
          timerId = window.setTimeout(cb, 80);
        }
      };
      poll();
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      elapsed += dt;

      const st = stateRef.current;
      const meta = rooms[st.roomId];
      const day = DAY_WARDROBES.find((d) => d.id === st.dayId) || DAY_WARDROBES[0];

      if (st.roomId !== lastRoom) {
        ROOM_LIST.forEach((id) => {
          rooms[id].group.visible = id === st.roomId;
        });
        hemi.color.set(meta.ambientColor);
        hemi.groundColor.set(meta.ambientGround);
        hemi.intensity = meta.ambientIntensity;
        sun.color.set(meta.sunColor);
        sun.intensity = meta.sunIntensity;
        sun.position.set(...meta.sunPos);
        lastRoom = st.roomId;
      }

      if (st.dayId !== lastDay) {
        momo.setOutfit?.(day.momo);
        momo.setHairState?.(day.momoGlow);
        tori.setOutfit?.(day.tori);
        mom.setOutfit?.(day.mom);
        lastDay = st.dayId;
      }

      // Position & animate heroes per active room
      const hp = meta.heroPlacement;
      momo.root.visible = hp.momo.visible;
      momo.root.position.set(...hp.momo.pos);
      momo.root.rotation.y = hp.momo.rotY;

      tori.root.visible = hp.tori.visible;
      tori.root.position.set(...hp.tori.pos);
      tori.root.rotation.y = hp.tori.rotY;

      mom.root.visible = hp.mom.visible;
      mom.root.position.set(...hp.mom.pos);
      mom.root.rotation.y = hp.mom.rotY;

      applyPose3D(momo, hp.momo.pose, elapsed, st.talking);
      applyPose3D(tori, hp.tori.pose, elapsed + 0.6, false);
      applyPose3D(mom, hp.mom.pose, elapsed + 1.1, false);

      updateFace(momo, elapsed, 0, st.emotion, day.momoGlow, st.talking);
      updateFace(tori, elapsed, 1.3, st.emotion === 'beet' ? 'shock' : st.emotion, 'normal', false);
      updateFace(mom, elapsed, 2.2, st.emotion === 'tired' || st.emotion === 'beet' ? 'sweet' : st.emotion, 'normal', false);

      animateRoomActors(meta, elapsed);

      if (st.camDirty) {
        const preset = meta.cameras[st.camIndex] || meta.cameras[0];
        camera.position.set(...preset.pos);
        controls.target.set(...preset.target);
        controls.update();
        st.camDirty = false;
      } else if (controls.enableDamping) {
        controls.update();
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    }

    const onResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 1280;
      const h = container.clientHeight || 720;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      try {
        renderer.dispose();
        renderer.forceContextLoss?.();
      } catch {
        // ignore disposal errors on already-lost contexts
      }
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const currentRoom = roomMetaList.find((r) => r.id === roomId);
  const currentDay = DAY_WARDROBES.find((d) => d.id === dayId) || DAY_WARDROBES[0];

  return (
    <div className="flex flex-col gap-4">
      {/* Main 16:9 3D Viewport — 100% unobstructed */}
      <div className="rounded-2xl overflow-hidden bg-[#2A1520] border border-[#4B2938] shadow-2xl shadow-black/45">
        <div ref={containerRef} className="w-full aspect-video cursor-grab active:cursor-grabbing" />
      </div>

      {/* Camera Presets + Room Note Bar (below viewport, never blocking faces) */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#281620] border border-[#462736]">
        <p className="text-xs text-[#F7E5EC] min-w-0">
          <strong className="text-[#FDE49B] mr-1.5">{currentRoom?.label}:</strong>
          {currentRoom?.note}
        </p>
        {currentRoom && (
          <div className="flex flex-wrap items-center gap-1.5">
            {currentRoom.cameras.map((cam, idx) => (
              <button
                key={cam.label}
                type="button"
                onClick={() => applyCameraPreset(idx)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors ${
                  camIndex === idx
                    ? 'bg-[#D85A8B] text-white border border-[#FFC2DA]'
                    : 'bg-[#361E2A] text-[#EED2DE] border border-[#5A3244] hover:bg-[#492A3A]'
                }`}
              >
                <Camera className="w-3 h-3" />
                {cam.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Controls Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Rooms & Cast Switcher */}
        <div className="rounded-xl bg-[#281620] border border-[#462736] p-3.5 flex flex-col gap-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#F4DCE5]">
            <Home className="w-3.5 h-3.5 text-[#FDE49B]" />
            Step 4 Rooms (Drag to Orbit)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {roomMetaList.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRoomId(r.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  roomId === r.id
                    ? 'bg-[#D85A8B] text-white'
                    : 'bg-[#361E2A] text-[#DFBDCB] hover:bg-[#492A3A]'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {/* Story Day Multi-Character Outfit Switcher */}
        <div className="rounded-xl bg-[#281620] border border-[#462736] p-3.5 flex flex-col gap-2.5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#F4DCE5]">
            <span className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#9FE0CC]" />
              Story Day Outfits
            </span>
            <span className="text-[10px] font-mono normal-case text-[#C9A0B2]">
              {currentDay.momo} · {currentDay.tori} · {currentDay.mom}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {DAY_WARDROBES.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDayId(d.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  dayId === d.id
                    ? 'bg-[#4D9E8E] text-white'
                    : 'bg-[#361E2A] text-[#DFBDCB] hover:bg-[#492A3A]'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        {/* Expressions & Lip-Sync */}
        <div className="rounded-xl bg-[#281620] border border-[#462736] p-3.5 flex flex-col gap-2.5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#F4DCE5]">
            <span className="flex items-center gap-1.5">
              <Smile className="w-3.5 h-3.5 text-[#F49AC1]" />
              Face Expressions
            </span>
            <button
              type="button"
              onClick={() => setTalking((v) => !v)}
              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold flex items-center gap-1 ${
                talking ? 'bg-[#D85A8B] text-white' : 'bg-[#3B212E] text-[#CFA7B8]'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              {talking ? 'Talking ON' : 'Talking OFF'}
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {EMOTIONS.map((e) => (
              <button
                key={e.id}
                type="button"
                onClick={() => setEmotion(e.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  emotion === e.id
                    ? 'bg-[#F09BB9] text-[#1E1017]'
                    : 'bg-[#361E2A] text-[#DFBDCB] hover:bg-[#492A3A]'
                }`}
              >
                {e.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
