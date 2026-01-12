"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, UploadCloud, File as FileIcon, Scaling, HardHat, Euro, Wrench, Info, Calculator, Download, AlertCircle, Mail, CheckCircle, XCircle, Cuboid, Image as ImageIcon, Grid3x3, Languages, Star, Crown, Building, UserCog, LogOut } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import * as z from "zod";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { Logo } from "@/components/icons";
import { estimateCostAction, suggestSettingsAction } from "@/app/actions";
import { PRINTERS, LAYER_HEIGHTS, STANDARD_MATERIALS, ENTERPRISE_MATERIALS, TIER_LIMITS } from "@/lib/constants";
import { formatCurrency, cn } from "@/lib/utils";
import type { CostEstimate, ModelData, SettingsSuggestion, Printer, MaterialType } from "@/lib/types";
import { calculateVolume, getModelDimensions } from "@/lib/geometry";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import * as THREE from "three";
import { OrbitControls } from 'three-stdlib';
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { translations, type Language, type TranslationKey } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Switch } from "@/components/ui/switch";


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

type AppState = "idle" | "dragging" | "loading_model" | "processing_model" | "ready" | "estimating_cost" | "suggesting_settings" | "error";
type PrintCheck = "ok" | "too_large" | "not_checked";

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

interface InfoTooltipProps {
  children: React.ReactNode;
  isTutorialMode: boolean;
  content: React.ReactNode;
}

