"use client";

import * as React from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { TransformControls } from "three/examples/jsm/controls/TransformControls.js";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";
import { ZoomIn, Move, Rotate3d, Scale, Shrink, Expand } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import type { Printer } from "@/lib/types";
import { Button } from "./ui/button";

interface ModelViewerProps {
  files: File[];
  onModelLoad: (geometries: THREE.BufferGeometry[]) => void;
  onModelError: (error: string) => void;
  setAppState: (state: "idle" | "loading_model" | "processing_model" | "ready" | "error") => void;
  printer: Printer;
}

export const ModelViewer: React.FC<ModelViewerProps> = ({ files, onModelLoad, onModelError, setAppState, printer }) => {
  const mountRef = React.useRef<HTMLDivElement>(null);
  const [transformMode, setTransformMode] = React.useState<"translate" | "rotate" | "scale">("translate");
  const sceneRef = React.useRef<THREE.Scene | null>(null);
  const cameraRef = React.useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = React.useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = React.useRef<{ orbit: OrbitControls, transforms: TransformControls[] }>({ orbit: null!, transforms: [] });
  const [selectedObjectIndex, setSelectedObjectIndex] = React.useState<number | null>(null);
  const objectsRef = React.useRef<THREE.Mesh[]>([]);
  const [scaleValue, setScaleValue] = React.useState(100);
  const [isCtrlPressed, setIsCtrlPressed] = React.useState(false);
  const raycaster = React.useRef(new THREE.Raycaster());

  const setSelectedObject = React.useCallback((index: number | null) => {
    const selectedColor = new THREE.Color(0x22c55e); // green-500
    const defaultColor = new THREE.Color(0x0ea5e9); // blue-500
  
    objectsRef.current.forEach((mesh, i) => {
      const material = mesh.material as THREE.MeshStandardMaterial;
      if (index === i) {
        material.color.set(selectedColor);
      } else {
        material.color.set(defaultColor);
      }
    });

    controlsRef.current.transforms.forEach((tc, i) => {
      if (index === i) {
        tc.visible = true;
        tc.setMode(transformMode);
        if (transformMode === 'rotate') {
            tc.setRotationSnap(THREE.MathUtils.degToRad(45));
        } else {
            tc.setRotationSnap(null);
        }
      } else {
        tc.visible = false;
      }
    });
    
    if (index !== null) {
      const selectedObject = objectsRef.current[index];
      if (selectedObject) {
          setScaleValue(Math.round(selectedObject.scale.x * 100));
      }
    }

    setSelectedObjectIndex(index);
  }, [transformMode]);

  // Effect for initialization and cleanup
  React.useEffect(() => {
    if (!mountRef.current) return;
    
    const currentMount = mountRef.current;

    // Scene setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1f2937); // bg-gray-800
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(75, currentMount.clientWidth / currentMount.clientHeight, 0.1, 2000);
    camera.position.set(0, 150, 250);
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    rendererRef.current = renderer;
    currentMount.appendChild(renderer.domElement);

    // Controls
    const orbitControls = new OrbitControls(camera, renderer.domElement);
    orbitControls.enableDamping = true;
    controlsRef.current.orbit = orbitControls;
    
    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
    directionalLight.position.set(100, 100, 100);
    scene.add(directionalLight);
    const directionalLight2 = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight2.position.set(-100, -100, -50);
    scene.add(directionalLight2);
    
    // Animation loop
    const animate = () => {
      requestAnimationFrame(animate);
      orbitControls.update();
      renderer.render(scene, camera);
    };
    animate();

    // Handle resize
    const handleResize = () => {
      if (!rendererRef.current || !cameraRef.current || !mountRef.current) return;
      cameraRef.current.aspect = mountRef.current.clientWidth / mountRef.current.clientHeight;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    };
    window.addEventListener('resize', handleResize);
    
    const onPointerDown = (event: PointerEvent) => {
        if (!renderer.domElement.parentElement || !cameraRef.current) return;

        const activeTransform = controlsRef.current.transforms.find(tc => tc.dragging);
        if (activeTransform) {
            return;
        }

        const rect = renderer.domElement.getBoundingClientRect();
        const mouse = new THREE.Vector2();
        mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.current.setFromCamera(mouse, cameraRef.current);

        const intersects = raycaster.current.intersectObjects(objectsRef.current, false);

        if (intersects.length > 0) {
            const objectIndex = intersects[0].object.userData.index;
            setSelectedObject(objectIndex);
        } else {
            setSelectedObject(null);
        }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Control') {
        setIsCtrlPressed(true);
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Control') {
        setIsCtrlPressed(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      if (renderer.domElement) {
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      }
      controlsRef.current.transforms.forEach(tc => {
        tc.dispose();
        scene.remove(tc);
      });
      controlsRef.current.transforms = [];
      objectsRef.current = [];
      if (currentMount && renderer.domElement) {
        currentMount.removeChild(renderer.domElement);
      }
      orbitControls.dispose();
    };
  }, [setSelectedObject]);

  React.useEffect(() => {
    const orbit = controlsRef.current.orbit;
    if (orbit) {
      const isTransforming = controlsRef.current.transforms.some(tc => tc.dragging);
      orbit.enabled = !isTransforming && (selectedObjectIndex === null || isCtrlPressed);
    }
  }, [selectedObjectIndex, isCtrlPressed]);

  // Effect for updating build plate and camera based on printer
  React.useEffect(() => {
    if (!sceneRef.current || !controlsRef.current.orbit) return;
    const scene = sceneRef.current;

    // Remove old build plate
    const oldPlate = scene.getObjectByName("buildPlate");
    if (oldPlate) scene.remove(oldPlate);
    const oldGrid = scene.getObjectByName("gridHelper");
    if (oldGrid) scene.remove(oldGrid);
    
    const { width, depth, height } = printer.buildVolume;

    // Build plate
    const plateGeometry = new THREE.BoxGeometry(width, 2, depth);
    const plateMaterial = new THREE.MeshStandardMaterial({ color: 0x4a5568, roughness: 0.8 });
    const buildPlate = new THREE.Mesh(plateGeometry, plateMaterial);
    buildPlate.position.set(0, -1, 0);
    buildPlate.name = "buildPlate";
    scene.add(buildPlate);

    const gridHelper = new THREE.GridHelper(Math.max(width, depth), Math.max(width, depth) / 10, 0x0ea5e9, 0x374151);
    gridHelper.position.set(0, 0.1, 0);
    gridHelper.name = "gridHelper";
    scene.add(gridHelper);

    // update camera
    const maxDim = Math.max(width, depth);
    controlsRef.current.orbit.object.position.set(width / 2, height / 2, maxDim);
    controlsRef.current.orbit.target.set(0, 0, 0);

  }, [printer]);

  // Effect for loading models
  React.useEffect(() => {
    if (!sceneRef.current || !mountRef.current || !cameraRef.current) return;
    const scene = sceneRef.current;
    const { orbit } = controlsRef.current;
    
    // Clear previous models and controls
    controlsRef.current.transforms.forEach(tc => {
        tc.dispose();
        scene.remove(tc);
    });
    controlsRef.current.transforms = [];
    objectsRef.current.forEach(obj => scene.remove(obj));
    objectsRef.current = [];
    setSelectedObject(null);

    if (files.length > 0) {
      setAppState("loading_model");
      const loadedGeometries: THREE.BufferGeometry[] = [];
      const promises = files.map(file => new Promise<THREE.BufferGeometry>((resolve, reject) => {
        const fileURL = URL.createObjectURL(file);
        const fileType = file.name.split('.').pop()?.toLowerCase();
        const loader = fileType === 'stl' ? new STLLoader() : new OBJLoader();
        
        loader.load(fileURL, 
          (geometryOrObject) => {
            URL.revokeObjectURL(fileURL);
            const geometry = geometryOrObject instanceof THREE.BufferGeometry ? geometryOrObject : (geometryOrObject as THREE.Group).children[0].geometry;
            resolve(geometry);
          }, 
          undefined, 
          (error) => {
            URL.revokeObjectURL(fileURL);
            console.error('An error happened during loading:', error);
            reject("Failed to load a 3D model. The file might be corrupted.");
          }
        );
      }));

      Promise.all(promises).then(geometries => {
        geometries.forEach((geometry, index) => {
          const material = new THREE.MeshStandardMaterial({
              color: 0x0ea5e9, // accent-blue-500
              metalness: 0.1,
              roughness: 0.5,
          });

          geometry.computeBoundingBox();
          const mesh = new THREE.Mesh(geometry, material);
          const box = new THREE.Box3().setFromObject(mesh);
          const center = new THREE.Vector3();
          box.getCenter(center);
          mesh.position.sub(center); // Center geometry at origin

          mesh.userData = { index };
          scene.add(mesh);
          objectsRef.current.push(mesh);
          
          const transformControls = new TransformControls(cameraRef.current!, mountRef.current!);
          transformControls.attach(mesh);
          transformControls.addEventListener('dragging-changed', (event) => {
            orbit.enabled = !event.value;
          });

          transformControls.addEventListener('objectChange', () => {
             if (transformControls.mode === 'scale' && selectedObjectIndex === index) {
                const scale = mesh.scale.x;
                setScaleValue(Math.round(scale * 100));
            }
          });
          
          transformControls.visible = false;
          scene.add(transformControls);
          controlsRef.current.transforms.push(transformControls);
        });

        onModelLoad(geometries);
      }).catch(err => {
        onModelError(err);
      });
    }
  }, [files, printer, onModelError, onModelLoad, setAppState, setSelectedObject]);

  // Effect for managing transform controls visibility and mode based on selection
  React.useEffect(() => {
    setSelectedObject(selectedObjectIndex);
  }, [selectedObjectIndex, transformMode, setSelectedObject]);


  // Effect for handling scaling from the slider
  const handleScaleChange = (value: number[]) => {
      const newScale = value[0];
      setScaleValue(newScale);
      if (selectedObjectIndex !== null) {
          const object = objectsRef.current[selectedObjectIndex];
          const scaleFactor = newScale / 100;
          object.scale.set(scaleFactor, scaleFactor, scaleFactor);
          // We need to re-calculate geometry for volume etc.
          // A simple way is to create a new scaled geometry
          const scaledGeometry = object.geometry.clone();
          scaledGeometry.scale(scaleFactor, scaleFactor, scaleFactor);

          // This is a bit of a hack, we should update onModelLoad to accept updated geometries
          // For now, let's just log it
          console.log("Slider scaled, new scale factor:", scaleFactor);
      }
  };
  
  const rotateSelectedObject = (axis: 'x' | 'y' | 'z', degrees: number) => {
    if (selectedObjectIndex === null) return;
    const object = objectsRef.current[selectedObjectIndex];
    const radians = THREE.MathUtils.degToRad(degrees);

    const axisVector = new THREE.Vector3();
    if(axis === 'x') axisVector.set(1,0,0);
    if(axis === 'y') axisVector.set(0,1,0);
    if(axis === 'z') axisVector.set(0,0,1);

    object.rotateOnWorldAxis(axisVector, radians);
  }


  return (
    <Card className="h-full w-full flex flex-col">
        <CardContent className="p-0 flex-grow relative">
            <div ref={mountRef} className="h-full w-full rounded-lg overflow-hidden" />
            
            {files.length > 0 && (
              <div className="absolute top-2 left-2 flex flex-col gap-2">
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
                
                {selectedObjectIndex !== null && transformMode === 'scale' && (
                    <div className="bg-background/50 backdrop-blur-sm rounded-md p-2 space-y-2 w-48">
                        <Label htmlFor="scale-slider" className="flex items-center gap-2 text-xs">
                           <Scale className="h-4 w-4" /> Uniform Scale: {scaleValue}%
                        </Label>
                        <div className="flex items-center gap-2">
                            <Shrink className="h-4 w-4" />
                            <Slider
                                id="scale-slider"
                                min={10}
                                max={200}
                                step={1}
                                value={[scaleValue]}
                                onValueChange={handleScaleChange}
                            />
                            <Expand className="h-4 w-4" />
                        </div>
                    </div>
                )}
                
                {selectedObjectIndex !== null && transformMode === 'rotate' && (
                  <div className="bg-background/50 backdrop-blur-sm rounded-md p-2 space-y-2 w-48">
                      <Label className="flex items-center gap-2 text-xs">
                         <Rotate3d className="h-4 w-4" /> Rotate 90°
                      </Label>
                      <div className="grid grid-cols-3 gap-2">
                        <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => rotateSelectedObject('x', 90)}>X</Button>
                        <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => rotateSelectedObject('y', 90)}>Y</Button>
                        <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => rotateSelectedObject('z', 90)}>Z</Button>
                      </div>
                  </div>
                )}
              </div>
            )}

            {!files.length && (
                <div className="absolute inset-0 flex items-center justify-center bg-card/80 backdrop-blur-sm pointer-events-none">
                    <div className="text-center text-muted-foreground">
                        <ZoomIn className="mx-auto h-12 w-12" />
                        <p className="mt-2 font-semibold">Upload model(s) to see them here</p>
                        <p className="text-sm">Use your mouse to rotate, pan, and zoom.</p>
                    </div>
                </div>
            )}
        </CardContent>
    </Card>
  );
};
