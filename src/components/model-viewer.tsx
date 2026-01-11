"use client";

import * as React from "react";
import *s THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { TransformControls } from "three/examples/jsm/controls/TransformControls.js";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";
import { ZoomIn, Move, Rotate3d, Scale } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Button } from "./ui/button";

interface ModelViewerProps {
  file: File | null;
  onModelLoad: (geometry: THREE.BufferGeometry) => void;
  onModelError: (error: string) => void;
  setAppState: (state: "idle" | "loading_model" | "processing_model" | "ready" | "error") => void;
}

export const ModelViewer: React.FC<ModelViewerProps> = ({ file, onModelLoad, onModelError, setAppState }) => {
  const mountRef = React.useRef<HTMLDivElement>(null);
  const [transformMode, setTransformMode] = React.useState<"translate" | "rotate" | "scale">("translate");

  React.useEffect(() => {
    if (!mountRef.current) return;
    
    const currentMount = mountRef.current;
    let transformControls: TransformControls;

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
    const orbitControls = new OrbitControls(camera, renderer.domElement);
    orbitControls.enableDamping = true;
    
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

    if (file) {
      setAppState("loading_model");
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

          // Transform Controls
          transformControls = new TransformControls(camera, renderer.domElement);
          transformControls.attach(mesh);
          scene.add(transformControls);

          transformControls.addEventListener('dragging-changed', function (event) {
            orbitControls.enabled = !event.value;
          });
          
          // Adjust camera to fit model
          camera.position.set(0, 0, radius * 2.5 * scale);
          orbitControls.target.copy(mesh.position);
          orbitControls.update();
          
          onModelLoad(mesh.geometry);
          URL.revokeObjectURL(fileURL);
        },
        undefined, // onProgress callback (can be implemented later)
        (error) => {
          console.error('An error happened during loading:', error);
          onModelError("Failed to load the 3D model. The file might be corrupted.");
          URL.revokeObjectURL(fileURL);
        }
      );
    }
    
    // Animation loop
    const animate = () => {
      requestAnimationFrame(animate);
      orbitControls.update();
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

    const handleModeChange = (mode: "translate" | "rotate" | "scale") => {
        if (transformControls) {
            transformControls.setMode(mode);
            setTransformMode(mode);
        }
    }
    
    const translateBtn = document.getElementById('translate-btn');
    const rotateBtn = document.getElementById('rotate-btn');
    const scaleBtn = document.getElementById('scale-btn');

    const translateClickHandler = () => handleModeChange('translate');
    const rotateClickHandler = () => handleModeChange('rotate');
    const scaleClickHandler = () => handleModeChange('scale');

    translateBtn?.addEventListener('click', translateClickHandler);
    rotateBtn?.addEventListener('click', rotateClickHandler);
    scaleBtn?.addEventListener('click', scaleClickHandler);


    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      translateBtn?.removeEventListener('click', translateClickHandler);
      rotateBtn?.removeEventListener('click', rotateClickHandler);
      scaleBtn?.removeEventListener('click', scaleClickHandler);
      if (currentMount && renderer.domElement) {
        currentMount.removeChild(renderer.domElement);
      }
      if (transformControls) {
          transformControls.dispose();
      }
      orbitControls.dispose();
    };
  }, [file, onModelLoad, onModelError, setAppState]);

  React.useEffect(() => {
    // This effect is to set the initial mode for transform controls once the file is loaded
    const tc = scene.children.find(c => c instanceof TransformControls) as TransformControls | undefined;
    if (tc) {
        tc.setMode(transformMode);
    }
  }, [transformMode, file]);

  return (
    <Card className="h-full w-full flex flex-col">
        <CardContent className="p-0 flex-grow relative">
            <div ref={mountRef} className="h-full w-full rounded-lg overflow-hidden" />
            
            {file && (
              <div className="absolute top-2 left-2">
                <ToggleGroup type="single" value={transformMode} onValueChange={(value: "translate" | "rotate" | "scale") => value && setTransformMode(value)} className="bg-background/50 backdrop-blur-sm rounded-md p-1">
                  <ToggleGroupItem id="translate-btn" value="translate" aria-label="Translate">
                    <Move className="h-4 w-4" />
                  </ToggleGroupItem>
                  <ToggleGroupItem id="rotate-btn" value="rotate" aria-label="Rotate">
                    <Rotate3d className="h-4 w-4" />
                  </ToggleGroupItem>
                  <ToggleGroupItem id="scale-btn" value="scale" aria-label="Scale">
                    <Scale className="h-4 w-4" />
                  </ToggleGroupItem>
                </ToggleGroup>
              </div>
            )}

            {!file && (
                <div className="absolute inset-0 flex items-center justify-center bg-card/80 backdrop-blur-sm pointer-events-none">
                    <div className="text-center text-muted-foreground">
                        <ZoomIn className="mx-auto h-12 w-12" />
                        <p className="mt-2 font-semibold">Upload a model to see it here</p>
                        <p className="text-sm">Use your mouse to rotate, pan, and zoom.</p>
                    </div>
                </div>
            )}
        </CardContent>
    </Card>
  );
};
