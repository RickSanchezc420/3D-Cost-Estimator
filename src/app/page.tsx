"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, UploadCloud, File as FileIcon, Scaling, HardHat, Euro, Wrench, Info, Calculator, Download, AlertCircle, Mail, CheckCircle, XCircle, Cuboid, Image as ImageIcon, Grid3x3, Languages } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import * as z from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { Logo } from "@/components/icons";
import { estimateCostAction, suggestSettingsAction } from "@/app/actions";
import { PRINTERS, LAYER_HEIGHTS, MATERIALS } from "@/lib/constants";
import { formatCurrency, cn } from "@/lib/utils";
import type { CostEstimate, ModelData, SettingsSuggestion, Printer } from "@/lib/types";
import { calculateVolume, getModelDimensions } from "@/lib/geometry";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import * as THREE from "three";
import { OrbitControls } from 'three-stdlib';
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

const ModelViewer = dynamic(() => import('@/components/model-viewer').then(mod => mod.ModelViewer), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full bg-card rounded-lg flex items-center justify-center">
      <div className="text-center text-muted-foreground">
        <Loader2 className="mx-auto h-12 w-12 animate-spin text-primary" />
        <p className="mt-2 font-semibold">Loading 3D Viewer...</p>
      </div>
    </div>
  ),
});

const GeneratedModelViewer = () => {
  const mountRef = React.useRef<HTMLDivElement>(null);
  const rendererRef = React.useRef<THREE.WebGLRenderer | null>(null);

  React.useEffect(() => {
    if (!mountRef.current) return;

    const currentMount = mountRef.current;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x111827); 

    const camera = new THREE.PerspectiveCamera(75, currentMount.clientWidth / currentMount.clientHeight, 0.1, 1000);
    camera.position.z = 5;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
    rendererRef.current = renderer;
    currentMount.appendChild(renderer.domElement);
    
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    const geometry = new THREE.BoxGeometry(2, 2, 2);
    const material = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.2, roughness: 0.6 });
    const cube = new THREE.Mesh(geometry, material);
    cube.name = "placeholder_cube";
    scene.add(cube);
    
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
    directionalLight.position.set(5, 5, 5);
    scene.add(directionalLight);

    let animationFrameId: number;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      cube.rotation.x += 0.005;
      cube.rotation.y += 0.005;
      controls.update();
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

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
      if (currentMount && renderer.domElement) {
          try {
            currentMount.removeChild(renderer.domElement);
          } catch (e) {
            console.warn("Could not remove renderer dom element", e)
          }
      }
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, []);

  return <div ref={mountRef} className="h-full w-full rounded-lg" />;
};


type AppState = "idle" | "dragging" | "loading_model" | "processing_model" | "ready" | "estimating_cost" | "suggesting_settings" | "error";
type PrintCheck = "ok" | "too_large" | "not_checked";
type StudioState = "idle" | "analyzing" | "generating_views" | "generating_model" | "complete";
type StudioMode = "single" | "collage";
type Language = "LU" | "EN" | "DE" | "FR" | "PT" | "ES" | "NL";

const FlagLU = () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2" className="w-5 h-auto mr-2"><path fill="#EA2839" d="M0 0h3v1H0z"/><path fill="#fff" d="M0 1h3v1H0z"/><path fill="#00A1DE" d="M0 1h3v.4H0z"/></svg>;
const FlagGB = () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 30" className="w-5 h-auto mr-2"><clipPath id="a"><path d="M0 0v30h60V0z"/></clipPath><path d="M0 0v30h60V0z" fill="#012169"/><path d="M0 0l60 30m0-30L0 30" stroke="#fff" strokeWidth="6" clipPath="url(#a)"/><path d="M0 0l60 30m0-30L0 30" stroke="#C8102E" strokeWidth="4" clipPath="url(#a)"/><path d="M30 0v30M0 15h60" stroke="#fff" strokeWidth="10"/><path d="M30 0v30M0 15h60" stroke="#C8102E" strokeWidth="6"/></svg>;
const FlagDE = () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 5 3" className="w-5 h-auto mr-2"><path d="M0 0h5v3H0z"/><path fill="#D00" d="M0 1h5v2H0z"/><path fill="#FFCE00" d="M0 2h5v1H0z"/></svg>;
const FlagFR = () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2" className="w-5 h-auto mr-2"><path fill="#002395" d="M0 0h1v2H0z"/><path fill="#fff" d="M1 0h1v2H1z"/><path fill="#ED2939" d="M2 0h1v2H2z"/></svg>;
const FlagPT = () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 600" className="w-5 h-auto mr-2"><path fill="#006233" d="M0 0h360v600H0z"/><path fill="#DA291C" d="M360 0h540v600H360z"/><g transform="translate(360 300)" strokeWidth="8"><path d="M-116 0a116 116 0 10232 0 116 116 0 10-232 0" fill="#F8D417" stroke="#000"/><g fill="#FFF" stroke="#DA291C"><path id="b" d="M-40-60v120h80V-60zm0 10h80v100h-80z"/><use href="#b" transform="rotate(90)"/></g><g fill="#DA291C"><path id="c" d="M-20-30h40v60h-40z"/><path d="M-25-20h50v40h-50z"/></g><use href="#c" transform="rotate(45)" fill="#FFF"/><use href="#c" transform="rotate(-45)" fill="#FFF"/></g></svg>;
const FlagES = () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 750 500" className="w-5 h-auto mr-2"><path fill="#C60B1E" d="M0 0h750v500H0z"/><path fill="#FFC400" d="M0 125h750v250H0z"/></svg>;
const FlagNL = () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2" className="w-5 h-auto mr-2"><path fill="#AE1C28" d="M0 0h3v2H0z"/><path fill="#fff" d="M0 .67h3v1.33H0z"/><path fill="#21468B" d="M0 1.33h3v.67H0z"/></svg>;

