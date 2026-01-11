"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, UploadCloud, File, Scaling, Languages, HardHat, Timer, Euro, Wrench, CheckCircle, Info, Calculator, Download, AlertCircle } from "lucide-react";
import { useForm } from "react-hook-form";
import * as z from "zod";
import * as THREE from "three";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { Logo } from "@/components/icons";
import { ModelViewer } from "@/components/model-viewer";
import { estimateCostAction, suggestSettingsAction } from "@/app/actions";
import { COST_BASE_FEE, COST_PER_GRAM_PLA, DENSITY_PLA, PRINTERS } from "@/lib/constants";
import { formatCurrency, cn } from "@/lib/utils";
import type { CostEstimate, ModelData, SettingsSuggestion } from "@/lib/types";
import { calculateVolume, getModelDimensions } from "@/lib/geometry";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";


type AppState = "idle" | "dragging" | "loading_model" | "processing_model" | "ready" | "estimating_cost" | "suggesting_settings" | "error";

const settingsSchema = z.object({
  modelDescription: z.string().min(10, "Please provide a more detailed description."),
  printingMaterial: z.string(),
  printerType: z.string(),
  desiredPrintTime: z.string(),
  desiredMaterialUsage: z.string(),
});

const costSchema = z.object({
  modelComplexity: z.string().min(1, "Please select model complexity."),
});

