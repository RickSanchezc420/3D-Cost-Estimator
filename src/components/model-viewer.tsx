"use client";

import * as React from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";
import { Loader2, ZoomIn, AlertCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface ModelViewerProps {
  file: File | null;
  onModelLoad: (geometry: THREE.BufferGeometry) => void;
  onModelError: (error: string) => void;
  setAppState: (state: "idle" | "loading_model" | "processing_model" | "ready" | "error") => void;
}

export const ModelViewer: React.FC<ModelViewerProps> = ({ file, onModelLoad, onModelError, setAppState }) => {
  const mountRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!file || !mountRef.current) return;

    setAppState("loading_model");
    const currentMount = mountRef.current;
    
    // Scene setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1f2937); // bg-gray-800

    // Camera
    const camera = new THREE.PerspectiveCamera(75, currentMount.clientWidth / currentMount.clientHeight, 0.1, 1000);
    camera.position.z = 100;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    currentMount.appendChild(renderer.domElement);

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(50, 50, 50);
    scene.add(directionalLight);
    const directionalLight2 = new THREE.DirectionalLight(0xffffff, 0.5);
    directionalLight2.position.set(-50, -50, -50);
    scene.add(directionalLight2);
    
    // Grid Helper
    const gridHelper = new THREE.GridHelper(200, 20, 0x0ea5e9, 0x374151);
    scene.add(gridHelper);

    // Loader
    const fileURL = URL.createObjectURL(file);
    const fileType = file.name.split('.').pop()?.toLowerCase();
    const loader = fileType === 'stl' ? new STLLoader() : new OBJLoader();

    loader.load(
      fileURL,
      (geometryOrObject) => {
        const geometry = geometryOrObject instanceof THREE.BufferGeometry ? geometryOrObject : geometryOrObject.children[0].geometry;

        const material = new THREE.MeshStandardMaterial({
            color: 0x0ea5e9, // accent-blue-500
            metalness: 0.1,
            roughness: 0.5,
        });
        const mesh = new THREE.Mesh(geometry, material);

        // Center model
        geometry.computeBoundingSphere();
        const center = geometry.boundingSphere!.center;
        const radius = geometry.boundingSphere!.radius;
        mesh.position.sub(center);
        
        const scale = 50 / radius;
        mesh.scale.set(scale, scale, scale);

        scene.add(mesh);
        
        // Adjust camera to fit model
        camera.position.set(0, 0, radius * 2.5 * scale);
        controls.target.copy(mesh.position);
        controls.update();
        
        onModelLoad(geometry);
      },
      undefined, // onProgress callback (can be implemented later)
      (error) => {
        console.error('An error happened during loading:', error);
        onModelError("Failed to load the 3D model. The file might be corrupted.");
      }
    );

    // Animation loop
    const animate = () => {
      requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // Handle resize
    const handleResize = () => {
      camera.aspect = currentMount.clientWidth / currentMount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      if (currentMount) {
        currentMount.removeChild(renderer.domElement);
      }
      URL.revokeObjectURL(fileURL);
    };
  }, [file]);

  return (
    <Card className="h-full w-full flex flex-col">
        <CardContent className="p-0 flex-grow relative">
            <div ref={mountRef} className="h-full w-full rounded-lg overflow-hidden" />
            {!file && (
                <div className="absolute inset-0 flex items-center justify-center bg-card/80 backdrop-blur-sm">
                    <div className="text-center text-muted-foreground">
                        <ZoomIn className="mx-auto h-12 w-12" />
                        <p className="mt-2 font-semibold">Upload a model to see it here</p>
                    </div>
                </div>
            )}
        </CardContent>
    </Card>
  );
};
