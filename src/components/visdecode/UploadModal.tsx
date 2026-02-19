import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { CodePanel } from "./CodePanel"
import { chartsRepo } from "@/lib/chartsRepo"
import { Image as ImageIcon, Code2, UploadCloud, Sparkles, ScanSearch } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import WebSocketManager from "@/lib/websocketManager"
import { RuleViolation } from "@/types/ruleViolation"
import { ChartData, ExampleChart, GeneratedChartData, RuleCheckingProgress } from "@/types/chart"
import { API_BASE_URL, STORAGE_KEYS, DEFAULT_MODEL, UI_CONFIG } from "@/lib/constants"
import { generateChartTitle, urlToFile } from "@/lib/chartUtils"

interface UploadModalProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  setUpload: (v: ChartData) => void;
  upload?: ExampleChart | null;
  onCheckingStateChange?: (isChecking: boolean) => void;
  onViolationsUpdate?: (violations: RuleViolation[]) => void;
  onProgressUpdate?: (progress: RuleCheckingProgress) => void;
}

/**
 * Modal for uploading and analyzing charts
 * Supports both image upload and direct code input
 */
export function UploadModal({
  open,
  onOpenChange,
  setUpload,
  upload,
  onCheckingStateChange,
  onViolationsUpdate,
  onProgressUpdate
}: UploadModalProps) {
  const [tab, setTab] = useState<string>(() => localStorage.getItem(STORAGE_KEYS.LAST_TAB) || 'image')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [codeText, setCodeText] = useState<string>(upload?.code || '')
  const [generating, setGenerating] = useState(false)

  // Separate state for each tab
  const [imageTabData, setImageTabData] = useState<GeneratedChartData>({
    genCode: '',
    sessionId: upload?.id || '',
    generatedURL: '',
    generatedImage: ''
  })

  const [codeTabData, setCodeTabData] = useState<GeneratedChartData>({
    genCode: '',
    sessionId: upload?.id || '',
    generatedURL: '',
    generatedImage: ''
  })

  const [model, setModel] = useState<string>(DEFAULT_MODEL)
  const [title, setTitle] = useState<string>(upload?.title || '')
  const [loading, setLoading] = useState(false)
  const [loadingMessage, setLoadingMessage] = useState('')
  const { toast } = useToast()
  const [progress, setProgress] = useState<RuleCheckingProgress>({ current: 0, total: 0, rule: '' });
  const [violations, setViolations] = useState<RuleViolation[]>([]);
  const [isChecking, setIsChecking] = useState(false);

  const imageUploadRef = useRef<HTMLInputElement>(null)
  const cameraInputRef = useRef<HTMLInputElement>(null)
  const violationsRef = useRef<RuleViolation[]>([])

  useEffect(() => { localStorage.setItem(STORAGE_KEYS.LAST_TAB, tab) }, [tab])

  // Reset state when modal closes
  useEffect(() => {
    if (!open) {
      setLoading(false);
      setLoadingMessage('');
      setGenerating(false);
    }
  }, [open])

  // Notify parent when violations change
  useEffect(() => {
    if (onViolationsUpdate && violations.length > 0) {
      onViolationsUpdate(violations);
    }
  }, [violations, onViolationsUpdate])

  const onDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    const f = e.dataTransfer.files?.[0]
    if (f) setImageFile(f)
  }, [])

  const canGenerate = useMemo(() =>
    (tab === 'image' && !!imageFile) || (tab === 'code' && codeText.trim().length > 0) || (upload)
    , [tab, imageFile, codeText, upload])

  /**
   * Generates chart preview from uploaded image or code
   */
  const handleGenerate = async () => {
    setGenerating(true)
    setLoadingMessage('Decoding chart...')
    setLoading(true)
    try {
      if (tab === 'image' && (imageFile || upload)) {
        let file: File;
        if (imageFile) {
          file = imageFile;
        } else if (upload?.image_url) {
          file = await urlToFile(`${API_BASE_URL}/${upload.image_url}`, "image.jpg");
        } else {
          throw new Error('No image available');
        }

        const { code, generated_image_url, session_id } = await extractChartCode(file)
        setImageTabData({
          genCode: code,
          sessionId: session_id,
          generatedURL: generated_image_url,
          generatedImage: ''
        })
        await executeCode(code, session_id, generated_image_url, 'image')
      } else if (tab === 'code') {
        const { code, generated_image_url, session_id } = await submitCodeDirectly(codeText)
        setCodeTabData({
          genCode: code,
          sessionId: session_id,
          generatedURL: generated_image_url,
          generatedImage: ''
        })
        waitForImage(generated_image_url, 'code')
      }
      toast({ title: 'Generated preview' })
    } catch (e) {
      toast({ title: 'Invalid code', description: 'Please provide valid JSON spec', variant: 'destructive' })
    } finally {
      setLoading(false)
      setLoadingMessage('')
      setGenerating(false)
    }
  }

  /**
   * Extracts chart code from an uploaded image using the backend API
   */
  const extractChartCode = async (_image: File): Promise<{ code: string, generated_image_url: string, session_id: string }> => {
    const formData = new FormData()
    formData.append('image', _image)

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
    })

    if (!response.ok) {
      throw new Error('Failed to extract chart code')
    }

    const json = await response.json()
    return { code: json.updated_code, generated_image_url: json.generated_image_url, session_id: json.session_id }
  }

  /**
   * Submits code directly to generate chart image
   */
  const submitCodeDirectly = async (usercode: string) => {
    const formData = new FormData()
    formData.append('user_code', usercode)

    const response = await fetch(`${API_BASE_URL}/submit_code_directly`, {
      method: 'POST',
      body: formData,
    })

    if (!response.ok) {
      throw new Error('Failed to submit code')
    }

    const json = await response.json()
    return { code: json.updated_code, generated_image_url: json.generated_image_url, session_id: json.session_id }
  }

  /**
   * Executes the chart code and generates the image
   */
  const executeCode = async (edited_code: string, session_id: string, original_url: string, targetTab: 'image' | 'code') => {
    const formData = new FormData()
    formData.append('edited_code', edited_code)
    formData.append('session_id', session_id)
    formData.append('original_url', original_url)

    const response = await fetch(`${API_BASE_URL}/execute_code`, {
      method: 'POST',
      body: formData,
    })

    const json = await response.json()
    const newGeneratedURL = json.generated_image_url

    if (targetTab === 'image') {
      setImageTabData(prev => ({ ...prev, generatedURL: newGeneratedURL }))
    } else {
      setCodeTabData(prev => ({ ...prev, generatedURL: newGeneratedURL }))
    }

    waitForImage(newGeneratedURL, targetTab)
  }

  /**
   * Waits for the image to be available at the given URL with retries
   */
  const waitForImage = async (url: string, targetTab: 'image' | 'code') => {
    try {
      const res = await fetch(`${API_BASE_URL}${url}`, {
        method: 'HEAD',
      });
      if (res.ok) {
        const imageUrl = `${API_BASE_URL}${url}?t=${Date.now()}`
        if (targetTab === 'image') {
          setImageTabData(prev => ({ ...prev, generatedImage: imageUrl }))
        } else {
          setCodeTabData(prev => ({ ...prev, generatedImage: imageUrl }))
        }
      } else {
        setTimeout(() => waitForImage(url, targetTab), UI_CONFIG.IMAGE_WAIT_RETRY_DELAY);
      }
    } catch {
      setTimeout(() => waitForImage(url, targetTab), UI_CONFIG.IMAGE_WAIT_RETRY_DELAY);
    }
  }

  /**
   * Starts the rule checking process via WebSocket
   */
  const startRuleChecking = async (sessionId: string, formData: FormData) => {
    const wsManager = new WebSocketManager();

    // Reset violations state
    setViolations([]);
    violationsRef.current = []; // Also reset the ref
    if (onCheckingStateChange) onCheckingStateChange(true);

    // Set up event listeners
    wsManager.onProgress((current, total, checkingRule) => {
      const progressData = { current, total, rule: checkingRule };
      setProgress(progressData);
      if (onProgressUpdate) onProgressUpdate(progressData);
      console.log(`Progress: ${current}/${total} - Checking: ${checkingRule}`);
    });

    wsManager.onViolationFound((ruleData) => {
      // Add violation in real-time as it arrives
      const violation: RuleViolation = {
        rule_name: ruleData.rule_name || 'Unknown Rule',
        rule_data: ruleData.rule_data,
        justification: ruleData.justification || 'No justification provided',
        tooltip: ruleData.tooltip || ruleData.rule_name || 'Rule violation detected'
      };

      setViolations(prev => {
        const updated = [...prev, violation];
        violationsRef.current = updated; // Keep ref in sync
        return updated;
      });
      console.log('Violation found:', violation);
    });

    wsManager.onComplete((totalViolations) => {
      console.log('Rule checking complete!', totalViolations);
      setIsChecking(false);
      if (onCheckingStateChange) onCheckingStateChange(false);
    });

    try {
      await wsManager.connect();
      wsManager.startRuleChecking(sessionId);
      setIsChecking(true);

      // Also make HTTP request to improve_code
      const response = await fetch(`${API_BASE_URL}/improve_code`, {
        method: 'POST',
        body: formData
      });

      return response.json();
    } catch (error) {
      console.error('Error starting rule checking:', error);
      setIsChecking(false);
      if (onCheckingStateChange) onCheckingStateChange(false);
      throw error;
    }
  };

  /**
   * Analyzes the chart and starts rule checking
   */
  const handleAnalyze = async () => {
    const currentData = tab === 'image' ? imageTabData : codeTabData
    const { genCode, sessionId, generatedURL } = currentData

    const finalTitle = title.trim() || generateChartTitle()

    // Create the chart item
    const item = await chartsRepo.create({ id: sessionId, title: finalTitle, code: genCode, image_url: generatedURL })
    await chartsRepo.setModel({ id: item.id, model })

    // Set upload immediately so user can see the chart
    const chartItem = chartsRepo.get(item.id);
    if (chartItem) {
      setUpload(chartItem as ChartData);
    }

    // Close the modal to show the main screen with real-time violations
    onOpenChange(false)

    // Prepare form data for rule checking
    const formData = new FormData()
    formData.append('before_improvement_code', genCode)
    formData.append('before_improvement_url', generatedURL)
    formData.append('model', model)
    formData.append('session_id', sessionId)

    // Start rule checking in the background
    startRuleChecking(sessionId, formData)
      .then(async (json) => {
        // Store violations and suggestions when complete
        await chartsRepo.addViolations({ id: item.id, violations: violationsRef.current })
        await chartsRepo.addSuggestions({ id: item.id, suggestions: json.improve_recom || [] })

        // Update the upload state with final data
        const updatedChart = chartsRepo.get(item.id);
        if (updatedChart) {
          setUpload(updatedChart as ChartData);
        }
      })
      .catch(() => {
        toast({ title: 'Analysis failed', description: 'Please try again later', variant: 'destructive' })
      })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl overflow-y-auto w-[95vw] sm:w-full" style={{ maxHeight: "90vh" }}>
        <DialogHeader>
          <DialogTitle>Upload</DialogTitle>
        </DialogHeader>

        {
          loading ?
            <div className="flex items-center justify-center min-h-[200px] sm:min-h-[300px]">
              <div className="flex flex-col items-center gap-4">
                <img src="/loading-animation.gif" alt="Loading" className="h-10 w-10" />
                <p className="text-muted-foreground text-sm sm:text-base">{loadingMessage || 'Analyzing chart...'}</p>
              </div>
            </div>
            :
            <>
              <div className="mb-4">
                <Label htmlFor="chart-title" className="text-sm sm:text-base">Chart Title (optional)</Label>
                <Input
                  id="chart-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1"
                  placeholder="Leave empty to auto-generate"
                  autoFocus={false}
                />
              </div>
              <Tabs value={tab} onValueChange={setTab} className="mt-2">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="image" aria-label="Image tab" className="text-xs sm:text-sm">
                    <ImageIcon className="mr-1 sm:mr-2 h-3 w-3 sm:h-4 sm:w-4" /> Image
                  </TabsTrigger>
                  <TabsTrigger value="code" aria-label="Code tab" className="text-xs sm:text-sm">
                    <Code2 className="mr-1 sm:mr-2 h-3 w-3 sm:h-4 sm:w-4" /> Code
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="image" className="space-y-3">
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={onDrop}
                    onClick={() => { imageUploadRef.current?.click() }}
                    className="rounded-lg sm:rounded-xl border border-dashed p-4 sm:p-6 text-center text-muted-foreground cursor-pointer hover:border-primary/50 transition-colors"
                  >
                    {
                      (imageFile || upload) ?
                        <img src={upload ? `${API_BASE_URL}/${upload.image_url}` : URL.createObjectURL(imageFile!)} alt="Uploaded chart preview" className="w-full h-48 sm:h-64 object-cover rounded-md" />
                        :
                        <>
                          <UploadCloud className="mx-auto mb-2 h-5 w-5 sm:h-6 sm:w-6" />
                          <span className="text-xs sm:text-sm">Drag & drop an image here, or click to upload</span>
                        </>
                    }

                  </div>
                  {imageFile && <span className="text-xs sm:text-sm text-muted-foreground">{imageFile.name}</span>}

                  {/* Show camera button on mobile */}
                  {!imageFile && !upload && (
                    <div className="flex gap-2 sm:hidden">
                      <Button
                        type="button"
                        variant="outline"
                        className="flex-1 text-xs"
                        onClick={() => imageUploadRef.current?.click()}
                      >
                        <UploadCloud className="mr-1 h-3 w-3" />
                        Choose File
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        className="flex-1 text-xs"
                        onClick={() => cameraInputRef.current?.click()}
                      >
                        <ImageIcon className="mr-1 h-3 w-3" />
                        Take Photo
                      </Button>
                    </div>
                  )}

                  <div className="hidden">
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                      ref={imageUploadRef}
                    />
                    <Input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                      ref={cameraInputRef}
                    />
                  </div>
                </TabsContent>

                <TabsContent value="code" className="space-y-3">
                  <Label htmlFor="code-input" className="text-sm sm:text-base">Paste chart spec (Python)</Label>
                  <CodePanel value={codeText} onChange={setCodeText} height={180} readOnly={false} />
                </TabsContent>
              </Tabs>

              {/* Show generated content only for the active tab */}
              {tab === 'image' && (imageTabData.generatedImage || imageTabData.genCode) ? (
                <div className="mt-3 grid grid-cols-1 lg:grid-cols-2 gap-3">
                  <div className="rounded-lg sm:rounded-xl border p-3 bg-card">
                    <img src={imageTabData.generatedImage} alt="Uploaded chart preview" className="w-full h-48 sm:h-64 object-cover rounded-md" />
                  </div>
                  <div className="rounded-lg sm:rounded-xl border p-3 bg-card">
                    <CodePanel value={imageTabData.genCode} readOnly height={192} />
                  </div>
                </div>
              ) : tab === 'code' && (codeTabData.generatedImage || codeTabData.genCode) ? (
                <div className="mt-3 grid grid-cols-1 lg:grid-cols-2 gap-3">
                  <div className="rounded-lg sm:rounded-xl border p-3 bg-card">
                    <img src={codeTabData.generatedImage} alt="Uploaded chart preview" className="w-full h-48 sm:h-64 object-cover rounded-md" />
                  </div>
                  <div className="rounded-lg sm:rounded-xl border p-3 bg-card">
                    <CodePanel value={codeTabData.genCode} readOnly height={192} />
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-end">
                  <div className="flex items-center gap-2">
                    <Button onClick={handleGenerate} disabled={!canGenerate || generating} className="text-xs sm:text-sm w-full sm:w-auto">
                      <ScanSearch className="mr-1 sm:mr-2 h-3 w-3 sm:h-4 sm:w-4" /> {generating ? 'Decoding…' : 'Decode'}
                    </Button>
                  </div>
                </div>
              )
              }

              {/* Show analyze button only if current tab has generated content */}
              {((tab === 'image' && imageTabData.generatedImage && imageTabData.genCode) ||
                (tab === 'code' && codeTabData.generatedImage && codeTabData.genCode)) && (
                  <div className="mt-3 space-y-3">
                    <Separator />
                    <div className="flex justify-end">
                      <Button onClick={handleAnalyze} className="text-xs sm:text-sm w-full sm:w-auto">
                        <Sparkles className="mr-1 sm:mr-2 h-3 w-3 sm:h-4 sm:w-4" /> Analyze chart
                      </Button>
                    </div>
                  </div>
                )}
            </>
        }
      </DialogContent>
    </Dialog>
  )
}