const InfoTooltip: React.FC<InfoTooltipProps> = ({ children, isTutorialMode, content }) => {
  if (!isTutorialMode) {
    return <>{children}</>;
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>{children}</TooltipTrigger>
        <TooltipContent className="max-w-xs z-[101]">
          <p>{content}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};


export default function Home() {
  const subscriptionTier = 'free'; // Hardcoded for now

  const [appState, setAppState] = React.useState<AppState>("idle");
  const [files, setFiles] = React.useState<File[]>([]);
  const [modelData, setModelData] = React.useState<ModelData | null>(null);
  const [costEstimate, setCostEstimate] = React.useState<CostEstimate | null>(null);
  const [settingsSuggestion, setSettingsSuggestion] = React.useState<SettingsSuggestion | null>(null);
  const [selectedPrinter, setSelectedPrinter] = React.useState<Printer>(PRINTERS[0]);
  const [error, setError] = React.useState<string | null>(null);
  const [printCheck, setPrintCheck] = React.useState<PrintCheck>("not_checked");
  const { toast } = useToast();
  const [language, setLanguage] = React.useState<Language>("DE");
  const [isTutorialMode, setIsTutorialMode] = React.useState(false);
  const [isRainbowGlow, setIsRainbowGlow] = React.useState(false);
  
  // 3D Studio State
  const [studioFrontImage, setStudioFrontImage] = React.useState<string | null>(null);
  const [studioCollage, setStudioCollage] = React.useState<string | null>(null);
  const [studioGenerationProgress, setStudioGenerationProgress] = React.useState(0);
  const [studioGenerationStatus, setStudioGenerationStatus] = React.useState("");
  
  const t = React.useCallback((key: TranslationKey, ...args: (string | number)[]) => {
    let translation = translations[key]?.[language] || key;

    // Fallback to German if the translation for the current language is missing
    if (!translations[key]?.[language]) {
      translation = translations[key]?.['DE'] || key;
    }

    if (args.length > 0) {
      return translation.replace(/{(\d)}/g, (match, index) => {
        return typeof args[index] !== 'undefined' ? String(args[index]) : match;
      });
    }
    return translation;
  }, [language]);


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
  
  const availableMaterials = React.useMemo(() => {
    if (subscriptionTier === 'enterprise') {
      return [...STANDARD_MATERIALS, ...ENTERPRISE_MATERIALS];
    }
    return STANDARD_MATERIALS;
  }, [subscriptionTier]);

  const selectedMaterialTypeName = useWatch({
    control: costForm.control,
    name: "materialTypeName",
  });

  const selectedMaterialType = React.useMemo(() => {
    return availableMaterials.find(m => m.name === selectedMaterialTypeName);
  }, [selectedMaterialTypeName, availableMaterials]);
  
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
      const currentMaterial = availableMaterials.find(m => m.name === materialTypeName) || selectedPrinter.materials[0];
      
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
      
      const { width, height, depth } = TIER_LIMITS[subscriptionTier as keyof typeof TIER_LIMITS].maxBuildVolume;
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
      setError(t('error_process_geometry'));
      setAppState("error");
    }
  }, [selectedPrinter, t, costForm, availableMaterials, subscriptionTier]);

  React.useEffect(() => {
    if (selectedMaterialType && selectedMaterialType.colors.length > 0) {
      const currentMaterialColorName = costForm.getValues("materialColorName");
      const colorExists = selectedMaterialType.colors.some(c => c.name === currentMaterialColorName);
      if (!colorExists) {
        costForm.setValue("materialColorName", selectedMaterialType.colors[0].name);
      }
    }
  }, [selectedMaterialType, costForm]);
  
  React.useEffect(() => {
    const isEnterpriseMaterialSelected = ENTERPRISE_MATERIALS.some(m => m.name === selectedMaterialTypeName);
    if (subscriptionTier !== 'enterprise' && isEnterpriseMaterialSelected) {
      costForm.setValue('materialTypeName', STANDARD_MATERIALS[0].name);
    }
  }, [subscriptionTier, selectedMaterialTypeName, costForm]);

  const handleFileChange = (newFiles: FileList | null) => {
    if (newFiles && newFiles.length > 0) {
      const validFiles = Array.from(newFiles).filter(file => 
        file.name.toLowerCase().endsWith(".stl") || 
        file.name.toLowerCase().endsWith(".obj") ||
        file.name.toLowerCase().endsWith(".3mf")
      );
      
      if (validFiles.length !== newFiles.length) {
          setError(t('error_invalid_file_type'));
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
        title: t('toast_cannot_estimate_title'),
        description: t('toast_model_too_large_desc'),
        variant: "destructive"
      })
      return;
    }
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
      setError(t('error_cost_estimation_failed'));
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
      setError(t('error_settings_suggestion_failed'));
    } finally {
      setAppState("ready");
    }
  };
  
  const handleRequestQuote = () => {
    if (!modelData || !costEstimate || !settingsSuggestion) {
        toast({
            title: t('toast_info_missing_title'),
            description: t('toast_info_missing_desc'),
            variant: "destructive",
        });
        return;
    }

    const subject = t('email_subject');
    const body = `
${t('email_greeting')}

${t('email_body_intro')}

---
${t('email_section_printer_material')}:
- ${selectedPrinter.name}
- ${t('email_field_material')}: ${costForm.getValues("materialTypeName")} (${costForm.getValues("materialColorName")})

---
${t('email_section_models', files.length)}:
${files.map(f => `- ${f.name}`).join('\n')}

---
${t('email_section_cost_estimation')}:
- ${t('email_field_total_cost')}: ${formatCurrency(costEstimate.totalCost)}
- ${t('email_field_base_fee')}: ${formatCurrency(costEstimate.baseFee)}
- ${t('email_field_material_cost', costEstimate.materialGrams.toFixed(2))}: ${formatCurrency(costEstimate.materialCost)}
- ${t('email_field_machine_time', costEstimate.printTimeHours.toFixed(2))}: ${formatCurrency(costEstimate.machineTimeCost)}

---
${t('email_section_ai_recommendations')}:
- ${t('email_field_layer_height')}: ${settingsSuggestion.layerHeight} mm
- ${t('email_field_infill_density')}: ${settingsSuggestion.infillDensity}%
- ${t('email_field_print_speed')}: ${settingsSuggestion.printSpeed} mm/s
- ${t('email_field_supports')}: ${settingsSuggestion.supportMaterial ? t('common_yes') : t('common_no')}
- ${t('email_field_other')}: ${settingsSuggestion.otherRecommendations || t('common_na')}

---
${t('email_section_user_description')}:
${settingsForm.getValues('modelDescription')}
    `;

    window.location.href = `mailto:info@cheops.lu?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

    toast({
      title: t('toast_quote_prepared_title'),
      description: t('toast_quote_prepared_desc'),
      variant: "default",
    });
  };

  const handleFrontImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (loadEvent) => {
        setStudioFrontImage(loadEvent.target?.result as string);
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
  
  const handleAutoGenerateCollage = () => {
    if (subscriptionTier === 'free') {
        toast({
            title: "Premium Feature",
            description: "Please upgrade to a Basic or Enterprise plan to use this feature.",
            variant: "destructive"
        })
        return;
    }
    
    // Simulate generation process
    setStudioGenerationStatus(t('studio_progress_generating'));
    setStudioGenerationProgress(0);
    let progress = 0;
    const interval = setInterval(() => {
        progress += 10;
        setStudioGenerationProgress(progress);
        if (progress >= 100) {
            clearInterval(interval);
            setStudioGenerationStatus(t('studio_progress_done'));
        }
    }, 500);
  };
  
  const handleTutorialToggle = (checked: boolean) => {
    setIsTutorialMode(checked);
    if (checked) {
      setIsRainbowGlow(true);
      setTimeout(() => {
        setIsRainbowGlow(false);
      }, 5000);
    }
  };

  const isProcessing = ["loading_model", "processing_model", "estimating_cost", "suggesting_settings"].includes(appState);

  const objectsRef = React.useRef<THREE.Mesh[]>([]);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      toast({
        title: t('studio_copy_prompt_toast_title'), 
        description: t('studio_copy_prompt_toast_desc')
      })
    });
  };
  
  return (
    <div className={cn("min-h-screen bg-background text-foreground", isRainbowGlow && "rainbow-glow-active")} onDragEnter={handleDragEnter}>
      <header className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 border-b">
          <div className="flex items-center gap-4">
              <Logo className="h-12 w-12 text-primary" />
              <div>
                <h1 className="text-3xl font-headline font-bold text-primary-foreground/90">CheopsPrintCost</h1>
                <p className="text-muted-foreground">{t('app_subtitle')}</p>
              </div>
          </div>
          <div className="flex items-center gap-4">
             <InfoTooltip isTutorialMode={isTutorialMode} content={t('tooltip_tutorial_switch')}>
                <div className="flex items-center space-x-2">
                    <Switch id="tutorial-mode" checked={isTutorialMode} onCheckedChange={handleTutorialToggle} />
                    <Label htmlFor="tutorial-mode">{t('tutorial_mode')}</Label>
                </div>
            </InfoTooltip>
            <InfoTooltip isTutorialMode={isTutorialMode} content={t('tooltip_language_switcher')}>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="icon">
                            <Languages className="h-5 w-5"/>
                            <span className="sr-only">{t('change_language')}</span>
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
            </InfoTooltip>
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
              <h2 className="text-2xl font-bold">{t('drop_models_here')}</h2>
              <p className="text-lg">{t('drop_models_supported_formats')}</p>
            </div>
          </div>
        )}

        <Tabs defaultValue="cost-estimator" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
                <InfoTooltip isTutorialMode={isTutorialMode} content={t('tooltip_cost_estimator_tab')}>
                    <TabsTrigger value="cost-estimator">{t('tab_cost_estimator')}</TabsTrigger>
                </InfoTooltip>
                <InfoTooltip isTutorialMode={isTutorialMode} content={t('tooltip_3d_studio_tab')}>
                    <TabsTrigger value="3d-studio">{t('tab_3d_studio')}</TabsTrigger>
                </InfoTooltip>
            </TabsList>
          <TabsContent value="cost-estimator">
            <InfoTooltip isTutorialMode={isTutorialMode} content={t('tooltip_model_viewer')}>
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
            </InfoTooltip>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-8">
                <div className="flex flex-col gap-8 lg:col-span-1">
                    {/* File Upload & Printer Selection */}
                    <Card>
                        <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <UploadCloud className="text-primary" />
                            {t('upload_configure_title')}
                        </CardTitle>
                        <CardDescription>{t('upload_configure_desc')}</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div>
                                <InfoTooltip isTutorialMode={isTutorialMode} content={t('tooltip_printer_select')}>
                                    <div>
                                        <Label htmlFor="printer-select">{t('printer_label')}</Label>
                                        <Select onValueChange={(value) => setSelectedPrinter(PRINTERS.find(p => p.name === value) || PRINTERS[0])} defaultValue={selectedPrinter.name}>
                                        <SelectTrigger id="printer-select">
                                            <SelectValue placeholder={t('select_printer_placeholder')} />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {PRINTERS.map(printer => (
                                            <SelectItem key={printer.name} value={printer.name} disabled={subscriptionTier !== 'enterprise' && TIER_LIMITS.enterprise.printers.includes(printer.name)}>
                                                {printer.name} ({printer.buildVolume.width}x{printer.buildVolume.depth}x{printer.buildVolume.height}mm)
                                                {subscriptionTier !== 'enterprise' && TIER_LIMITS.enterprise.printers.includes(printer.name) && <Badge variant="outline" className="ml-2">{t('tier_enterprise')}</Badge>}
                                            </SelectItem>
                                            ))}
                                        </SelectContent>
                                        </Select>
                                    </div>
                                </InfoTooltip>
                            </div>
                          
                          <div className="flex items-center justify-between">
                            <Label htmlFor="file-upload">{t('model_files_label')}</Label>
                            {subscriptionTier === 'enterprise' && <Badge variant="outline" className="border-amber-500 text-amber-500">{t('feature_multi_model')}</Badge>}
                          </div>

                           <InfoTooltip isTutorialMode={isTutorialMode} content={t('tooltip_file_upload')}>
                              <div>
                                <Input id="file-upload" type="file" accept=".stl,.obj,.3mf" className="hidden" multiple={subscriptionTier === 'enterprise'}
                                        onChange={(e) => handleFileChange(e.target.files)} disabled={isProcessing} />
                                <label htmlFor="file-upload" 
                                        className={cn("flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer hover:bg-accent transition-colors",
                                                    isProcessing ? "cursor-not-allowed opacity-50" : "")}>
                                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                        <Download className="w-8 h-8 mb-3 text-muted-foreground"/>
                                        <p className="mb-2 text-sm text-muted-foreground"><span className="font-semibold">{t('click_to_upload')}</span> {t('or_drag_and_drop')}</p>
                                    </div>
                                </label>
                              </div>
                          </InfoTooltip>

                           {files.length > 0 && (
                              <div className="space-y-2">
                                  <Label>{t('loaded_models_label')}</Label>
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
                        <CardFooter>
                             <Alert>
                                <Info className="h-4 w-4" />
                                <AlertTitle>{t('external_sites_tip_title')}</AlertTitle>
                                <AlertDescription>
                                {t('external_sites_tip_desc')
                                    .split('<1>')
                                    .map((part, i) =>
                                    i === 1 ? (
                                        <React.Fragment key={i}>
                                        <a href="https://www.printables.com" target="_blank" rel="noopener noreferrer" className="underline">Printables.com</a>
                                        {part.split('</1>')[1]}
                                        </React.Fragment>
                                    ) : (
                                        part
                                    )
                                    )
                                    .reduce((acc: React.ReactNode[], part: any) => {
                                    if (typeof part === 'string') {
                                        return acc.concat(
                                        part.split('<2>').map((subPart: any, j: number) =>
                                            j === 1 ? (
                                            <React.Fragment key={`${j}-2`}>
                                                <a href="https://www.thingiverse.com" target="_blank" rel="noopener noreferrer" className="underline">Thingiverse.com</a>
                                                {subPart.split('</2>')[1]}
                                            </React.Fragment>
                                            ) : (
                                            subPart
                                            )
                                        )
                                        );
                                    }
                                    return acc.concat(part);
                                    }, [] as React.ReactNode[])}
                                </AlertDescription>
                            </Alert>
                        </CardFooter>
                    </Card>
                    
                    {error && (
                        <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertTitle>{t('error_title')}</AlertTitle>
                        <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}

                </div>
                <div className="flex flex-col gap-8 lg:col-span-2">
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
                        {/* Model Data */}
                        {modelData && appState === 'ready' && (
                            <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                <Info className="text-primary" />
                                {t('model_info_title')}
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="grid grid-cols-1 gap-4 text-sm">
                                {printCheck === 'too_large' && modelData.dimensions && (
                                    <Alert variant="destructive">
                                        <XCircle className="h-4 w-4" />
                                        <AlertTitle>{t('alert_model_too_large_title')}</AlertTitle>
                                        <AlertDescription>
                                            {t('alert_model_too_large_desc', modelData.dimensions.width.toFixed(1), modelData.dimensions.depth.toFixed(1), modelData.dimensions.height.toFixed(1), TIER_LIMITS[subscriptionTier as keyof typeof TIER_LIMITS].maxBuildVolume.width, TIER_LIMITS[subscriptionTier as keyof typeof TIER_LIMITS].maxBuildVolume.depth, TIER_LIMITS[subscriptionTier as keyof typeof TIER_LIMITS].maxBuildVolume.height)}
                                        </AlertDescription>
                                    </Alert>
                                )}
                                {printCheck === 'ok' && (
                                    <Alert>
                                        <CheckCircle className="h-4 w-4" />
                                        <AlertTitle>{t('alert_ready_to_print_title')}</AlertTitle>
                                        <AlertDescription>
                                            {t('alert_ready_to_print_desc')}
                                        </AlertDescription>
                                    </Alert>
                                )}
                                <div className="flex items-center justify-between text-xs">
                                  <span>{t('ai_analysis_label')}</span>
                                  {subscriptionTier !== 'free' ? 
                                    <Badge variant="outline" className="border-purple-500 text-purple-500">
                                      <Crown className="mr-1 h-3 w-3" />
                                      {t('tier_basic')}
                                    </Badge> :
                                    <Badge variant="outline" className="border-gray-500 text-gray-500">{t('tier_free')}</Badge>
                                  }
                                </div>


                                {modelData.modelInfos.map((info, index) => (
                                  <div key={index} className="p-2 rounded-md bg-secondary/20">
                                    <p className="font-semibold truncate">{info.name}</p>
                                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 mt-1 text-muted-foreground">
                                      <div className="flex items-center gap-2"><Scaling className="h-4 w-4"/>{t('volume_label')}:</div>
                                      <div>{info.volume.toFixed(2)} cm³</div>
                                      <div className="flex items-center gap-2"><HardHat className="h-4 w-4"/>{t('material_shell_label')}:</div>
                                      <div>{info.materialGrams.toFixed(2)} g</div>
                                    </div>
                                  </div>
                                ))}
                                 <Separator />
                                 <div className="font-bold grid grid-cols-2 gap-4">
                                    <div>{t('total_volume_label')}:</div>
                                    <div>{modelData.totalVolumeCm3.toFixed(2)} cm³</div>
                                    <div>{t('total_material_shell_label')}:</div>
                                    <div>{modelData.totalMaterialGrams.toFixed(2)} g</div>
                                </div>
                            </CardContent>
                            </Card>
                        )}

                        {/* Cost Estimator */}
                        {modelData && appState !== 'loading_model' && appState !== 'processing_model' && (
                            <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                <Calculator className="text-primary" />
                                {t('cost_estimator_title')}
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
                                            <InfoTooltip isTutorialMode={isTutorialMode} content={t('tooltip_complexity_select')}>
                                                <div>
                                                    <FormLabel>{t('complexity_supports_label')}</FormLabel>
                                                    <Select onValueChange={field.onChange} defaultValue={field.value} disabled={printCheck !== 'ok'}>
                                                        <FormControl>
                                                        <SelectTrigger>
                                                            <SelectValue placeholder={t('select_complexity_placeholder')} />
                                                        </SelectTrigger>
                                                        </FormControl>
                                                        <SelectContent>
                                                        <SelectItem value="simple">{t('complexity_simple')}</SelectItem>
                                                        <SelectItem value="moderate">{t('complexity_moderate')}</SelectItem>
                                                        <SelectItem value="complex">{t('complexity_complex')}</SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                </div>
                                            </InfoTooltip>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                    />
                                    <FormField
                                      control={costForm.control}
                                      name="layerHeight"
                                      render={({ field }) => (
                                        <FormItem>
                                          <InfoTooltip isTutorialMode={isTutorialMode} content={t('tooltip_layer_height_select')}>
                                            <div>
                                                <FormLabel>{t('layer_height_quality_label')}</FormLabel>
                                                <Select onValueChange={(val) => field.onChange(parseFloat(val))} defaultValue={String(field.value)} disabled={printCheck !== 'ok'}>
                                                    <FormControl>
                                                    <SelectTrigger>
                                                        <SelectValue placeholder={t('select_quality_placeholder')} />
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
                                            </div>
                                          </InfoTooltip>
                                          <FormMessage />
                                        </FormItem>
                                      )}
                                    />
                                     <FormField
                                      control={costForm.control}
                                      name="materialTypeName"
                                      render={({ field }) => (
                                        <FormItem className="sm:col-span-2">
                                           <InfoTooltip isTutorialMode={isTutorialMode} content={t('tooltip_material_select')}>
                                            <div>
                                              <FormLabel>{t('printing_material_label')}</FormLabel>
                                              <Select onValueChange={field.onChange} defaultValue={field.value} disabled={printCheck !== 'ok'}>
                                                <FormControl>
                                                  <SelectTrigger>
                                                    <SelectValue placeholder={t('select_material_placeholder')} />
                                                  </SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    <SelectGroup>
                                                        <SelectLabel>{t('material_group_standard')}</SelectLabel>
                                                        {STANDARD_MATERIALS.map(m => (
                                                            <SelectItem key={m.name} value={m.name}>
                                                            {m.name}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectGroup>
                                                    <SelectGroup>
                                                        <SelectLabel>{t('material_group_enterprise')}</SelectLabel>
                                                        {ENTERPRISE_MATERIALS.map(m => (
                                                            <SelectItem key={m.name} value={m.name} disabled={subscriptionTier !== 'enterprise'}>
                                                                <div className="flex items-center justify-between w-full">
                                                                    <span>{m.name}</span>
                                                                    {subscriptionTier !== 'enterprise' && <Badge variant="outline" className="ml-2 border-amber-500 text-amber-500">{t('tier_enterprise')}</Badge>}
                                                                </div>
                                                            </SelectItem>
                                                        ))}
                                                    </SelectGroup>
                                                </SelectContent>
                                              </Select>
                                            </div>
                                          </InfoTooltip>
                                          <FormMessage />
                                        </FormItem>
                                      )}
                                    />
                                     <FormField
                                      control={costForm.control}
                                      name="materialColorName"
                                      render={({ field }) => (
                                        <FormItem>
                                          <InfoTooltip isTutorialMode={isTutorialMode} content={t('tooltip_color_select')}>
                                            <div>
                                                <FormLabel>{t('color_type_label')}</FormLabel>
                                                <Select onValueChange={field.onChange} value={field.value} disabled={printCheck !== 'ok' || !selectedMaterialType}>
                                                    <FormControl>
                                                    <SelectTrigger>
                                                        <SelectValue placeholder={t('select_color_type_placeholder')} />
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
                                            </div>
                                          </InfoTooltip>
                                          <FormMessage />
                                        </FormItem>
                                      )}
                                    />
                                    <FormField
                                      control={costForm.control}
                                      name="infillPercentage"
                                      render={({ field }) => (
                                        <FormItem>
                                          <InfoTooltip isTutorialMode={isTutorialMode} content={t('tooltip_infill_select')}>
                                            <div>
                                                <FormLabel>{t('infill_density_label')}</FormLabel>
                                                <Select onValueChange={(val) => field.onChange(parseInt(val))} defaultValue={String(field.value)} disabled={printCheck !== 'ok'}>
                                                    <FormControl>
                                                    <SelectTrigger>
                                                        <SelectValue placeholder={t('select_infill_density_placeholder')} />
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
                                            </div>
                                          </InfoTooltip>
                                          <FormMessage />
                                        </FormItem>
                                      )}
                                    />
                                   
                                </CardContent>
                                <CardFooter className="flex flex-col items-start gap-4">
                                     <InfoTooltip isTutorialMode={isTutorialMode} content={t('tooltip_estimate_cost_button')}>
                                        <Button type="submit" disabled={isProcessing || printCheck !== 'ok'}>
                                            <Euro className="mr-2 h-4 w-4" />
                                            {t('estimate_cost_button')}
                                        </Button>
                                     </InfoTooltip>
                                    {costEstimate && (
                                    <div className="w-full space-y-4 rounded-lg bg-secondary/30 p-4">
                                        <h3 className="font-bold text-lg">{t('estimated_cost_label')}: {formatCurrency(costEstimate.totalCost)}</h3>
                                        <Separator />
                                        <div className="space-y-2 text-sm">
                                            <p className="flex justify-between"><span>{t('base_fee_label')}:</span> <span>{formatCurrency(costEstimate.baseFee)}</span></p>
                                            <p className="flex justify-between"><span>{t('material_cost_label', costEstimate.materialGrams.toFixed(2))}:</span> <span>{formatCurrency(costEstimate.materialCost)}</span></p>
                                            <p className="flex justify-between"><span>{t('machine_time_label', costEstimate.printTimeHours.toFixed(2))}:</span> <span>{formatCurrency(costEstimate.machineTimeCost)}</span></p>
                                        </div>
                                        
                                    </div>
                                    )}
                                </CardFooter>
                                </form>
                            </Form>
                            </Card>
                        )}
                    </div>
                     {/* AI Settings Suggester & Quote Request */}
                    {modelData && costEstimate && (
                        <Card>
                            <CardHeader>
                            <CardTitle className="flex items-center justify-between"><div className="flex items-center gap-2"><Wrench className="text-primary" />{t('ai_settings_quote_title')}</div>
                              {subscriptionTier === 'enterprise' && <Badge variant="outline" className="border-amber-500 text-amber-500">{t('feature_pdf_quote')}</Badge>}
                            </CardTitle>
                            <CardDescription>{t('ai_settings_quote_desc')}</CardDescription>
                            </CardHeader>
                            <Form {...settingsForm}>
                            <form onSubmit={settingsForm.handleSubmit(onSettingsSubmit)}>
                                <CardContent className="space-y-4">
                                <FormField control={settingsForm.control} name="modelDescription" render={({ field }) => (
                                    <FormItem>
                                        <InfoTooltip isTutorialMode={isTutorialMode} content={t('tooltip_model_description_input')}>
                                            <div>
                                                <FormLabel>{t('model_description_label')}</FormLabel>
                                                <FormControl>
                                                <Textarea placeholder={t('model_description_placeholder')} {...field} />
                                                </FormControl>
                                            </div>
                                        </InfoTooltip>
                                        <FormMessage />
                                    </FormItem>
                                    )} />
                                </CardContent>
                                <CardFooter className="flex flex-col sm:flex-row items-start gap-4">
                                  <div className="flex flex-col sm:flex-row w-full sm:w-auto gap-2">
                                     <InfoTooltip isTutorialMode={isTutorialMode} content={t('tooltip_suggest_settings_button')}>
                                        <Button type="submit" variant="secondary" disabled={isProcessing}>
                                            {appState === 'suggesting_settings' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wrench className="mr-2 h-4 w-4" />}
                                            {t('suggest_settings_button')}
                                        </Button>
                                     </InfoTooltip>
                                     <InfoTooltip isTutorialMode={isTutorialMode} content={t('tooltip_request_quote_button')}>
                                        <Button onClick={handleRequestQuote} className="w-full sm:w-auto" variant="default" disabled={!settingsSuggestion}>
                                            <Mail className="mr-2 h-4 w-4" />
                                            {t('request_quote_button')}
                                        </Button>
                                      </InfoTooltip>
                                  </div>
                                {settingsSuggestion && (
                                    <div className="w-full space-y-2 rounded-lg bg-secondary/30 p-4 text-sm mt-4 sm:mt-0">
                                        <h3 className="font-bold mb-2">{t('recommended_settings_label')}:</h3>
                                        <p className="flex justify-between"><span>{t('layer_height_label')}:</span> <span>{settingsSuggestion.layerHeight} mm</span></p>
                                        <p className="flex justify-between"><span>{t('infill_density_short_label')}:</span> <span>{settingsSuggestion.infillDensity}%</span></p>
                                        <p className="flex justify-between"><span>{t('print_speed_label')}:</span> <span>{settingsSuggestion.printSpeed} mm/s</span></p>
                                        <p className="flex justify-between"><span>{t('supports_label')}:</span> <span>{settingsSuggestion.supportMaterial ? t('common_yes') : t('common_no')}</span></p>
                                        {settingsSuggestion.otherRecommendations && <p><strong>{t('other_recommendations_label')}:</strong> {settingsSuggestion.otherRecommendations}</p>}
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
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
              
              <div className="space-y-6">
                <Card className={cn("bg-gradient-to-br from-primary/10 to-transparent", subscriptionTier === 'free' && "opacity-60")}>
                   <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      {t('studio_feature1_title')}
                      <Badge variant="outline" className="text-purple-400 border-purple-400">
                        <Crown className="mr-1 h-3 w-3" />
                        {t('tier_basic')}
                      </Badge>
                    </CardTitle>
                    <CardDescription>{t('studio_feature1_desc')}</CardDescription>
                  </CardHeader>
                  <CardContent>
                      <Label htmlFor="front-image-upload" className="w-full h-48 border-2 border-dashed rounded-lg cursor-pointer hover:bg-accent transition-colors flex flex-col items-center justify-center relative">
                        {studioFrontImage ? (
                          <img src={studioFrontImage} alt="Front-Vue" className="object-contain w-full h-full rounded-lg" />
                        ) : (
                          <>
                            <Download className="w-12 h-12 mb-3 text-muted-foreground"/>
                            <p className="mb-2 text-muted-foreground"><span className="font-semibold">{t('studio_upload_front_view')}</span></p>
                          </>
                        )}
                      </Label>
                      <Input id="front-image-upload" type="file" accept="image/*" className="hidden" onChange={handleFrontImageUpload} disabled={subscriptionTier === 'free'}/>
                  </CardContent>
                  <CardFooter className="flex-col items-start gap-4">
                    <Button onClick={handleAutoGenerateCollage} disabled={subscriptionTier === 'free' || !studioFrontImage} className="w-full">
                      <Cuboid className="mr-2 h-4 w-4" />
                      {t('studio_generate_grid_button')}
                    </Button>
                    {(studioGenerationProgress > 0) && (
                      <div className="w-full space-y-2">
                        <Progress value={studioGenerationProgress} className="w-full" />
                        <p className="text-sm text-muted-foreground">{studioGenerationStatus}</p>
                      </div>
                    )}
                  </CardFooter>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>{t('studio_feature2_title')}</CardTitle>
                    <CardDescription>{t('studio_feature2_desc')}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                     <Label htmlFor="collage-upload" className="w-full h-48 border-2 border-dashed rounded-lg cursor-pointer hover:bg-accent transition-colors flex flex-col items-center justify-center">
                        {studioCollage ? (
                          <img src={studioCollage} alt={t('studio_collage_alt')} className="object-contain w-full h-full rounded-lg" />
                        ) : (
                          <>
                            <Download className="w-12 h-12 mb-3 text-muted-foreground"/>
                            <p className="mb-2 text-muted-foreground"><span className="font-semibold">{t('studio_upload_collage_cta')}</span></p>
                            <p className="text-xs text-muted-foreground">{t('studio_upload_collage_desc')}</p>
                          </>
                        )}
                      </Label>
                      <Input id="collage-upload" type="file" accept="image/*" className="hidden" onChange={handleCollageUpload} />
                      <Button asChild variant="outline" className="w-full">
                        <a href="https://meshy.ai" target="_blank" rel="noopener noreferrer">{t('studio_goto_meshy')}</a>
                      </Button>
                  </CardContent>
                </Card>
              </div>

              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>{t('studio_tutorial_title')}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6 text-sm text-muted-foreground">
                    <p>
                        {t('studio_tutorial_intro').split('<1>').map((part, index) => 
                          index === 1 ? <a key={index} href="https://gemini.google.com/" target="_blank" rel="noopener noreferrer" className="text-primary underline">Gemini</a> : part
                        )}
                    </p>
                    
                    <div>
                        <h3 className="font-semibold text-foreground mb-2">{t('studio_tutorial_part1_title')}</h3>
                        <ol className="list-decimal list-inside space-y-2">
                          <li>{t('studio_tutorial_part1_step1')}</li>
                          <li>{t('studio_tutorial_part1_step2')}</li>
                          <li>{t('studio_tutorial_part1_step3')}
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button variant="ghost" size="sm" className="w-full justify-start text-left h-auto mt-2" onClick={() => copyToClipboard(t('studio_tutorial_part1_prompt'))}>
                                    <pre className="text-xs bg-secondary p-2 rounded-md block w-full whitespace-pre-wrap font-code">{t('studio_tutorial_part1_prompt')}</pre>
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>{t('studio_copy_prompt_tooltip')}</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </li>
                          <li>{t('studio_tutorial_part1_step4')}</li>
                        </ol>
                    </div>

                    <div>
                        <h3 className="font-semibold text-foreground mb-2">{t('studio_tutorial_part2_title')}</h3>
                         <ol className="list-decimal list-inside space-y-2">
                          <li>{t('studio_tutorial_part2_step1')}</li>
                          <li>{t('studio_tutorial_part2_step2')}
                            <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button variant="ghost" size="sm" className="w-full justify-start text-left h-auto mt-2" onClick={() => copyToClipboard(t('studio_tutorial_part2_prompt'))}>
                                      <pre className="text-xs bg-secondary p-2 rounded-md block w-full whitespace-pre-wrap font-code">{t('studio_tutorial_part2_prompt')}</pre>
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>{t('studio_copy_prompt_tooltip')}</p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                          </li>
                           <li>{t('studio_tutorial_part2_step3')}</li>
                           <li>{t('studio_tutorial_part2_step4')}</li>
                        </ol>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