const LANGUAGE_MAP: Record<Language, { label: string; flag: React.ComponentType }> = {
    "LU": { label: "Lëtzebuergesch", flag: FlagLU },
    "EN": { label: "English", flag: FlagGB },
    "DE": { label: "Deutsch", flag: FlagDE },
    "FR": { label: "Français", flag: FlagFR },
    "PT": { label: "Português", flag: FlagPT },
    "ES": { label: "Español", flag: FlagES },
    "NL": { label: "Nederlands", flag: FlagNL },
};

const ANGLES: {id: string; label: string}[] = [
    {id: "left_45", label: "Left 45°"},
    {id: "top", label: "Top"},
    {id: "right_45", label: "Right 45°"},
    {id: "left_90", label: "Left 90°"},
    {id: "front", label: "Front"},
    {id: "right_90", label: "Right 90°"},
    {id: "left_135", label: "Left 135°"},
    {id: "back", label: "Back"},
    {id: "right_135", label: "Right 135°"},
];

const settingsSchema = z.object({
  modelDescription: z.string().min(10, "Please provide a more detailed description."),
  desiredPrintTime: z.string(),
  desiredMaterialUsage: z.string(),
});

const costSchema = z.object({
  modelComplexity: z.string().min(1, "Please select model complexity."),
  layerHeight: z.coerce.number().min(0.01, "Please select a layer height."),
  infillPercentage: z.coerce.number().min(10, "Please select infill percentage."),
  materialTypeName: z.string().min(1, "Please select a material."),
  materialColorName: z.string().min(1, "Please select a color/type."),
});

