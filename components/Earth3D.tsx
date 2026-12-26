"use client";

import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import { Suspense, useMemo, useRef } from "react";
import * as THREE from "three";
import { TextureLoader } from "three";

// Convert geographic coordinates to a point on a unit sphere that matches
// three.js' default equirectangular sphere UV mapping.
function latLongToVector3(lat: number, lon: number, radius: number) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

// Roughly central India — where the glowing marker sits.
const INDIA = latLongToVector3(22.5, 80, 1.012);

function IndiaMarker() {
  const ring = useRef<THREE.Mesh>(null);
  const dot = useRef<THREE.Mesh>(null);
  const quaternion = useMemo(() => {
    // Orient the ring/marker flat against the sphere surface.
    const q = new THREE.Quaternion();
    q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), INDIA.clone().normalize());
    return q;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const pulse = (t % 2) / 2; // 0..1 over 2s
    if (ring.current) {
      const s = 1 + pulse * 2.4;
      ring.current.scale.set(s, s, s);
      (ring.current.material as THREE.MeshBasicMaterial).opacity = 0.6 * (1 - pulse);
    }
    if (dot.current) {
      (dot.current.material as THREE.MeshBasicMaterial).opacity = 0.85 + Math.sin(t * 3) * 0.15;
    }
  });

  return (
    <group position={INDIA} quaternion={quaternion}>
      <mesh ref={dot}>
        <sphereGeometry args={[0.022, 16, 16]} />
        <meshBasicMaterial color="#eafff0" transparent toneMapped={false} />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.012, 12, 12]} />
        <meshBasicMaterial color="#8be35a" toneMapped={false} />
      </mesh>
      <mesh ref={ring} rotation={[0, 0, 0]}>
        <ringGeometry args={[0.03, 0.045, 32]} />
        <meshBasicMaterial color="#8be35a" transparent side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Globe() {
  const group = useRef<THREE.Group>(null);
  const clouds = useRef<THREE.Mesh>(null);

  const [colorMap, bumpMap, specularMap, cloudMap, nightMap] = useLoader(TextureLoader, [
    "/images/earth/earth-blue-marble.jpg",
    "/images/earth/earth-topology.png",
    "/images/earth/earth_specular_2048.jpg",
    "/images/earth/earth_clouds_1024.png",
    "/images/earth/earth-night.jpg",
  ]);

  useMemo(() => {
    colorMap.colorSpace = THREE.SRGBColorSpace;
    nightMap.colorSpace = THREE.SRGBColorSpace;
    for (const t of [colorMap, bumpMap, specularMap, cloudMap, nightMap]) {
      t.anisotropy = 8;
    }
  }, [colorMap, bumpMap, specularMap, cloudMap, nightMap]);

  useFrame((_, delta) => {
    if (group.current) group.current.rotation.y += delta * 0.085;
    if (clouds.current) clouds.current.rotation.y += delta * 0.04;
  });

  // Initial rotation.y = 2.25 brings India/South Asia toward the viewer on load.
  return (
    <group ref={group} rotation={[0.32, 2.25, 0.05]}>
      {/* Earth */}
      <mesh>
        <sphereGeometry args={[1, 96, 96]} />
        <meshStandardMaterial
          map={colorMap}
          bumpMap={bumpMap}
          bumpScale={0.04}
          metalnessMap={specularMap}
          metalness={0.35}
          roughness={0.72}
          emissiveMap={nightMap}
          emissive={new THREE.Color("#ffd27a")}
          emissiveIntensity={0.55}
        />
      </mesh>
      {/* Clouds */}
      <mesh ref={clouds}>
        <sphereGeometry args={[1.012, 72, 72]} />
        <meshStandardMaterial
          map={cloudMap}
          alphaMap={cloudMap}
          transparent
          opacity={0.42}
          depthWrite={false}
        />
      </mesh>
      <IndiaMarker />
    </group>
  );
}

function Atmosphere() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { glowColor: { value: new THREE.Color("#67c9ff") } },
        vertexShader: `
          varying vec3 vNormal;
          varying vec3 vPos;
          void main() {
            vNormal = normalize(normalMatrix * normal);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vPos = mv.xyz;
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          varying vec3 vNormal;
          varying vec3 vPos;
          uniform vec3 glowColor;
          void main() {
            vec3 viewDir = normalize(-vPos);
            float rim = 1.0 - max(dot(viewDir, vNormal), 0.0);
            rim = pow(rim, 2.6);
            gl_FragColor = vec4(glowColor, rim * 0.9);
          }
        `,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
      }),
    []
  );

  return (
    <mesh scale={1.18}>
      <sphereGeometry args={[1, 64, 64]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
}

export default function Earth3D() {
  return (
    <Canvas
      camera={{ position: [0, 0, 3.1], fov: 42 }}
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
      style={{ background: "transparent" }}
    >
      <ambientLight intensity={0.55} />
      <directionalLight position={[2.5, 1.6, 4.2]} intensity={2.1} color="#fff6e8" />
      <directionalLight position={[-3.5, -1, -2]} intensity={0.45} color="#8ab4ff" />
      <Suspense fallback={null}>
        <Globe />
        <Atmosphere />
        <Sparkles count={40} scale={6} size={2.2} speed={0.3} opacity={0.5} color="#dff6c8" />
      </Suspense>
    </Canvas>
  );
}
