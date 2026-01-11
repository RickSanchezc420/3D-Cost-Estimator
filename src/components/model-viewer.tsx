"use client";

import * as React from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { TransformControls } from "three/examples/jsm/controls/TransformControls.js";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";
import { ThreeMFLoader } from "three/examples/jsm/loaders/3MFLoader.js";
import { Move, Scale, Layers, Rotate3d, Trash2, Undo2 } from "lucide-react";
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
  onFilesUpdate: (files: File[]) => void;
  onModelUpdate: (geometries: THREE.BufferGeometry[], objects: THREE.Mesh[]) => void;
  onModelError: (error: string) => void;
  setAppState: (state: "idle" | "loading_model" | "processing_model" | "ready" | "error") => void;
  printer: Printer;
  objectsRef: React.MutableRefObject<THREE.Mesh[]>;
}

type InitialTransform = {
    position: THREE.Vector3;
    quaternion: THREE.Quaternion;
    scale: THREE.Vector3;
};

const DEFAULT_COLOR = new THREE.Color(0x0ea5e9); // sky-500
const SELECTED_COLOR = new THREE.Color(0x22c55e); // green-500

export const ModelViewer: React.FC<ModelViewerProps> = ({ files, onFilesUpdate, onModelUpdate, onModelError, setAppState, printer, objectsRef }) => {
  const mountRef = React.useRef<HTMLDivElement>(null);
  const [transformMode, setTransformMode] = React.useState<"translate" | "scale">("translate");
  
  const sceneRef = React.useRef<THREE.Scene>();
  const cameraRef = React.useRef<THREE.PerspectiveCamera>();
  const rendererRef = React.useRef<THREE.WebGLRenderer>();
  const controlsRef = React.useRef<{ orbit: OrbitControls, transform: TransformControls | null }>();
  const initialTransformsRef = React.useRef<Map<string, InitialTransform>>(new Map());
  const raycasterRef = React.useRef<THREE.Raycaster>();

  const [selectedObject, setSelectedObject] = React.useState<THREE.Mesh | null>(null);
  const [scaleValue, setScaleValue] = React.useState(100);
  const [rotationValues, setRotationValues] = React.useState({ x: 0, y: 0, z: 0 });

  const notifyModelUpdate = React.useCallback(() => {
    if (objectsRef.current.length > 0) {
      onModelUpdate(objectsRef.current.map(obj => obj.geometry), objectsRef.current);
    } else {
      onModelUpdate([], []);
    }
  }, [onModelUpdate, objectsRef]);
  
  const placeOnBed = React.useCallback((object: THREE.Mesh) => {
    object.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(object);
    object.position.y -= box.min.y;
    object.updateMatrixWorld(true);
    notifyModelUpdate();
  }, [notifyModelUpdate]);

  const alignToBed = React.useCallback((object: THREE.Mesh) => {
    const geometry = object.geometry.clone().applyMatrix4(object.matrixWorld);
    const position = geometry.attributes.position as THREE.BufferAttribute;
    if (!position) return;
  
    const faces = new Map<string, { normal: THREE.Vector3, area: number }>();
    const tempNormal = new THREE.Vector3();
    const vA = new THREE.Vector3();
    const vB = new THREE.Vector3();
    const vC = new THREE.Vector3();
  
    for (let i = 0; i < position.count; i += 3) {
      vA.fromBufferAttribute(position, i);
      vB.fromBufferAttribute(position, i + 1);
      vC.fromBufferAttribute(position, i + 2);
  
      tempNormal.copy(vB).sub(vA).cross(vC.sub(vA)).normalize();
  
      const key = `${Math.round(tempNormal.x*100)},${Math.round(tempNormal.y*100)},${Math.round(tempNormal.z*100)}`;
      const area = new THREE.Triangle(vA, vB, vC).getArea();
      
      if (!faces.has(key)) {
        faces.set(key, { normal: tempNormal.clone(), area: 0 });
      }
      const faceData = faces.get(key)!;
      faceData.area += area;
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
      const quat = new THREE.Quaternion().setFromUnitVectors(bestFaceNormal, targetNormal);
      object.quaternion.premultiply(quat);
      placeOnBed(object);
    }
  }, [placeOnBed]);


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
      if (!rendererRef.current || !cameraRef.current || !currentMount) return;
      cameraRef.current.aspect = currentMount.clientWidth / currentMount.clientHeight;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(currentMount.clientWidth, currentMount.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    const onPointerDown = (event: PointerEvent) => {
        if (!rendererRef.current || !cameraRef.current || !raycasterRef.current || !controlsRef.current || !objectsRef.current ) return;
        
        // Prevent selection when transform controls are being used
        if (controlsRef.current.transform && controlsRef.current.transform.dragging) return;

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
      if (currentMount && rendererRef.current?.domElement) {
        currentMount.removeChild(rendererRef.current.domElement);
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Effect for updating selection and controls
  React.useEffect(() => {
      const scene = sceneRef.current;
      const camera = cameraRef.current;
      const renderer = rendererRef.current;
      const controls = controlsRef.current;
      if (!scene || !camera || !renderer || !controls) return;
  
      objectsRef.current.forEach(mesh => {
          (mesh.material as THREE.MeshStandardMaterial).color.set(mesh === selectedObject ? SELECTED_COLOR : DEFAULT_COLOR);
      });
  
      if (controls.transform) {
          controls.transform.detach();
          scene.remove(controls.transform);
          controls.transform.dispose();
          controls.transform = null;
      }
  
      if (selectedObject) {
          const transformControls = new TransformControls(camera, renderer.domElement);
          transformControls.attach(selectedObject);
          transformControls.setMode(transformMode);
          transformControls.setRotationSnap(THREE.MathUtils.degToRad(15));
          
          transformControls.addEventListener('dragging-changed', (event) => {
            controls.orbit.enabled = !event.value;
            if (!event.value) { // dragging ended
              placeOnBed(selectedObject);
            }
          });
          
          transformControls.addEventListener('objectChange', () => {
            if (transformControls.mode === 'scale') {
                const scale = selectedObject.scale.x;
                setScaleValue(Math.round(scale * 100));
            } else if (transformControls.mode === 'rotate') {
                const euler = new THREE.Euler().setFromQuaternion(selectedObject.quaternion, 'XYZ');
                setRotationValues({
                    x: THREE.MathUtils.radToDeg(euler.x),
                    y: THREE.MathUtils.radToDeg(euler.y),
                    z: THREE.MathUtils.radToDeg(euler.z),
                });
            }
            notifyModelUpdate();
          });

          scene.add(transformControls);
          controls.transform = transformControls;
          
          setScaleValue(Math.round(selectedObject.scale.x * 100));
          const euler = new THREE.Euler().setFromQuaternion(selectedObject.quaternion, 'XYZ');
          setRotationValues({
              x: THREE.MathUtils.radToDeg(euler.x),
              y: THREE.MathUtils.radToDeg(euler.y),
              z: THREE.MathUtils.radToDeg(euler.z),
          });

      } else {
        if(controls.orbit) controls.orbit.enabled = true;
      }
      
      return () => {
        if(controls.transform) {
            controls.transform.removeEventListener('dragging-changed', () => {});
            controls.transform.removeEventListener('objectChange', () => {});
            controls.transform.dispose();
        }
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

    // Re-check all models against new build plate
    objectsRef.current.forEach(obj => placeOnBed(obj));
    notifyModelUpdate();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [printer]);

  // Effect for loading models
  React.useEffect(() => {
    if (!sceneRef.current || !cameraRef.current) return;
    const scene = sceneRef.current;
    const camera = cameraRef.current;

    const existingFileNames = new Set(objectsRef.current.map(obj => obj.name));
    const newFiles = files.filter(file => !existingFileNames.has(file.name));

    if (newFiles.length === 0) {
        if (objectsRef.current.length === 0 && files.length === 0) {
            onModelUpdate([], []);
        }
        return;
    }

    setAppState("loading_model");
    const promises = newFiles.map(file => new Promise<{geometry?: THREE.BufferGeometry, object3d?: THREE.Object3D, file: File}>((resolve, reject) => {
      const fileURL = URL.createObjectURL(file);
      const fileExt = file.name.toLowerCase().split('.').pop();
      let loader: STLLoader | OBJLoader | ThreeMFLoader;

      switch(fileExt) {
          case 'stl':
              loader = new STLLoader();
              break;
          case 'obj':
              loader = new OBJLoader();
              break;
          case '3mf':
              loader = new ThreeMFLoader();
              break;
          default:
              reject(`Unsupported file type: ${file.name}`);
              return;
      }
      
      loader.load(fileURL, 
        (result) => {
          URL.revokeObjectURL(fileURL);
          if (result instanceof THREE.BufferGeometry) { // STL
            resolve({ geometry: result, file });
          } else { // OBJ or 3MF
            resolve({ object3d: result, file });
          }
        }, 
        undefined, 
        (error) => {
          URL.revokeObjectURL(fileURL);
          console.error('An error happened during loading:', error);
          reject(`Failed to load ${file.name}. It might be corrupted.`);
        }
      );
    }));

    Promise.all(promises).then(loadedData => {
      const newObjects: THREE.Mesh[] = [];
      loadedData.forEach(({geometry, object3d, file}) => {
        const material = new THREE.MeshStandardMaterial({ color: DEFAULT_COLOR, metalness: 0.1, roughness: 0.5, side: THREE.DoubleSide });
        let mesh: THREE.Mesh;

        if (geometry) { // From STL
          geometry.center(); 
          mesh = new THREE.Mesh(geometry, material);
        } else if (object3d) { // From OBJ or 3MF
          const group = new THREE.Group();
          object3d.traverse((child) => {
              if ((child as THREE.Mesh).isMesh) {
                  const childMesh = child as THREE.Mesh;
                  childMesh.material = material;
                  group.add(childMesh.clone());
              }
          });
          
          // To make it behave like a single object, we merge geometries.
          // This is a simplification. For complex models, keeping them separate might be better.
          const geometries = group.children.map(c => (c as THREE.Mesh).geometry);
          if (geometries.length > 0) {
            // NOTE: This will lose individual mesh transforms within the 3MF.
            // A more complex solution would be to handle groups, but for volume calc, this is fine.
            const mergedGeometry = new THREE.BufferGeometry();
            const positions = [];
            for (const geom of geometries) {
              const posAttr = geom.toNonIndexed().getAttribute('position');
              for(let i=0; i<posAttr.count; i++) {
                const vec = new THREE.Vector3().fromBufferAttribute(posAttr, i);
                positions.push(vec.x, vec.y, vec.z);
              }
            }
            if(positions.length > 0) {
              mergedGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
            }
            mergedGeometry.center();
            mesh = new THREE.Mesh(mergedGeometry, material);
          } else {
            return;
          }
        } else {
          return;
        }
        
        mesh.name = file.name;

        initialTransformsRef.current.set(mesh.uuid, {
            position: mesh.position.clone(),
            quaternion: mesh.quaternion.clone(),
            scale: mesh.scale.clone(),
        });
        
        alignToBed(mesh);
        
        scene.add(mesh);
        newObjects.push(mesh);
        objectsRef.current.push(mesh);
      });
      
      if (objectsRef.current.length === newObjects.length) {
        const boundingBox = new THREE.Box3();
        newObjects.forEach(obj => {
          boundingBox.expandByObject(obj);
        });

        const center = new THREE.Vector3();
        boundingBox.getCenter(center);
        const size = new THREE.Vector3();
        boundingBox.getSize(size);
        
        const maxDim = Math.max(size.x, size.y, size.z);
        const fitHeightDistance = maxDim / (2 * Math.atan(Math.PI * camera.fov / 360));
        const fitWidthDistance = fitHeightDistance / camera.aspect;
        const distance = 1.5 * Math.max(fitHeightDistance, fitWidthDistance);

        if (controlsRef.current) {
          camera.position.copy(center).add(new THREE.Vector3(0, 0, distance));
          camera.lookAt(center);
          controlsRef.current.orbit.target.copy(center);
        }
      }
      
      notifyModelUpdate();
    }).catch(err => {
      onModelError(err);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [files]);

  const handleScaleChange = (value: number[]) => {
      const newScale = value[0];
      setScaleValue(newScale);
      if (selectedObject) {
          const scaleFactor = newScale / 100;
          selectedObject.scale.set(scaleFactor, scaleFactor, scaleFactor);
          placeOnBed(selectedObject);
      }
  };
  
  const handleRotationChange = (axis: 'x' | 'y' | 'z', value: number) => {
    if (!selectedObject) return;

    const newRotationValues = { ...rotationValues, [axis]: value };
    setRotationValues(newRotationValues);

    const euler = new THREE.Euler(
        THREE.MathUtils.degToRad(newRotationValues.x),
        THREE.MathUtils.degToRad(newRotationValues.y),
        THREE.MathUtils.degToRad(newRotationValues.z),
        'XYZ'
    );
    selectedObject.setRotationFromEuler(euler);
    placeOnBed(selectedObject);
  };

  const handleDelete = () => {
    if (!selectedObject || !sceneRef.current) return;

    sceneRef.current.remove(selectedObject);
    if(controlsRef.current?.transform) {
      controlsRef.current.transform.detach();
    }

    objectsRef.current = objectsRef.current.filter(obj => obj.uuid !== selectedObject.uuid);
    initialTransformsRef.current.delete(selectedObject.uuid);

    const updatedFiles = files.filter(f => f.name !== selectedObject.name);
    onFilesUpdate(updatedFiles);

    setSelectedObject(null);
    notifyModelUpdate();
  }

  const handleReset = () => {
    if (!selectedObject) return;
    const initialTransform = initialTransformsRef.current.get(selectedObject.uuid);
    if (initialTransform) {
        selectedObject.position.copy(initialTransform.position);
        selectedObject.quaternion.copy(initialTransform.quaternion);
        selectedObject.scale.copy(initialTransform.scale);
        
        alignToBed(selectedObject);
    }
  }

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
            value={Math.round(value)}
            onChange={(e) => handleRotationChange(axis, parseFloat(e.target.value) || 0)}
            min={0}
            max={360}
          />
          <span className="text-xs">°</span>
        </div>
        <Slider value={[value]} onValueChange={(v) => handleRotationChange(axis, v[0])} max={360} step={1} />
        <div className="flex gap-1">
          {[90, 180, 270].map(angle => (
            <Button key={angle} size="sm" variant="outline" className="h-6 px-2 text-xs" onClick={() => handleRotationChange(axis, (rotationValues[axis] + angle) % 360)}>
              +{angle}°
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
                    <div className="flex gap-2">
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => alignToBed(selectedObject)}>
                                    <Layers className="h-4 w-4"/>
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent side="right"><p>Align to Bed</p></TooltipContent>
                        </Tooltip>
                         <Tooltip>
                            <TooltipTrigger asChild>
                                <Button size="icon" variant="outline" className="h-8 w-8" onClick={handleReset}>
                                    <Undo2 className="h-4 w-4"/>
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent side="right"><p>Reset Object</p></TooltipContent>
                        </Tooltip>
                         <Tooltip>
                            <TooltipTrigger asChild>
                                <Button size="icon" variant="destructive" className="h-8 w-8" onClick={handleDelete}>
                                    <Trash2 className="h-4 w-4"/>
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent side="right"><p>Delete Object</p></TooltipContent>
                        </Tooltip>
                    </div>

                    {transformMode === 'scale' && (
                      <div className="space-y-2">
                          <Label htmlFor="scale-slider" className="flex items-center gap-2 text-xs">
                             <Scale className="h-4 w-4" /> Uniform Scale: {scaleValue}%
                          </Label>
                          <div className="flex items-center gap-2">
                              <Slider
                                  id="scale-slider"
                                  min={10}
                                  max={200}
                                  step={1}
                                  value={[scaleValue]}
                                  onValueChange={handleScaleChange}
                              />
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

    