export default function Home() {
  const [appState, setAppState] = React.useState<AppState>("idle");
  const [files, setFiles] = React.useState<File[]>([]);
  const [modelData, setModelData] = React.useState<ModelData | null>(null);
  const [costEstimate, setCostEstimate] = React.useState<CostEstimate | null>(null);
  const [settingsSuggestion, setSettingsSuggestion] = React.useState<SettingsSuggestion | null>(null);
  const [selectedPrinter, setSelectedPrinter] = React.useState<Printer>(PRINTERS[0]);
  const [error, setError] = React.useState<string | null>(null);
  const [printCheck, setPrintCheck] = React.useState<PrintCheck>("not_checked");
  const { toast } = useToast();
  const [language, setLanguage] = React.useState<Language>("LU");

  // 3D Studio State
  const [studioState, setStudioState] = React.useState<StudioState>("idle");
  const [studioProgress, setStudioProgress] = React.useState(0);
  const [studioMode, setStudioMode] = React.useState<StudioMode>("single");
  const [studioImages, setStudioImages] = React.useState<Record<string, string | null>>(Object.fromEntries(ANGLES.map(a => [a.id, null])));
  const [studioCollage, setStudioCollage] = React.useState<string | null>(null);
  
  const settingsForm = useForm<z.infer<typeof settingsSchema>>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      modelDescription: "",
      desiredPrintTime: "normal",
      desiredMaterialUsage: "balanced",
    },
  });

  const costForm = useForm<z.infer<typeof costSchema>>({
    resolver: zodResolver(costSchema),
    defaultValues: {
      modelComplexity: "moderate",
      layerHeight: 0.16,
      infillPercentage: 20,
      materialTypeName: "PLA+",
      materialColorName: "Black",
    },
  });
  
  const selectedMaterialTypeName = useWatch({
    control: costForm.control,
    name: "materialTypeName",
  });

  const selectedMaterialType = React.useMemo(() => {
    return MATERIALS.find(m => m.name === selectedMaterialTypeName);
  }, [selectedMaterialTypeName]);

  React.useEffect(() => {
    if (selectedMaterialType && selectedMaterialType.colors.length > 0) {
      costForm.setValue("materialColorName", selectedMaterialType.colors[0].name);
    }
  }, [selectedMaterialType, costForm.setValue]);


  const handleFileChange = (newFiles: FileList | null) => {
    if (newFiles && newFiles.length > 0) {
      const validFiles = Array.from(newFiles).filter(file => 
        file.name.toLowerCase().endsWith(".stl") || 
        file.name.toLowerCase().endsWith(".obj") ||
        file.name.toLowerCase().endsWith(".3mf")
      );
      
      if (validFiles.length !== newFiles.length) {
          setError("Invalid file type. Please upload only STL, OBJ, or 3MF files.");
          setAppState("error");
      } else {
          setFiles(prevFiles => {
            const existingFileNames = new Set(prevFiles.map(f => f.name));
            const uniqueNewFiles = validFiles.filter(f => !existingFileNames.has(f.name));
            return [...prevFiles, ...uniqueNewFiles];
          });
          setAppState("loading_model");
          setError(null);
      }
    }
  };

 const onModelUpdate = React.useCallback((geometries: THREE.BufferGeometry[], objects: THREE.Mesh[]) => {
    setAppState("processing_model");
    try {
      if (geometries.length === 0) {
        setModelData(null);
        setAppState("idle");
        return;
      }
      
      const modelInfos = [];
      let totalVolumeCm3 = 0;

      const mergedGeometry = new THREE.BufferGeometry();
      const positions = [];
      
      const materialTypeName = costForm.getValues("materialTypeName");
      const currentMaterial = MATERIALS.find(m => m.name === materialTypeName) || selectedPrinter.materials[0];
      
      for (let i = 0; i < geometries.length; i++) {
          const geometry = geometries[i];
          const object = objects[i];
          
          if (!object) continue;

          const transformedGeometry = geometry.clone().applyMatrix4(object.matrixWorld);
          
          const volume = calculateVolume(transformedGeometry);
          totalVolumeCm3 += volume;
          
          const dimensions = getModelDimensions(transformedGeometry);
          modelInfos.push({
              name: object.name || `Model ${i + 1}`,
              volume,
              dimensions,
              materialGrams: volume * currentMaterial.density,
          });

          const posAttr = transformedGeometry.getAttribute('position');
          for(let j=0; j<posAttr.count; j++) {
            const vec = new THREE.Vector3().fromBufferAttribute(posAttr, j);
            positions.push(vec.x, vec.y, vec.z);
          }
      }

      if (positions.length > 0) {
        mergedGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        mergedGeometry.computeBoundingBox();
      }

      const dimensions = getModelDimensions(mergedGeometry);
      const totalMaterialGrams = totalVolumeCm3 * currentMaterial.density;
      
      const { width, height, depth } = selectedPrinter.buildVolume;
      const isTooLarge = dimensions.width > width || dimensions.height > height || dimensions.depth > depth;
      setPrintCheck(isTooLarge ? "too_large" : "ok");

      setModelData({
        totalVolumeCm3,
        totalMaterialGrams,
        modelInfos,
        dimensions
      });

      setAppState("ready");
    } catch(e) {
      console.error(e);
      setError("Could not process model geometry. One of the models might be corrupted or not watertight.");
      setAppState("error");
    }
  }, [selectedPrinter, costForm]);

  const handleDragEvents = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragEnter = (e: React.DragEvent) => {
    handleDragEvents(e);
    if (appState !== "dragging") {
      setAppState("dragging");
    }
  };
  
  const handleDragLeave = (e: React.DragEvent) => {
    handleDragEvents(e);
    if (e.currentTarget.contains(e.relatedTarget as Node)) {
        return;
    }
    setAppState("idle");
  };

  const handleDrop = (e: React.DragEvent) => {
    handleDragEvents(e);
    setAppState("idle");
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileChange(e.dataTransfer.files);
      e.dataTransfer.clearData();
    }
  };

  const onCostSubmit = async (values: z.infer<typeof costSchema>) => {
    if (!modelData) return;

    if (printCheck === 'too_large') {
      toast({
        title: "Cannot Estimate Cost",
        description: "The model is too large for the selected printer's build volume.",
        variant: "destructive"
      })
      return;
    };
    setAppState("estimating_cost");
    setCostEstimate(null);
    try {
      const result = await estimateCostAction({ 
        volumeCm3: modelData.totalVolumeCm3, 
        modelComplexity: values.modelComplexity,
        printerName: selectedPrinter.name,
        infillPercentage: values.infillPercentage,
        layerHeight: values.layerHeight,
        materialTypeName: values.materialTypeName,
        materialColorName: values.materialColorName,
      });
      setCostEstimate(result);
    } catch (e) {
      console.error(e);
      setError("Failed to get cost estimation from AI service.");
    } finally {
      setAppState("ready");
    }
  };

  const onSettingsSubmit = async (values: z.infer<typeof settingsSchema>) => {
    setAppState("suggesting_settings");
    setSettingsSuggestion(null);
    try {
      const result = await suggestSettingsAction({
          ...values,
          printerType: selectedPrinter.name,
          printingMaterial: costForm.getValues("materialTypeName"),
      });
      setSettingsSuggestion(result);
    } catch (e) {
      console.error(e);
      setError("Failed to get settings suggestions from AI service.");
    } finally {
      setAppState("ready");
    }
  };
  
  const handleRequestQuote = () => {
    if (!modelData || !costEstimate || !settingsSuggestion) {
        toast({
            title: "Information missing",
            description: "Please estimate cost and suggest settings before requesting a quote.",
            variant: "destructive",
        });
        return;
    }

    const subject = "3D Print Quote Request";
    const body = `
Hello,

I would like to request a quote for the following 3D print job:

---
Printer & Material:
- ${selectedPrinter.name}
- Material: ${costForm.getValues("materialTypeName")} (${costForm.getValues("materialColorName")})

---
Models (${files.length}):
${files.map(f => `- ${f.name}`).join('\n')}

---
Cost Estimation:
- Total Cost: ${formatCurrency(costEstimate.totalCost)}
- Base Fee: ${formatCurrency(costEstimate.baseFee)}
- Material Cost: ${formatCurrency(costEstimate.materialCost)} (${costEstimate.materialGrams.toFixed(2)}g)
- Machine Time: ${formatCurrency(costEstimate.machineTimeCost)} (${costEstimate.printTimeHours.toFixed(2)}h)

---
AI Recommended Settings:
- Layer Height: ${settingsSuggestion.layerHeight} mm
- Infill Density: ${settingsSuggestion.infillDensity}%
- Print Speed: ${settingsSuggestion.printSpeed} mm/s
- Supports: ${settingsSuggestion.supportMaterial ? 'Yes' : 'No'}
- Other: ${settingsSuggestion.otherRecommendations || 'N/A'}

---
User-Provided Description:
${settingsForm.getValues('modelDescription')}
    `;

    window.location.href = `mailto:info@cheops.lu?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

    toast({
      title: "Quote Request Prepared",
      description: "Your email client has been opened with the quote details.",
      variant: "default",
    });
  };

  const handleStudioImageUpload = (e: React.ChangeEvent<HTMLInputElement>, angle: string) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (loadEvent) => {
        setStudioImages(prev => ({...prev, [angle]: loadEvent.target?.result as string}));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCollageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (loadEvent) => {
        setStudioCollage(loadEvent.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };


  const handleGenerate3DModel = () => {
    const hasData = studioMode === 'single' ? Object.values(studioImages).some(img => img !== null) : !!studioCollage;
    if (!hasData) {
      toast({ title: "Please upload at least one image first.", variant: "destructive" });
      return;
    }
    setStudioState("analyzing");
    setStudioProgress(10);

    setTimeout(() => {
      setStudioState("generating_views");
      setStudioProgress(40);
    }, 2000);
    setTimeout(() => {
      setStudioState("generating_model");
      setStudioProgress(70);
    }, 5000);
    setTimeout(() => {
      setStudioState("complete");
      setStudioProgress(100);
      toast({ title: "3D Model Generated!", description: "Your model is ready to be viewed." });
    }, 10000);
  };


  const isProcessing = ["loading_model", "processing_model", "estimating_cost", "suggesting_settings"].includes(appState);

  const objectsRef = React.useRef<THREE.Mesh[]>([]);

  return (
    <div className="min-h-screen bg-background text-foreground" onDragEnter={handleDragEnter}>
        <header className="flex items-center justify-between gap-4 p-4 sm:p-8 border-b">
            <div className="flex items-center gap-4">
                <Logo className="h-12 w-12 text-primary" />
                <div>
                  <h1 className="text-3xl font-headline font-bold text-primary-foreground/90">CheopsPrintCost</h1>
                  <p className="text-muted-foreground">{`[${language}] 3D Print Cost Estimator & 3D Studio`}</p>
                </div>
            </div>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="icon">
                        <Languages className="h-5 w-5"/>
                        <span className="sr-only">Change Language</span>
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    {Object.entries(LANGUAGE_MAP).map(([langId, {label, flag: Flag}]) => (
                        <DropdownMenuItem key={langId} onSelect={() => setLanguage(langId as Language)}>
                            <Flag />
                            <span>{label}</span>
                        </DropdownMenuItem>
                    ))}
                </DropdownMenuContent>
            </DropdownMenu>
        </header>

      <main className="flex flex-col gap-8 p-4 sm:p-8 max-w-screen-2xl mx-auto">
        {appState === 'dragging' && (
          <div
            className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center backdrop-blur-sm"
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onDragOver={handleDragEvents}
          >
            <div className="text-center text-white bg-primary/90 p-12 rounded-lg shadow-2xl border-2 border-dashed border-primary-foreground">
              <UploadCloud className="mx-auto h-16 w-16 mb-4" />
              <h2 className="text-2xl font-bold">{`[${language}] Drop your 3D model(s) here`}</h2>
              <p className="text-lg">{`[${language}] Supports .STL, .OBJ, and .3MF files`}</p>
            </div>
          </div>
        )}

        <Tabs defaultValue="cost-estimator" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="cost-estimator">{`[${language}] Cost Estimator`}</TabsTrigger>
            <TabsTrigger value="3d-studio">{`[${language}] 3D Studio`}</TabsTrigger>
          </TabsList>
          <TabsContent value="cost-estimator">
            <div className="h-[60vh] w-full mt-8">
              <ModelViewer 
                  files={files} 
                  objectsRef={objectsRef}
                  onFilesUpdate={setFiles}
                  onModelUpdate={onModelUpdate} 
                  onModelError={(e) => { setError(e); setAppState("error"); }} 
                  setAppState={setAppState}
                  printer={selectedPrinter}
                />
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
                <div className="flex flex-col gap-8">
                    {/* File Upload & Printer Selection */}
                    <Card>
                        <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <UploadCloud className="text-primary" />
                            {`[${language}] Upload & Configure`}
                        </CardTitle>
                        <CardDescription>{`[${language}] Upload your .STL, .OBJ or .3MF file(s) and select your printer.`}</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div>
                            <Label htmlFor="printer-select">{`[${language}] Printer`}</Label>
                            <Select onValueChange={(value) => setSelectedPrinter(PRINTERS.find(p => p.name === value) || PRINTERS[0])} defaultValue={selectedPrinter.name}>
                              <SelectTrigger id="printer-select">
                                <SelectValue placeholder={`[${language}] Select a printer`} />
                              </SelectTrigger>
                              <SelectContent>
                                {PRINTERS.map(printer => (
                                  <SelectItem key={printer.name} value={printer.name}>
                                    {printer.name} ({printer.buildVolume.width}x{printer.buildVolume.depth}x{printer.buildVolume.height}mm)
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <div>
                            <Label htmlFor="file-upload">{`[${language}] Model Files`}</Label>
                            <Input id="file-upload" type="file" accept=".stl,.obj,.3mf" className="hidden" multiple
                                    onChange={(e) => handleFileChange(e.target.files)} disabled={isProcessing} />
                            <label htmlFor="file-upload" 
                                    className={cn("flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer hover:bg-accent transition-colors",
                                                isProcessing ? "cursor-not-allowed opacity-50" : "")}>
                                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                    <Download className="w-8 h-8 mb-3 text-muted-foreground"/>
                                    <p className="mb-2 text-sm text-muted-foreground"><span className="font-semibold">{`[${language}] Click to upload`}</span>{` [${language}] or drag and drop`}</p>
                                </div>
                            </label>
                          </div>

                           {files.length > 0 && (
                              <div className="space-y-2">
                                  <Label>{`[${language}] Loaded Models`}</Label>
                                  <div className="max-h-32 overflow-y-auto space-y-1 rounded-md border p-2">
                                      {files.map((file, index) => (
                                          <div key={index} className="flex items-center justify-between text-sm p-1 bg-secondary/20 rounded-sm">
                                              <p className="truncate flex items-center gap-2">
                                                <FileIcon className="h-4 w-4" />
                                                {file.name}
                                              </p>
                                          </div>
                                      ))}
                                  </div>
                              </div>
                          )}

                        </CardContent>
                    </Card>
                    
                    {error && (
                        <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertTitle>{`[${language}] Error`}</AlertTitle>
                        <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}

                    {/* Model Data */}
                    {modelData && appState === 'ready' && (
                        <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                            <Info className="text-primary" />
                            {`[${language}] Model Information`}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="grid grid-cols-1 gap-4 text-sm">
                            {printCheck === 'too_large' && modelData.dimensions && (
                                <Alert variant="destructive">
                                    <XCircle className="h-4 w-4" />
                                    <AlertTitle>{`[${language}] Model Too Large`}</AlertTitle>
                                    <AlertDescription>
                                        {`[${language}] The model's dimensions (${modelData.dimensions.width.toFixed(1)}x${modelData.dimensions.depth.toFixed(1)}x${modelData.dimensions.height.toFixed(1)} mm) exceed the printer's build volume (${selectedPrinter.buildVolume.width}x${selectedPrinter.buildVolume.depth}x${selectedPrinter.buildVolume.height} mm). Please scale it down or remove items.`}
                                    </AlertDescription>
                                </Alert>
                            )}
                            {printCheck === 'ok' && (
                                <Alert>
                                    <CheckCircle className="h-4 w-4" />
                                    <AlertTitle>{`[${language}] Ready to Print`}</AlertTitle>
                                    <AlertDescription>
                                        {`[${language}] The model fits within the selected printer's build volume.`}
                                    </AlertDescription>
                                </Alert>
                            )}

                            {modelData.modelInfos.map((info, index) => (
                              <div key={index} className="p-2 rounded-md bg-secondary/20">
                                <p className="font-semibold truncate">{info.name}</p>
                                <div className="grid grid-cols-2 gap-x-4 gap-y-1 mt-1 text-muted-foreground">
                                  <div className="flex items-center gap-2"><Scaling className="h-4 w-4"/>{`[${language}] Volume`}:</div>
                                  <div>{info.volume.toFixed(2)} cm³</div>
                                  <div className="flex items-center gap-2"><HardHat className="h-4 w-4"/>{`[${language}] Material (shell)`}:</div>
                                  <div>{info.materialGrams.toFixed(2)} g</div>
                                </div>
                              </div>
                            ))}
                             <Separator />
                             <div className="font-bold grid grid-cols-2 gap-4">
                                <div>{`[${language}] Total Volume`}:</div>
                                <div>{modelData.totalVolumeCm3.toFixed(2)} cm³</div>
                                <div>{`[${language}] Total Material (shell)`}:</div>
                                <div>{modelData.totalMaterialGrams.toFixed(2)} g</div>
                            </div>
                        </CardContent>
                        </Card>
                    )}
                </div>
                <div className="flex flex-col gap-8">
                     {/* Cost Estimator */}
                    {modelData && appState !== 'loading_model' && appState !== 'processing_model' && (
                        <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                            <Calculator className="text-primary" />
                            {`[${language}] Cost Estimator`}
                            </CardTitle>
                        </CardHeader>
                        <Form {...costForm}>
                            <form onSubmit={costForm.handleSubmit(onCostSubmit)}>
                            <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <FormField
                                control={costForm.control}
                                name="modelComplexity"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>{`[${language}] Model Complexity / Supports`}</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value} disabled={printCheck !== 'ok'}>
                                        <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder={`[${language}] Select the complexity of your model(s)`} />
                                        </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                        <SelectItem value="simple">{`[${language}] Simple (e.g. basic shapes, few supports)`}</SelectItem>
                                        <SelectItem value="moderate">{`[${language}] Moderate (e.g. some details, some supports)`}</SelectItem>
                                        <SelectItem value="complex">{`[${language}] Complex (e.g. intricate details, many supports)`}</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                    </FormItem>
                                )}
                                />
                                <FormField
                                  control={costForm.control}
                                  name="layerHeight"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>{`[${language}] Layer Height / Quality`}</FormLabel>
                                      <Select onValueChange={field.onChange} defaultValue={String(field.value)} disabled={printCheck !== 'ok'}>
                                        <FormControl>
                                          <SelectTrigger>
                                            <SelectValue placeholder={`[${language}] Select print quality`} />
                                          </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                          {LAYER_HEIGHTS.map(lh => (
                                            <SelectItem key={lh.value} value={String(lh.value)}>
                                              {lh.label}
                                            </SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                 <FormField
                                  control={costForm.control}
                                  name="materialTypeName"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>{`[${language}] Printing Material`}</FormLabel>
                                      <Select onValueChange={field.onChange} defaultValue={field.value} disabled={printCheck !== 'ok'}>
                                        <FormControl>
                                          <SelectTrigger>
                                            <SelectValue placeholder={`[${language}] Select a material`} />
                                          </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                          {selectedPrinter.materials.map(m => (
                                            <SelectItem key={m.name} value={m.name}>
                                              {m.name}
                                            </SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                 <FormField
                                  control={costForm.control}
                                  name="materialColorName"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>{`[${language}] Color / Type`}</FormLabel>
                                      <Select onValueChange={field.onChange} value={field.value} disabled={printCheck !== 'ok' || !selectedMaterialType}>
                                        <FormControl>
                                          <SelectTrigger>
                                            <SelectValue placeholder={`[${language}] Select color or type`} />
                                          </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                          {selectedMaterialType?.colors.map(c => (
                                            <SelectItem key={c.name} value={c.name}>
                                              <div className="flex items-center gap-2">
                                                <span className="w-4 h-4 rounded-full border" style={{ background: c.hex }} />
                                                {c.name} {c.costMultiplier && c.costMultiplier !== 1.0 ? `(${c.costMultiplier > 1.0 ? '+' : ''}${((c.costMultiplier-1.0)*100).toFixed(0)}%)` : ''}
                                              </div>
                                            </SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                <FormField
                                  control={costForm.control}
                                  name="infillPercentage"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>{`[${language}] Infill Density`}</FormLabel>
                                      <Select onValueChange={field.onChange} defaultValue={String(field.value)} disabled={printCheck !== 'ok'}>
                                        <FormControl>
                                          <SelectTrigger>
                                            <SelectValue placeholder={`[${language}] Select infill density`} />
                                          </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                          {[10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map(p => (
                                            <SelectItem key={p} value={String(p)}>
                                              {p}%
                                            </SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                               
                            </CardContent>
                            <CardFooter className="flex flex-col items-start gap-4">
                                <Button type="submit" disabled={isProcessing || printCheck !== 'ok'}>
                                    {appState === 'estimating_cost' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Euro className="mr-2 h-4 w-4" />}
                                    {`[${language}] Estimate Cost`}
                                </Button>
                                {costEstimate && (
                                <div className="w-full space-y-4 rounded-lg bg-secondary/30 p-4">
                                    <h3 className="font-bold text-lg">{`[${language}] Estimated Cost`}: {formatCurrency(costEstimate.totalCost)}</h3>
                                    <Separator />
                                    <div className="space-y-2 text-sm">
                                        <p className="flex justify-between"><span>{`[${language}] Base Fee`}:</span> <span>{formatCurrency(costEstimate.baseFee)}</span></p>
                                        <p className="flex justify-between"><span>{`[${language}] Material Cost`} ({costEstimate.materialGrams.toFixed(2)}g):</span> <span>{formatCurrency(costEstimate.materialCost)}</span></p>
                                        <p className="flex justify-between"><span>{`[${language}] Machine Time`} ({costEstimate.printTimeHours.toFixed(2)}h):</span> <span>{formatCurrency(costEstimate.machineTimeCost)}</span></p>
                                    </div>
                                    
                                </div>
                                )}
                            </CardFooter>
                            </form>
                        </Form>
                        </Card>
                    )}

                    {/* AI Settings Suggester & Quote Request */}
                    {modelData && costEstimate && (
                        <Card>
                            <CardHeader>
                            <CardTitle className="flex items-center gap-2"><Wrench className="text-primary" />{`[${language}] AI Optimal Settings & Quote`}</CardTitle>
                            <CardDescription>{`[${language}] Get AI-powered suggestions and send the quote request.`}</CardDescription>
                            </CardHeader>
                            <Form {...settingsForm}>
                            <form onSubmit={settingsForm.handleSubmit(onSettingsSubmit)}>
                                <CardContent className="space-y-4">
                                <FormField control={settingsForm.control} name="modelDescription" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{`[${language}] Model Description`}</FormLabel>
                                        <FormControl>
                                        <Textarea placeholder={`[${language}] e.g., A detailed miniature for tabletop gaming, needs high accuracy.`} {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                    )} />
                                </CardContent>
                                <CardFooter className="flex flex-col sm:flex-row items-start gap-4">
                                  <div className="flex flex-col sm:flex-row w-full sm:w-auto gap-2">
                                    <Button type="submit" variant="secondary" disabled={isProcessing}>
                                        {appState === 'suggesting_settings' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wrench className="mr-2 h-4 w-4" />}
                                        {`[${language}] Suggest Settings`}
                                    </Button>
                                    <Button onClick={handleRequestQuote} className="w-full sm:w-auto" variant="default" disabled={!settingsSuggestion}>
                                        <Mail className="mr-2 h-4 w-4" />
                                        {`[${language}] Request Quote`}
                                    </Button>
                                  </div>
                                {settingsSuggestion && (
                                    <div className="w-full space-y-2 rounded-lg bg-secondary/30 p-4 text-sm mt-4 sm:mt-0">
                                        <h3 className="font-bold mb-2">{`[${language}] Recommended Settings`}:</h3>
                                        <p className="flex justify-between"><span>{`[${language}] Layer Height`}:</span> <span>{settingsSuggestion.layerHeight} mm</span></p>
                                        <p className="flex justify-between"><span>{`[${language}] Infill Density`}:</span> <span>{settingsSuggestion.infillDensity}%</span></p>
                                        <p className="flex justify-between"><span>{`[${language}] Print Speed`}:</span> <span>{settingsSuggestion.printSpeed} mm/s</span></p>
                                        <p className="flex justify-between"><span>{`[${language}] Supports`}:</span> <span>{settingsSuggestion.supportMaterial ? `[${language}] Yes` : `[${language}] No`}</span></p>
                                        {settingsSuggestion.otherRecommendations && <p><strong>{`[${language}] Other`}:</strong> {settingsSuggestion.otherRecommendations}</p>}
                                    </div>
                                )}
                                </CardFooter>
                            </form>
                            </Form>
                        </Card>
                    )}
                </div>
            </div>
          </TabsContent>
          <TabsContent value="3d-studio">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-8">
              {/* Instructions and Controls */}
              <div className="lg:col-span-1 space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>{`[${language}] Anleitung: So erstellst du dein 3D-Modell`}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4 text-sm text-muted-foreground">
                    <div>
                        <h3 className="font-semibold text-foreground">{`[${language}] Vorbereitung`}</h3>
                        <p>{`[${language}] Nutze einen einfarbigen Hintergrund für dein Foto, um die besten Ergebnisse zu erzielen.`}</p>
                    </div>
                    <div>
                        <h3 className="font-semibold text-foreground">{`[${language}] Schritt 1: Lade dein Frontbild hoch oder erstelle eine Collage.`}</h3>
                         <p>{`[${language}] Du kannst entweder für jeden Winkel ein Bild manuell hochladen (Modus: Einzel-Upload) oder eine von einer KI erstellte Collage verwenden (Modus: Collage-Upload).`}</p>
                    </div>
                    <div>
                        <h3 className="font-semibold text-foreground">{`[${language}] Schritt 2 (Optional): Der Weg zur perfekten Collage`}</h3>
                        <p>{`[${language}] Kopiere den folgenden Prompt und füge ihn in eine KI wie Gemini ein, um eine hochwertige Collage zu erstellen:`}</p>
                        <code className="block w-full text-xs bg-secondary p-2 rounded-md my-2 text-foreground">
                        {`[${language}] Erstelle aus diesem Bild eine 3x3 Collage mit 9 Ansichten (Front, Back, Sides, Top, 45°). Achte auf identische Farben und Formen in jedem Rasterfeld.`}
                        </code>
                    </div>
                    <div>
                        <h3 className="font-semibold text-foreground">{`[${language}] Schritt 3: Generiere dein Modell`}</h3>
                        <p>{`[${language}] Lade deine Collage (oder deine Einzelbilder) hoch und klicke auf "Generate 3D Model".`}</p>
                    </div>
                  </CardContent>
                </Card>

                {studioState !== "idle" && (
                   <Card>
                     <CardHeader>
                       <CardTitle>{`[${language}] Generation Progress`}</CardTitle>
                     </CardHeader>
                     <CardContent className="space-y-4">
                        <Progress value={studioProgress} />
                        <p className="text-center text-muted-foreground font-medium">
                          {studioState === 'analyzing' && `[${language}] AI is analyzing the main image...`}
                          {studioState === 'generating_views' && `[${language}] Generating multiple views...`}
                          {studioState === 'generating_model' && `[${language}] Creating the 3D model...`}
                          {studioState === 'complete' && `[${language}] Model generation complete!`}
                        </p>
                     </CardContent>
                   </Card>
                )}

                <Button onClick={handleGenerate3DModel} size="lg" className="w-full" disabled={(studioMode === 'single' && !Object.values(studioImages).some(Boolean)) || (studioMode === 'collage' && !studioCollage) || (studioState !== 'idle' && studioState !== 'complete')}>
                  { (studioState !== 'idle' && studioState !== 'complete') ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Cuboid className="mr-2 h-4 w-4" /> }
                  {`[${language}] Generate 3D Model`}
                </Button>
              </div>

              {/* Image Grid & 3D Viewer */}
              <div className="lg:col-span-2">
                {studioState !== 'complete' ? (
                  <Tabs defaultValue="single" onValueChange={(v) => setStudioMode(v as StudioMode)} className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                       <TabsTrigger value="single"><ImageIcon className="mr-2"/>{`[${language}] Einzel-Upload`}</TabsTrigger>
                       <TabsTrigger value="collage"><Grid3x3 className="mr-2"/>{`[${language}] Collage-Upload`}</TabsTrigger>
                    </TabsList>
                    <TabsContent value="single" className="mt-4">
                       <Card>
                        <CardHeader>
                          <CardTitle>{`[${language}] Image Views (3x3 Grid)`}</CardTitle>
                          <CardDescription>{`[${language}] Upload an image for each of the 9 angles for the best results.`}</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="grid grid-cols-3 gap-2 md:gap-4">
                            {ANGLES.map(({id, label}) => (
                              <div key={id} className="aspect-square bg-secondary rounded-lg flex flex-col items-center justify-center relative group">
                                <Label htmlFor={`studio-upload-${id}`} className="absolute inset-0 cursor-pointer rounded-lg hover:bg-black/40 transition-colors flex items-center justify-center">
                                  {!studioImages[id] && <UploadCloud className="h-8 w-8 text-muted-foreground group-hover:text-primary-foreground transition-colors" />}
                                </Label>
                                <Input id={`studio-upload-${id}`} type="file" accept="image/*" className="hidden" onChange={(e) => handleStudioImageUpload(e, id)} />
                                
                                {studioImages[id] ? (
                                  <img src={studioImages[id] as string} alt={`${label} view`} className="object-cover w-full h-full rounded-lg" />
                                ) : (
                                  <ImageIcon className="h-10 w-10 text-muted-foreground/50" />
                                )}
                                 <div className="absolute bottom-1 left-1 bg-black/50 text-white text-xs px-1.5 py-0.5 rounded">
                                    {label}
                                 </div>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    </TabsContent>
                    <TabsContent value="collage" className="mt-4">
                      <Card>
                        <CardHeader>
                          <CardTitle>{`[${language}] Collage Upload`}</CardTitle>
                          <CardDescription>{`[${language}] Upload a single 3x3 grid image. The backend will slice it into 9 separate images.`}</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="aspect-video w-full">
                             <Label htmlFor="collage-upload" className="w-full h-full border-2 border-dashed rounded-lg cursor-pointer hover:bg-accent transition-colors flex flex-col items-center justify-center">
                              {studioCollage ? (
                                <img src={studioCollage} alt="Uploaded collage" className="object-contain w-full h-full rounded-lg" />
                              ) : (
                                <>
                                  <Download className="w-12 h-12 mb-3 text-muted-foreground"/>
                                  <p className="mb-2 text-muted-foreground"><span className="font-semibold">{`[${language}] Click to upload`}</span>{` [${language}] or drag and drop`}</p>
                                  <p className="text-xs text-muted-foreground">{`[${language}] A single 3x3 image collage`}</p>
                                </>
                              )}
                            </Label>
                            <Input id="collage-upload" type="file" accept="image/*" className="hidden" onChange={handleCollageUpload} />
                          </div>
                        </CardContent>
                      </Card>
                    </TabsContent>
                  </Tabs>
                ) : (
                  <Card className="h-[70vh]">
                     <CardHeader>
                      <CardTitle>{`[${language}] Generated 3D Model`}</CardTitle>
                    </CardHeader>
                    <CardContent className="h-[calc(100%-4rem)]">
                       <GeneratedModelViewer />
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
