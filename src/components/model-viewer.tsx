"use client";

import * as React from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { TransformControls } from "three/examples/jsm/controls/TransformControls.js";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";
import { Move, Scale, Shrink, Expand, Layers, Rotate3d } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import type { Printer } from "@/lib/types";
import { Button } from "./ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./ui/tooltip";
import { Input } from "./ui/input";

interface ModelViewerProps {
  files: File[];
  onModelLoad: (geometries: THREE.BufferGeometry[]) => void;
  onModelError: (error: string) => void;
  setAppState: (state: "idle" | "loading_model" | "processing_model" | "ready" | "error") => void;
  printer: Printer;
}

export const ModelViewer: React.FC<ModelViewerProps> = ({ files, onModelLoad, onModelError, setAppState, printer }) => {
  const mountRef = React.useRef<HTMLDivElement>(null);
  const [transformMode, setTransformMode] = React.useState<"translate" | "scale">("translate");
  
  const sceneRef = React.useRef<THREE.Scene>();
  const cameraRef = React.useRef<THREE.PerspectiveCamera>();
  const rendererRef = React.useRef<THREE.WebGLRenderer>();
  const controlsRef = React.useRef<{ orbit: OrbitControls, transform: TransformControls | null }>();
  const objectsRef = React.useRef<THREE.Mesh[]>([]);
  const raycasterRef = React.useRef<THREE.Raycaster>();

  const [selectedObject, setSelectedObject] = React.useState<THREE.Mesh | null>(null);
  const [scaleValue, setScaleValue] = React.useState(100);
  const [rotationValues, setRotationValues] = React.useState({ x: 0, y: 0, z: 0 });

  const notifyModelUpdate = React.useCallback(() => {
    if (objectsRef.current.length > 0) {
      onModelLoad(objectsRef.current.map(obj => obj.geometry.clone().applyMatrix4(obj.matrixWorld)));
    } else {
      onModelLoad([]);
    }
  }, [onModelLoad]);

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
    
    controlsRef.current = { orbit: orbitControls, transform: null };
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
        if (!rendererRef.current?.domElement.parentElement || !cameraRef.current || !raycasterRef.current) return;
        
        const isTransforming = controlsRef.current?.transform?.dragging;
        if(isTransforming) return;

        const rect = rendererRef.current.domElement.getBoundingClientRect();
        const mouse = new THREE.Vector2();
        mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        raycasterRef.current.setFromCamera(mouse, cameraRef.current);

        const intersects = raycasterRef.current.intersectObjects(objectsRef.current, false);

        if (intersects.length > 0) {
            const object = intersects[0].object as THREE.Mesh;
            setSelectedObject(object);
        } else {
            setSelectedObject(null);
        }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    
    return () => {
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      controlsRef.current?.transform?.dispose();
      orbitControls.dispose();
      cancelAnimationFrame(animationFrameId);
      if (currentMount && renderer.domElement) {
        currentMount.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Effect for updating selection and controls
  React.useEffect(() => {
      if (!sceneRef.current || !cameraRef.current || !rendererRef.current || !controlsRef.current) return;
      const scene = sceneRef.current;
      const camera = cameraRef.current;
      const renderer = rendererRef.current;
      const { orbit } = controlsRef.current;
  
      const selectedColor = new THREE.Color(0x22c55e); // green-500
      const defaultColor = new THREE.Color(0x0ea5e9); // sky-500
  
      objectsRef.current.forEach(mesh => {
          (mesh.material as THREE.MeshStandardMaterial).color.set(mesh === selectedObject ? selectedColor : defaultColor);
      });
  
      if (controlsRef.current.transform) {
          controlsRef.current.transform.detach();
          scene.remove(controlsRef.current.transform);
          controlsRef.current.transform.dispose();
          controlsRef.current.transform = null;
      }
  
      if (selectedObject) {
          const transformControls = new TransformControls(camera, renderer.domElement);
          transformControls.attach(selectedObject);
          transformControls.setMode(transformMode);
          
          transformControls.addEventListener('dragging-changed', (event) => {
            orbit.enabled = !event.value;
          });
          
          transformControls.addEventListener('objectChange', () => {
            if (transformControls.mode === 'scale') {
                const scale = selectedObject.scale.x;
                setScaleValue(Math.round(scale * 100));
            }
            const box = new THREE.Box3().setFromObject(selectedObject);
            if (box.min.y < 0) {
                selectedObject.position.y -= box.min.y;
            }
            notifyModelUpdate();
          });

          scene.add(transformControls);
          controlsRef.current.transform = transformControls;
          setScaleValue(Math.round(selectedObject.scale.x * 100));
          
          const euler = new THREE.Euler().setFromQuaternion(selectedObject.quaternion, 'XYZ');
          setRotationValues({
              x: THREE.MathUtils.radToDeg(euler.x),
              y: THREE.MathUtils.radToDeg(euler.y),
              z: THREE.MathUtils.radToDeg(euler.z),
          });

      } else {
        if(orbit) orbit.enabled = true;
      }
  
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedObject, transformMode]);
  
  
  // Effect for updating build plate
  React.useEffect(() => {
    if (!sceneRef.current || !controlsRef.current) return;
    const scene = sceneRef.current;
    
    const oldPlate = scene.getObjectByName("buildPlate");
    if (oldPlate) scene.remove(oldPlate);
    const oldGrid = scene.getObjectByName("gridHelper");
    if (oldGrid) scene.remove(oldGrid);
    
    const { width, depth } = printer.buildVolume;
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

    notifyModelUpdate();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [printer]);

  // Effect for loading models
  React.useEffect(() => {
    if (!sceneRef.current || !cameraRef.current) return;
    const scene = sceneRef.current;
    
    if (controlsRef.current?.transform) {
      controlsRef.current.transform.detach();
      scene.remove(controlsRef.current.transform);
      controlsRef.current.transform.dispose();
      controlsRef.current.transform = null;
    }
    objectsRef.current.forEach(obj => scene.remove(obj));
    objectsRef.current = [];
    setSelectedObject(null);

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
      const loadedGeometries: THREE.BufferGeometry[] = [];
      
      const boundingBox = new THREE.Box3();
      geometries.forEach(geometry => {
        geometry.center(); 
        const material = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.1, roughness: 0.5 });
        const mesh = new THREE.Mesh(geometry, material);
        scene.add(mesh);
        
        mesh.updateMatrixWorld();
        const box = new THREE.Box3().setFromObject(mesh);
        if (box.min.y < 0) {
            mesh.position.y -= box.min.y;
        }

        newObjects.push(mesh);
        loadedGeometries.push(geometry.clone().applyMatrix4(mesh.matrixWorld));
        boundingBox.expandByObject(mesh);
      });
      
      objectsRef.current = newObjects;
      
      const center = new THREE.Vector3();
      boundingBox.getCenter(center);
      const size = new THREE.Vector3();
      boundingBox.getSize(size);
      
      const maxDim = Math.max(size.x, size.y, size.z);
      const fitHeightDistance = maxDim / (2 * Math.atan(Math.PI * cameraRef.current!.fov / 360));
      const fitWidthDistance = fitHeightDistance / cameraRef.current!.aspect;
      const distance = 1.5 * Math.max(fitHeightDistance, fitWidthDistance);

      if (cameraRef.current && controlsRef.current) {
        cameraRef.current.position.copy(center).add(new THREE.Vector3(0, 0, distance));
        cameraRef.current.lookAt(center);
        controlsRef.current.orbit.target.copy(center);
      }
      
      onModelLoad(loadedGeometries);
    }).catch(err => {
      onModelError(err);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [files, printer.name]);

  const handleScaleChange = (value: number[]) => {
      const newScale = value[0];
      setScaleValue(newScale);
      if (selectedObject) {
          const scaleFactor = newScale / 100;
          selectedObject.scale.set(scaleFactor, scaleFactor, scaleFactor);
          
          selectedObject.updateMatrixWorld();
          const box = new THREE.Box3().setFromObject(selectedObject);
          if (box.min.y < 0) {
              selectedObject.position.y -= box.min.y;
          }
          notifyModelUpdate();
      }
  };
  
  const handleRotationChange = (axis: 'x' | 'y' | 'z', value: number) => {
    if (!selectedObject) return;

    const clampedValue = Math.max(0, Math.min(360, value));

    const newRotationValues = { ...rotationValues, [axis]: clampedValue };
    setRotationValues(newRotationValues);

    const euler = new THREE.Euler(
        THREE.MathUtils.degToRad(newRotationValues.x),
        THREE.MathUtils.degToRad(newRotationValues.y),
        THREE.MathUtils.degToRad(newRotationValues.z),
        'XYZ'
    );
    selectedObject.setRotationFromEuler(euler);
    
    selectedObject.updateMatrixWorld();
    const box = new THREE.Box3().setFromObject(selectedObject);
    if (box.min.y < 0) {
        selectedObject.position.y -= box.min.y;
    }
    
    notifyModelUpdate();
  };

  const alignToBed = () => {
    if (!selectedObject) return;
    const geometry = selectedObject.geometry;
    const position = geometry.attributes.position as THREE.BufferAttribute;
    if (!position) return;
  
    const faces = new Map<string, { normal: THREE.Vector3, area: number, vertices: THREE.Vector3[] }>();
    const tempNormal = new THREE.Vector3();
    const vA = new THREE.Vector3();
    const vB = new THREE.Vector3();
    const vC = new THREE.Vector3();
  
    for (let i = 0; i < position.count; i += 3) {
      vA.fromBufferAttribute(position, i);
      vB.fromBufferAttribute(position, i + 1);
      vC.fromBufferAttribute(position, i + 2);
  
      vA.applyMatrix4(selectedObject.matrixWorld);
      vB.applyMatrix4(selectedObject.matrixWorld);
      vC.applyMatrix4(selectedObject.matrixWorld);
  
      tempNormal.copy(vB).sub(vA).cross(vC.sub(vA)).normalize();
  
      const key = `${Math.round(tempNormal.x*1000)},${Math.round(tempNormal.y*1000)},${Math.round(tempNormal.z*1000)}`;
      const area = new THREE.Triangle(vA, vB, vC).getArea();
      
      if (!faces.has(key)) {
        faces.set(key, { normal: tempNormal.clone(), area: 0, vertices: [] });
      }
      const faceData = faces.get(key)!;
      faceData.area += area;
      faceData.vertices.push(vA.clone(), vB.clone(), vC.clone());
    }
  
    let largestArea = 0;
    let bestFaceNormal: THREE.Vector3 | null = null;
  
    for (const [, faceData] of faces) {
      if (faceData.area > largestArea) {
        largestArea = faceData.area;
        bestFaceNormal = faceData.normal;
      }
    }
  
    if (bestFaceNormal) {
      const targetNormal = new THREE.Vector3(0, 1, 0); 
      const quaternion = new THREE.Quaternion().setFromUnitVectors(bestFaceNormal, targetNormal);
      
      selectedObject.quaternion.premultiply(quaternion);

      selectedObject.updateMatrixWorld();
      const box = new THREE.Box3().setFromObject(selectedObject);
      selectedObject.position.y -= box.min.y; 
      
      notifyModelUpdate();
    }
  };
  

  const RotationAxisControl = ({ axis }: { axis: 'x' | 'y' | 'z' }) => {
    const value = rotationValues[axis];
    
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Label htmlFor={`rot-${axis}-input`} className="text-xs uppercase w-4 text-center">{axis}:</Label>
          <Input 
            id={`rot-${axis}-input`}
            type="number"
            className="h-8 w-20"
            value={value.toFixed(0)}
            onChange={(e) => handleRotationChange(axis, parseInt(e.target.value) || 0)}
            onBlur={(e) => handleRotationChange(axis, Math.max(0, Math.min(360, parseInt(e.target.value) || 0)))}
            min={0}
            max={360}
          />
          <span className="text-xs">°</span>
        </div>
        <Slider value={[value]} onValueChange={(v) => handleRotationChange(axis, v[0])} max={360} step={1} />
        <div className="flex gap-1">
          {[90, 180, 270].map(angle => (
            <Button key={angle} size="sm" variant="outline" className="h-6 px-2 text-xs" onClick={() => handleRotationChange(axis, angle)}>
              {angle}°
            </Button>
          ))}
        </div>
      </div>
    );
  };


  return (
    <Card className="h-full w-full flex flex-col">
        <CardContent className="p-0 flex-grow relative">
            <div ref={mountRef} className="h-full w-full rounded-lg overflow-hidden" />
            
            {files.length > 0 && (
              <TooltipProvider>
              <div className="absolute top-2 left-2 flex flex-col gap-2">
                <ToggleGroup type="single" value={transformMode} onValueChange={(value: "translate" | "scale") => value && setTransformMode(value)} className="bg-background/50 backdrop-blur-sm rounded-md p-1">
                  <ToggleGroupItem id="translate-btn" value="translate" aria-label="Translate">
                    <Move className="h-4 w-4" />
                  </ToggleGroupItem>
                  <ToggleGroupItem id="scale-btn" value="scale" aria-label="Scale">
                    <Scale className="h-4 w-4" />
                  </ToggleGroupItem>
                </ToggleGroup>
                
                {selectedObject && (
                  <div className="bg-background/50 backdrop-blur-sm rounded-md p-2 space-y-4 w-56">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button size="icon" variant="outline" className="h-8 w-8" onClick={alignToBed}>
                          <Layers className="h-4 w-4"/>
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="right">
                        <p>Align to Bed</p>
                      </TooltipContent>
                    </Tooltip>
                      
                    {transformMode === 'scale' && (
                      <div className="space-y-2">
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
                    
                    <div className="space-y-3">
                        <Label className="flex items-center gap-2 text-xs">
                            <Rotate3d className="h-4 w-4" /> Rotation
                        </Label>
                        <RotationAxisControl axis="x" />
                        <RotationAxisControl axis="y" />
                        <RotationAxisControl axis="z" />
                    </div>

                  </div>
                )}
              </div>
              </TooltipProvider>
            )}

            {!files.length && (
                <div className="absolute inset-0 flex items-center justify-center bg-card/80 backdrop-blur-sm pointer-events-none">
                    <div className="text-center text-muted-foreground">
                        <p className="mt-2 font-semibold">Upload model(s) to see them here</p>
                        <p className="text-sm">Use your mouse to rotate, pan, and zoom.</p>
                    </div>
                </div>
            )}
        </CardContent>
    </Card>
  );
};
