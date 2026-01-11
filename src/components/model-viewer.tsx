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
  
  const sceneRef = React.useRef<THREE.Scene>();
  const cameraRef = React.useRef<THREE.PerspectiveCamera>();
  const rendererRef = React.useRef<THREE.WebGLRenderer>();
  const controlsRef = React.useRef<{ orbit: OrbitControls, transforms: TransformControls[] }>();
  const objectsRef = React.useRef<THREE.Mesh[]>([]);
  const raycasterRef = React.useRef<THREE.Raycaster>();

  const [selectedObjectIndex, setSelectedObjectIndex] = React.useState<number | null>(null);
  const [scaleValue, setScaleValue] = React.useState(100);
  const [isCtrlPressed, setIsCtrlPressed] = React.useState(false);

  // Initialization effect
  React.useEffect(() => {
    const currentMount = mountRef.current;
    if (!currentMount) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1f2937);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(75, currentMount.clientWidth / currentMount.clientHeight, 0.1, 2000);
    camera.position.set(0, 150, 250);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    currentMount.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const orbitControls = new OrbitControls(camera, renderer.domElement);
    orbitControls.enableDamping = true;
    
    controlsRef.current = { orbit: orbitControls, transforms: [] };
    raycasterRef.current = new THREE.Raycaster();

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
    directionalLight.position.set(100, 100, 100);
    scene.add(directionalLight);
    const directionalLight2 = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight2.position.set(-100, -100, -50);
    scene.add(directionalLight2);
    
    let animationFrameId: number;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      orbitControls.update();
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!renderer || !camera || !currentMount) return;
      camera.aspect = currentMount.clientWidth / currentMount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    const onPointerDown = (event: PointerEvent) => {
        if (!renderer.domElement.parentElement || !cameraRef.current || !raycasterRef.current) return;

        const activeTransform = controlsRef.current?.transforms.find(tc => tc.dragging);
        if (activeTransform) return;

        const rect = renderer.domElement.getBoundingClientRect();
        const mouse = new THREE.Vector2();
        mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        raycasterRef.current.setFromCamera(mouse, cameraRef.current);

        const intersects = raycasterRef.current.intersectObjects(objectsRef.current, false);

        if (intersects.length > 0) {
            const objectIndex = intersects[0].object.userData.index;
            setSelectedObjectIndex(objectIndex);
        } else {
            setSelectedObjectIndex(null);
        }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    const handleKeyDown = (e: KeyboardEvent) => (e.key === 'Control') && setIsCtrlPressed(true);
    const handleKeyUp = (e: KeyboardEvent) => (e.key === 'Control') && setIsCtrlPressed(false);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      controlsRef.current?.transforms.forEach(tc => { tc.dispose(); scene.remove(tc); });
      orbitControls.dispose();
      cancelAnimationFrame(animationFrameId);
      if (currentMount && renderer.domElement) {
        currentMount.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Effect for updating selection and controls
  React.useEffect(() => {
    const selectedColor = new THREE.Color(0x22c55e); // green-500
    const defaultColor = new THREE.Color(0x0ea5e9); // sky-500

    objectsRef.current.forEach((mesh, i) => {
      (mesh.material as THREE.MeshStandardMaterial).color.set(i === selectedObjectIndex ? selectedColor : defaultColor);
    });

    controlsRef.current?.transforms.forEach((tc, i) => {
      if (i === selectedObjectIndex) {
        tc.visible = true;
        tc.enabled = true;
        tc.setMode(transformMode);
        tc.setRotationSnap(transformMode === 'rotate' ? THREE.MathUtils.degToRad(45) : null);
      } else {
        tc.visible = false;
        tc.enabled = false;
      }
    });

    if (selectedObjectIndex !== null) {
      const selectedObject = objectsRef.current[selectedObjectIndex];
      if (selectedObject) {
        setScaleValue(Math.round(selectedObject.scale.x * 100));
      }
    }
  }, [selectedObjectIndex, transformMode]);
  
  // Effect to manage orbit controls based on interactions
  React.useEffect(() => {
    if (!controlsRef.current) return;
    const { orbit } = controlsRef.current;
    const isTransforming = controlsRef.current.transforms.some(tc => tc.dragging);
    orbit.enabled = !isTransforming && (selectedObjectIndex === null || isCtrlPressed);
  }, [selectedObjectIndex, isCtrlPressed]);

  // Effect for updating build plate
  React.useEffect(() => {
    if (!sceneRef.current || !controlsRef.current) return;
    const scene = sceneRef.current;
    
    const oldPlate = scene.getObjectByName("buildPlate");
    if (oldPlate) scene.remove(oldPlate);
    const oldGrid = scene.getObjectByName("gridHelper");
    if (oldGrid) scene.remove(oldGrid);
    
    const { width, depth, height } = printer.buildVolume;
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

    const maxDim = Math.max(width, depth);
    controlsRef.current.orbit.object.position.set(width / 2, height, maxDim * 1.2);
    controlsRef.current.orbit.target.set(0, 0, 0);
    controlsRef.current.orbit.update();
  }, [printer]);

  // Effect for loading models
  React.useEffect(() => {
    if (!sceneRef.current || !cameraRef.current || !mountRef.current || !controlsRef.current) return;
    const scene = sceneRef.current;
    const camera = cameraRef.current;
    const mount = mountRef.current;
    
    // Clear previous models and controls
    controlsRef.current.transforms.forEach(tc => { tc.detach(); scene.remove(tc); tc.dispose(); });
    controlsRef.current.transforms = [];
    objectsRef.current.forEach(obj => scene.remove(obj));
    objectsRef.current = [];
    setSelectedObjectIndex(null);

    if (files.length === 0) {
      onModelLoad([]);
      return;
    }

    setAppState("loading_model");
    const promises = files.map(file => new Promise<THREE.BufferGeometry>((resolve, reject) => {
      const fileURL = URL.createObjectURL(file);
      const loader = file.name.toLowerCase().endsWith('.stl') ? new STLLoader() : new OBJLoader();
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
      const newObjects: THREE.Mesh[] = [];
      const newTransformControls: TransformControls[] = [];
      
      geometries.forEach((geometry, index) => {
        const material = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.1, roughness: 0.5 });
        geometry.computeBoundingBox();
        const mesh = new THREE.Mesh(geometry, material);
        const box = new THREE.Box3().setFromObject(mesh);
        box.getCenter(mesh.position).multiplyScalar(-1);
        mesh.userData = { index };
        scene.add(mesh);
        newObjects.push(mesh);
        
        const transformControls = new TransformControls(camera, mount);
        transformControls.attach(mesh);
        transformControls.addEventListener('dragging-changed', (event) => {
          if (controlsRef.current) controlsRef.current.orbit.enabled = !event.value;
        });
        transformControls.addEventListener('objectChange', () => {
           if (transformControls.mode === 'scale' && selectedObjectIndex === index) {
              const scale = mesh.scale.x;
              setScaleValue(Math.round(scale * 100));
          }
        });
        transformControls.visible = false;
        transformControls.enabled = false;
        scene.add(transformControls);
        newTransformControls.push(transformControls);
      });
      
      objectsRef.current = newObjects;
      if (controlsRef.current) {
        controlsRef.current.transforms = newTransformControls;
      }

      onModelLoad(geometries);
    }).catch(err => {
      onModelError(err);
    });
  }, [files, printer.name]); // Re-load models if printer changes

  const handleScaleChange = (value: number[]) => {
      const newScale = value[0];
      setScaleValue(newScale);
      if (selectedObjectIndex !== null) {
          const object = objectsRef.current[selectedObjectIndex];
          const scaleFactor = newScale / 100;
          object.scale.set(scaleFactor, scaleFactor, scaleFactor);
          // Trigger a manual update to recalculate everything if needed.
          // This is a simplified approach. A more robust solution might involve a "recalculate" button.
          // For now, we assume on-the-fly calculation is fast enough.
          onModelLoad(objectsRef.current.map(obj => obj.geometry));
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

    