export default function Home() {
  const [appState, setAppState] = React.useState<AppState>("idle");
  const [file, setFile] = React.useState<File | null>(null);
  const [modelData, setModelData] = React.useState<ModelData | null>(null);
  const [costEstimate, setCostEstimate] = React.useState<CostEstimate | null>(null);
  const [settingsSuggestion, setSettingsSuggestion] = React.useState<SettingsSuggestion | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const { toast } = useToast();
  
  const settingsForm = useForm<z.infer<typeof settingsSchema>>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      modelDescription: "",
      printingMaterial: "PLA+",
      printerType: "FDM",
      desiredPrintTime: "normal",
      desiredMaterialUsage: "balanced",
    },
  });

  const costForm = useForm<z.infer<typeof costSchema>>({
    resolver: zodResolver(costSchema),
    defaultValues: {
      modelComplexity: "",
    },
  });

  const handleFileChange = (newFile: File | null) => {
    if (newFile) {
      if (!newFile.name.toLowerCase().endsWith(".stl") && !newFile.name.toLowerCase().endsWith(".obj")) {
        setError("Invalid file type. Please upload an STL or OBJ file.");
        setAppState("error");
        return;
      }
      setFile(newFile);
      setAppState("loading_model");
      setModelData(null);
      setCostEstimate(null);
      setSettingsSuggestion(null);
      setError(null);
    }
  };

  const onModelLoad = (geometry: THREE.BufferGeometry) => {
    setAppState("processing_model");
    try {
      const volumeCm3 = calculateVolume(geometry);
      const dimensions = getModelDimensions(geometry);
      const compatiblePrinters = PRINTERS.filter(p => 
        p.buildVolume.width >= dimensions.width &&
        p.buildVolume.depth >= dimensions.depth &&
        p.buildVolume.height >= dimensions.height
      );
      
      setModelData({
        volumeCm3,
        dimensions,
        compatiblePrinters,
      });
      setAppState("ready");
    } catch(e) {
      console.error(e);
      setError("Could not process model geometry. The model might be corrupted or not watertight.");
      setAppState("error");
    }
  };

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
    setAppState("idle");
  };

  const handleDrop = (e: React.DragEvent) => {
    handleDragEvents(e);
    setAppState("idle");
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileChange(e.dataTransfer.files[0]);
      e.dataTransfer.clearData();
    }
  };

  const onCostSubmit = async (values: z.infer<typeof costSchema>) => {
    if (!modelData) return;
    setAppState("estimating_cost");
    setCostEstimate(null);
    try {
      const result = await estimateCostAction({ volumeCm3: modelData.volumeCm3, modelComplexity: values.modelComplexity });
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
      const result = await suggestSettingsAction(values);
      setSettingsSuggestion(result);
    } catch (e) {
      console.error(e);
      setError("Failed to get settings suggestions from AI service.");
    } finally {
      setAppState("ready");
    }
  };
  
  const handleRequestQuote = () => {
    // In a real app, this would save to Firestore/backend.
    toast({
      title: "Quote Request Sent",
      description: "Thank you! We have received your quote request and will be in touch shortly.",
      variant: "default",
      className: "bg-green-600 border-green-600 text-white"
    });
  };

  const isProcessing = ["loading_model", "processing_model", "estimating_cost", "suggesting_settings"].includes(appState);

  return (
    <div className="min-h-screen bg-background text-foreground" onDragEnter={handleDragEnter}>
        <header className="flex items-center gap-4 p-4 sm:p-8 border-b">
            <Logo className="h-12 w-12 text-primary" />
            <div>
              <h1 className="text-3xl font-headline font-bold text-primary-foreground/90">CheopsPrintCost</h1>
              <p className="text-muted-foreground">3D Print Cost Estimator</p>
            </div>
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
              <h2 className="text-2xl font-bold">Drop your 3D model here</h2>
              <p className="text-lg">Supports .STL and .OBJ files</p>
            </div>
          </div>
        )}
        
        <div className="h-[60vh] w-full">
           <ModelViewer file={file} onModelLoad={onModelLoad} onModelError={(e) => { setError(e); setAppState("error"); }} setAppState={setAppState}/>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="flex flex-col gap-8">
                {/* File Upload */}
                <Card>
                    <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <UploadCloud className="text-primary" />
                        Upload Model
                    </CardTitle>
                    <CardDescription>Upload your .STL or .OBJ file to begin.</CardDescription>
                    </CardHeader>
                    <CardContent>
                    <Input id="file-upload" type="file" accept=".stl,.obj" className="hidden" 
                            onChange={(e) => handleFileChange(e.target.files ? e.target.files[0] : null)} disabled={isProcessing} />
                    <label htmlFor="file-upload" 
                            className={cn("flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer hover:bg-accent transition-colors",
                                        isProcessing ? "cursor-not-allowed opacity-50" : "")}>
                        <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        {file ? (
                            <>
                            <File className="w-8 h-8 mb-3 text-primary"/>
                            <p className="mb-2 text-sm text-foreground"><span className="font-semibold">{file.name}</span></p>
                            </>
                        ) : (
                            <>
                            <Download className="w-8 h-8 mb-3 text-muted-foreground"/>
                            <p className="mb-2 text-sm text-muted-foreground"><span className="font-semibold">Click to upload</span> or drag and drop</p>
                            </>
                        )}
                        </div>
                    </label>
                    </CardContent>
                </Card>
                
                {error && (
                    <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Error</AlertTitle>
                    <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}

                {/* Model Data */}
                {modelData && appState === 'ready' && (
                    <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                        <Info className="text-primary" />
                        Model Information
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-2 gap-4 text-sm">
                        <div className="flex items-center gap-2"><Scaling className="h-4 w-4 text-muted-foreground"/> Volume:</div>
                        <div>{modelData.volumeCm3.toFixed(2)} cm³</div>
                        <div className="flex items-center gap-2"><HardHat className="h-4 w-4 text-muted-foreground"/> Material Needed:</div>
                        <div>{(modelData.volumeCm3 * DENSITY_PLA).toFixed(2)} g</div>
                        <div className="flex items-center gap-2"><Languages className="h-4 w-4 text-muted-foreground"/> Dimensions:</div>
                        <div>{`${modelData.dimensions.width.toFixed(1)} x ${modelData.dimensions.depth.toFixed(1)} x ${modelData.dimensions.height.toFixed(1)} mm`}</div>
                        <div className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-muted-foreground"/> Compatible Printers:</div>
                        <div>{modelData.compatiblePrinters.length > 0 ? modelData.compatiblePrinters.map(p => p.name).join(', ') : 'None'}</div>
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
                        Cost Estimator
                        </CardTitle>
                        {modelData.compatiblePrinters.length === 0 && (
                        <CardDescription className="text-destructive-foreground">Model is too large for our printers.</CardDescription>
                        )}
                    </CardHeader>
                    <Form {...costForm}>
                        <form onSubmit={costForm.handleSubmit(onCostSubmit)}>
                        <CardContent>
                            <FormField
                            control={costForm.control}
                            name="modelComplexity"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>Model Complexity</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value} disabled={modelData.compatiblePrinters.length === 0}>
                                    <FormControl>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select the complexity of your model" />
                                    </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                    <SelectItem value="simple">Simple (Basic shapes, low detail)</SelectItem>
                                    <SelectItem value="moderate">Moderate (Some details, medium complexity)</SelectItem>
                                    <SelectItem value="complex">Complex (Intricate details, high complexity)</SelectItem>
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                                </FormItem>
                            )}
                            />
                        </CardContent>
                        <CardFooter className="flex flex-col items-start gap-4">
                            <Button type="submit" disabled={isProcessing || modelData.compatiblePrinters.length === 0}>
                                {appState === 'estimating_cost' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Euro className="mr-2 h-4 w-4" />}
                                Estimate Cost
                            </Button>
                            {costEstimate && (
                            <div className="w-full space-y-4 rounded-lg bg-secondary/30 p-4">
                                <h3 className="font-bold text-lg">Estimated Cost: {formatCurrency(costEstimate.totalCost)}</h3>
                                <Separator />
                                <div className="space-y-2 text-sm">
                                    <p className="flex justify-between"><span>Base Fee:</span> <span>{formatCurrency(costEstimate.baseFee)}</span></p>
                                    <p className="flex justify-between"><span>Material Cost ({costEstimate.materialGrams.toFixed(2)}g):</span> <span>{formatCurrency(costEstimate.materialCost)}</span></p>
                                    <p className="flex justify-between"><span>Machine Time ({costEstimate.printTimeHours.toFixed(2)}h):</span> <span>{formatCurrency(costEstimate.machineTimeCost)}</span></p>
                                </div>
                                <Separator />
                                <Button onClick={handleRequestQuote} className="w-full" variant="default">
                                        Request Quote
                                </Button>
                            </div>
                            )}
                        </CardFooter>
                        </form>
                    </Form>
                    </Card>
                )}

                {/* AI Settings Suggester */}
                {modelData && (
                    <Card>
                        <CardHeader>
                        <CardTitle className="flex items-center gap-2"><Wrench className="text-primary" /> AI Optimal Settings</CardTitle>
                        <CardDescription>Get AI-powered suggestions for your print settings.</CardDescription>
                        </CardHeader>
                        <Form {...settingsForm}>
                        <form onSubmit={settingsForm.handleSubmit(onSettingsSubmit)}>
                            <CardContent className="space-y-4">
                            <FormField control={settingsForm.control} name="modelDescription" render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Model Description</FormLabel>
                                    <FormControl>
                                    <Textarea placeholder="e.g., A detailed miniature for tabletop gaming, needs high accuracy." {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                                )} />
                            </CardContent>
                            <CardFooter className="flex flex-col items-start gap-4">
                            <Button type="submit" variant="secondary" disabled={isProcessing}>
                                {appState === 'suggesting_settings' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wrench className="mr-2 h-4 w-4" />}
                                Suggest Settings
                            </Button>
                            {settingsSuggestion && (
                                <div className="w-full space-y-2 rounded-lg bg-secondary/30 p-4 text-sm">
                                    <h3 className="font-bold mb-2">Recommended Settings:</h3>
                                    <p className="flex justify-between"><span>Layer Height:</span> <span>{settingsSuggestion.layerHeight} mm</span></p>
                                    <p className="flex justify-between"><span>Infill Density:</span> <span>{settingsSuggestion.infillDensity}%</span></p>
                                    <p className="flex justify-between"><span>Print Speed:</span> <span>{settingsSuggestion.printSpeed} mm/s</span></p>
                                    <p className="flex justify-between"><span>Supports:</span> <span>{settingsSuggestion.supportMaterial ? 'Yes' : 'No'}</span></p>
                                    {settingsSuggestion.otherRecommendations && <p><strong>Other:</strong> {settingsSuggestion.otherRecommendations}</p>}
                                </div>
                            )}
                            </CardFooter>
                        </form>
                        </Form>
                    </Card>
                )}
            </div>
        </div>
      </main>
    </div>
  );
}
