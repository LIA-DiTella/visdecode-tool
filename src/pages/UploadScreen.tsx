import SkeletonChart from "@/components/visdecode/SkeletonChart";
import { Checkbox } from "@/components/ui/checkbox";
import { useEffect, useState, useRef } from "react";
import { UploadModal } from "@/components/visdecode/UploadModal";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { ChartItem, chartsRepo } from "@/lib/chartsRepo";
import { preloadAll, preloadImage } from "@/lib/preloadImage";
import { Plus, Undo2, Redo2, CheckCheck, Trash2 } from "lucide-react";
import Spinner from "@/components/visdecode/Spinner";
import WebSocketManager from "@/lib/websocketManager";
import { RuleViolationsList } from "@/components/visdecode/RuleViolationsList";
import { RuleViolation } from "@/types/ruleViolation";

export default function UploadScreen() {
    const [openUpload, setOpenUpload] = useState(false);
    const [loading, setLoading] = useState(false);
    const [loadingMessage, setLoadingMessage] = useState('');
    const [upload, setUpload] = useState<any>();
    const [originalUpload, setOriginalUpload] = useState<any>(null);
    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [exampleSelected, setExampleSelected] = useState<Set<string>>(new Set());
    const { toast } = useToast();
    const [listShuffled, setListShuffled] = useState<boolean>(false);
    const [chosenExample, setChosenExample] = useState<any>(null);

    // Examples state
    const [examples, setExamples] = useState<any[]>([]);
    const [loadingExamples, setLoadingExamples] = useState(false);

    // Undo/Redo state management
    const [uploadHistory, setUploadHistory] = useState<any[]>([]);
    const [appliedHistory, setAppliedHistory] = useState<string[][]>([]); // Track applied violations for each history state
    const [historyIndex, setHistoryIndex] = useState(-1);
    const [canUndo, setCanUndo] = useState(false);
    const [canRedo, setCanRedo] = useState(false);
    const [exampleList, setExampleList] = useState<string[]>(["Bars shouldn't be used when both axes are continuous. Use a line chart instead.",
        "Switch to horizontal bars for long or crowded labels to improve readability.",
        "Sort bars by value. Sorting makes comparisons easier and highlights meaningful patterns.",
        "Use a palette that's friendly for color-blind viewers", "Add value labels above bars to make comparisons clearer"]);

    const forwardMap: Record<string, string> = {
        "Bars shouldn't be used when both axes are continuous. Use a line chart instead.": "/ex1.gif",
        "Switch to horizontal bars for long or crowded labels to improve readability.": "/ex2.gif",
        "Sort bars by value. Sorting makes comparisons easier and highlights meaningful patterns.": "/ex3.gif",
        "Use a palette that's friendly for color-blind viewers": "/ex4.gif",
        "Add value labels above bars to make comparisons clearer": "/ex5.gif",
    };

    const reverseMap: Partial<Record<string, string>> = {
        "Bars shouldn't be used when both axes are continuous. Use a line chart instead.": "/revex1.gif",
        "Switch to horizontal bars for long or crowded labels to improve readability.": "/revex2.gif",
        "Sort bars by value. Sorting makes comparisons easier and highlights meaningful patterns.": "/revex3.gif",
        "Use a palette that's friendly for color-blind viewers": "/revex4.gif",
        "Add value labels above bars to make comparisons clearer": "/revex5.gif",
    };

    const BASE = "/skeletonChart.svg";

    const [currentKey, setCurrentKey] = useState<string | null>(null);
    const [isA, setIsA] = useState(true);
    const imgARef = useRef<HTMLImageElement>(null);
    const imgBRef = useRef<HTMLImageElement>(null);
    const playingRef = useRef<Promise<void>>(Promise.resolve());

    const [progress, setProgress] = useState({ current: 0, total: 0, rule: '' });
    const [violations, setViolations] = useState<RuleViolation[]>([]);
    const [isChecking, setIsChecking] = useState(false);
    const [realtimeViolations, setRealtimeViolations] = useState<RuleViolation[]>([]);
    const [appliedViolations, setAppliedViolations] = useState<string[]>([]); // Track applied rule names

    // Fetch examples on component mount
    useEffect(() => {
        const fetchExamples = async () => {
            setLoadingExamples(true);
            try {
                const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/examples`);
                if (response.ok) {
                    const data = await response.json();
                    setExamples(data.examples || []);
                }
            } catch (error) {
                console.error("Error fetching examples:", error);
                toast({ title: "Failed to load examples", variant: "destructive" });
            } finally {
                setLoadingExamples(false);
            }
        };

        fetchExamples();
    }, []);

    // Load a specific example
    const loadExample = async (exampleId: string) => {
        setLoading(true);
        setLoadingMessage('Loading example...');
        try {
            const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/examples/${exampleId}`);
            if (response.ok) {
                const exampleData = await response.json();

                setChosenExample(exampleData);
                setOpenUpload(true);
                toast({ title: `Loaded example: ${exampleData.title}` });
            } else {
                toast({ title: "Failed to load example", variant: "destructive" });
            }
        } catch (error) {
            console.error("Error loading example:", error);
            toast({ title: "Failed to load example", variant: "destructive" });
        } finally {
            setLoading(false);
            setLoadingMessage('');
        }
    };

    // Update undo/redo availability when history changes
    useEffect(() => {
        setCanUndo(historyIndex > 0);
        setCanRedo(historyIndex < uploadHistory.length - 1);
    }, [historyIndex, uploadHistory]);

    // Add upload state to history when it changes
    const addToHistory = (newUpload: any) => {
        if (!newUpload) return;

        setUploadHistory(prev => {
            // Remove any history after current index (when making new changes after undo)
            const newHistory = prev.slice(0, historyIndex + 1);
            // Add new state
            newHistory.push(JSON.parse(JSON.stringify(newUpload)));
            return newHistory;
        });

        setAppliedHistory(prev => {
            // Also save the applied violations state
            const newAppliedHistory = prev.slice(0, historyIndex + 1);
            newAppliedHistory.push([...appliedViolations]);
            return newAppliedHistory;
        });

        setHistoryIndex(prev => prev + 1);
    };

    useEffect(() => {
        const all = [BASE, ...Object.values(forwardMap), ...Object.values(reverseMap)];
        if ('requestIdleCallback' in window) {
            (window as any).requestIdleCallback(() => preloadAll(all));
        } else {
            preloadAll(all);
        }
    }, []);

    const crossfadeTo = async (url: string) => {
        await preloadImage(url);
        const next = isA ? imgBRef.current! : imgARef.current!;
        const curr = isA ? imgARef.current! : imgBRef.current!;
        next.src = url;
        next.style.opacity = "1";
        curr.style.opacity = "0";
        setIsA(!isA);
    };

    useEffect(() => {
        const key = Array.from(exampleSelected)[0] || null;
        playingRef.current = playingRef.current.then(async () => {
            if (!key) {
                await crossfadeTo(BASE);
                setCurrentKey(null);
                return;
            }

            if (currentKey && reverseMap[currentKey]) {
                console.log("Reversing", reverseMap[currentKey]);
                await crossfadeTo(reverseMap[currentKey]!);
            } else {
                await crossfadeTo(BASE);
            }

            if (currentKey) {
                await new Promise(r => setTimeout(r, 1800));
            }

            const fwd = forwardMap[key];
            if (fwd) {
                await crossfadeTo(fwd);
                setCurrentKey(key);
            } else {
                await crossfadeTo(BASE);
                setCurrentKey(null);
            }
        });
    }, [exampleSelected]);

    const applySuggestions = async () => {
        if (!upload) return;
        setLoading(true);
        setLoadingMessage('Applying suggestions...');
        console.log("Applying suggestions:", Array.from(selected));

        const formData = new FormData()
        formData.append('code', upload.code)
        formData.append('session_id', upload.id || '')
        formData.append('model', upload.model)

        // Use violations if available, otherwise fall back to suggestions
        const violationsToApply = upload.violations || [];
        const selectedViolations = violationsToApply.filter(v => selected.has(v.rule_name));

        // Send selected rule names
        selectedViolations.forEach(v => {
            formData.append('selected_recom', v.tooltip || v.rule_name);
        });

        // Send all rule names
        violationsToApply.forEach(v => {
            formData.append('all_recom', v.tooltip || v.rule_name);
        });

        formData.append('before_improvement_url', upload.image_url)

        try {
            const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/apply_recom`, {
                method: 'POST',
                body: formData
            })

            const json = await response.json()
            console.log(json)

            // Keep all violations but track which ones have been applied
            const newlyApplied = Array.from(selected);
            const allApplied = [...appliedViolations, ...newlyApplied];

            setAppliedViolations(allApplied);

            const updatedUpload = {
                ...upload,
                code: json.before_improvement_code,
                image_url: json.improved_image_url,
                suggestions: json.improve_recom,
                violations: violationsToApply // Keep all violations
            };
            setUpload(updatedUpload);
            addToHistory(updatedUpload);
            setSelected(new Set())

            const newItem: ChartItem = {
                id: upload.id,
                title: upload.title,
                updatedAt: Date.now(),
                code: json.before_improvement_code,
                image_url: json.improved_image_url,
                suggestions: json.improve_recom,
                violations: violationsToApply // Keep all violations
            }
            save(newItem)
            toast({ title: `Applied ${Array.from(selected).length} changes` })
        } catch (error) {
            console.error("Error applying recommendations:", error)
            toast({ title: "Error applying recommendations", variant: "destructive" })
        } finally {
            setLoading(false);
            setLoadingMessage('');
        }
    }

    const save = async (newItem: ChartItem) => {
        console.log(newItem)
        await chartsRepo.save(newItem)
    }

    useEffect(() => {
        if (!listShuffled) {
            const shuffled = exampleList
                .map(value => ({ value, sort: Math.random() }))
                .sort((a, b) => a.sort - b.sort)
                .map(({ value }) => value);
            setExampleList(shuffled);
            setListShuffled(true);
        }
    }, [exampleList, listShuffled]);

    useEffect(() => {
        if (upload && !originalUpload) {
            console.log("Setting original upload");
            console.log(upload);
            setOriginalUpload(upload);
            // Initialize history with the first upload
            setUploadHistory([JSON.parse(JSON.stringify(upload))]);
            setAppliedHistory([[]]); // Initialize with empty applied violations
            setHistoryIndex(0);
            setAppliedViolations([]); // Reset applied violations for new upload

            // If upload has violations, update realtime violations
            if (upload.violations && upload.violations.length > 0) {
                setRealtimeViolations(upload.violations);
            } else {
                setRealtimeViolations([]);
            }
        }

        if (chosenExample) {
            setChosenExample(null);
        }

        console.log(originalUpload);
    }, [upload, originalUpload]);

    // Sync realtimeViolations with upload when not checking
    // Only sync if upload.violations has more items (final update from backend)
    useEffect(() => {
        if (!isChecking && upload?.violations && upload.violations.length > 0) {
            // Only update if upload has violations we don't have yet
            if (upload.violations.length >= realtimeViolations.length) {
                setRealtimeViolations(upload.violations);
            }
        }
    }, [upload?.violations, isChecking]);

    const onUndo = () => {
        if (canUndo && historyIndex > 0) {
            const newIndex = historyIndex - 1;
            setHistoryIndex(newIndex);
            setUpload(JSON.parse(JSON.stringify(uploadHistory[newIndex])));
            setAppliedViolations(appliedHistory[newIndex] || []); // Restore applied violations state
            setSelected(new Set()); // Clear selections when undoing
        }
    };

    const onRedo = () => {
        if (canRedo && historyIndex < uploadHistory.length - 1) {
            const newIndex = historyIndex + 1;
            setHistoryIndex(newIndex);
            setUpload(JSON.parse(JSON.stringify(uploadHistory[newIndex])));
            setAppliedViolations(appliedHistory[newIndex] || []); // Restore applied violations state
            setSelected(new Set()); // Clear selections when redoing
        }
    };

    return (
        <main className="min-h-screen">
            {
                loading ? (
                    <div className="flex items-center justify-center min-h-screen">
                        <div className="flex flex-col items-center gap-4">
                            <Spinner width={10} height={10} />
                            <p className="text-muted-foreground">
                                {loadingMessage || 'Loading...'}
                            </p>
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="flex items-center justify-center flex-col gap-4 px-4 mt-24">
                            <div className="text-center">
                                <h1 className="text-2xl sm:text-3xl font-medium">Let&apos;s analyze your chart</h1>
                                {/* <p className="text-muted-foreground text-center text-sm sm:text-base">upload an image or code to begin</p> */}
                                {/*<Button variant="outline" onClick={() => setUpload(example)}>Load Example</Button>*/}
                            </div>
                            {
                                upload ? (
                                    <>
                                        <img src={`${import.meta.env.VITE_BACKEND_URL}/${upload.image_url}`} alt="Uploaded Chart" className="max-h-96 object-contain" />

                                        {/* Show rule violations if available or if checking */}
                                        <RuleViolationsList
                                            violations={realtimeViolations}
                                            selected={selected}
                                            setSelected={setSelected}
                                            alreadyApplied={appliedViolations}
                                            scroll={true}
                                            disabled={isChecking}
                                            isLoading={isChecking}
                                            progress={progress}
                                        />


                                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-4 w-full max-w-xl mx-auto mt-2">
                                            <div className="flex flex-row sm:flex-row flex-1 gap-2 sm:gap-2">
                                                <Button
                                                    variant="destructive"
                                                    size="sm"
                                                    onClick={() => {
                                                        setUpload(null);
                                                        setOriginalUpload(null);
                                                        setSelected(new Set());
                                                        setUploadHistory([]);
                                                        setHistoryIndex(-1);
                                                        setAppliedViolations([]); // Reset applied violations
                                                    }}
                                                    className="flex-1"
                                                >
                                                    <Trash2 className="mr-1 sm:mr-2 h-4 w-4" />
                                                    <span className="text-xs sm:text-sm">Remove</span>
                                                </Button>
                                                <Button
                                                    variant="secondary"
                                                    size="sm"
                                                    onClick={onUndo}
                                                    disabled={!canUndo}
                                                    className="flex-1"
                                                >
                                                    <Undo2 className="mr-1 sm:mr-2 h-4 w-4" />
                                                    <span className="text-xs sm:text-sm">Undo</span>
                                                </Button>
                                                <Button
                                                    variant="secondary"
                                                    size="sm"
                                                    onClick={onRedo}
                                                    disabled={!canRedo}
                                                    className="flex-1"
                                                >
                                                    <Redo2 className="mr-1 sm:mr-2 h-4 w-4" />
                                                    <span className="text-xs sm:text-sm">Redo</span>
                                                </Button>
                                            </div>
                                            <Button
                                                onClick={applySuggestions}
                                                disabled={selected.size === 0}
                                                size="sm"
                                                className="w-full sm:w-auto flex-1 sm:flex-initial min-h-[36px]"
                                            >
                                                <CheckCheck className="mr-1 sm:mr-2 h-4 w-4" />
                                                <span className="text-xs sm:text-sm">Apply selected</span>
                                            </Button>
                                        </div>
                                    </>

                                ) : (
                                    <>
                                        {/* <SkeletonChart onClick={() => setOpenUpload(true)} src={exampleSrc} /> */}
                                        <div
                                            className="relative p-4 sm:p-6 flex justify-center items-center border-gray-300 border-2 w-44 h-44 sm:w-48 sm:h-48 rounded-lg shadow-lg cursor-pointer transition-transform duration-200 hover:scale-105"
                                            onClick={() => setOpenUpload(true)}
                                        >
                                            <div className="absolute inset-0 w-full h-full">
                                                <img
                                                    ref={imgARef}
                                                    src={BASE}
                                                    alt=""
                                                    className="absolute inset-0 w-full h-full p-4 object-contain transition-opacity duration-150"
                                                    style={{ opacity: 1 }}
                                                    decoding="async"
                                                />
                                                <img
                                                    ref={imgBRef}
                                                    src={BASE}
                                                    alt=""
                                                    className="absolute inset-0 w-full h-full p-4 object-contain transition-opacity duration-150"
                                                    style={{ opacity: 0 }}
                                                    decoding="async"
                                                />
                                            </div>
                                            <div className="absolute right-0 bottom-0 translate-x-2 translate-y-2 sm:translate-x-3 sm:translate-y-3 bg-[#fcbb4a] rounded-full p-1 flex items-center justify-center">
                                                <Plus color="white" strokeWidth={3} className="w-4 h-4 sm:w-5 sm:h-5" />
                                            </div>
                                        </div>
                                        <SuggestionsList
                                            list={exampleList}
                                            selected={exampleSelected}
                                            setSelected={setExampleSelected}
                                            multiple={false}
                                        />
                                        <h1 className="text-xl sm:text-2xl font-medium text-center mt-6">No charts? Try our samples</h1>
                                        {loadingExamples ? (
                                            <div className="flex justify-center items-center py-8">
                                                <Spinner width={6} height={6} />
                                                <span className="ml-2 text-muted-foreground">Loading examples...</span>
                                            </div>
                                        ) : (
                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 w-full max-w-4xl justify-items-center">
                                                {examples.map((example) => (
                                                    <SkeletonChart src={`${import.meta.env.VITE_BACKEND_URL}${example.image_url}`} key={example.id} isPlus={false} onClick={() => loadExample(example.id)} />
                                                ))}
                                            </div>
                                        )}
                                    </>
                                )
                            }
                        </div>
                        <UploadModal
                            open={openUpload}
                            onOpenChange={setOpenUpload}
                            setUpload={setUpload}
                            upload={chosenExample}
                            onCheckingStateChange={setIsChecking}
                            onViolationsUpdate={setRealtimeViolations}
                            onProgressUpdate={setProgress}
                        />
                    </>
                )
            }

        </main>
    );
}

const SuggestionsList = ({ list, selected, setSelected, alreadyChecked = [], multiple = true, scroll = false }) => {
    // Sort list: active items first, already checked items last
    const sortedList = [...list].sort((a, b) => {
        const aIsChecked = alreadyChecked.includes(a);
        const bIsChecked = alreadyChecked.includes(b);

        if (aIsChecked && !bIsChecked) return 1; // a goes to bottom
        if (!aIsChecked && bIsChecked) return -1; // b goes to bottom
        return 0; // maintain original order
    });

    return (
        <div className={`flex flex-col w-full bg-white rounded-md border border-gray-100 ${scroll ? 'max-h-72 overflow-y-auto' : ''}`} style={{ maxWidth: "90%" }}>
            {sortedList.map((it, index) => {
                const isAlreadyChecked = alreadyChecked.includes(it);
                return (
                    <label
                        key={index}
                        className={`flex items-center rounded-md gap-3 cursor-pointer group p-4 transition-all duration-200 ${selected.has(it) ? 'bg-blue-50' : 'hover:bg-gray-50'
                            } ${isAlreadyChecked ? 'opacity-50 bg-gray-50' : ''
                            } ${index !== sortedList.length - 1 ? 'border-b border-gray-100' : ''
                            }`}
                    >
                        <div className="mt-1">
                            <Checkbox
                                checked={selected.has(it) || isAlreadyChecked}
                                disabled={isAlreadyChecked}
                                onCheckedChange={(checked) => {
                                    if (isAlreadyChecked) return; // Don't allow toggling already checked items

                                    const newSelected = new Set(selected);
                                    if (multiple) {
                                        if (checked) {
                                            newSelected.add(it);
                                        } else {
                                            newSelected.delete(it);
                                        }
                                    } else {
                                        if (checked) {
                                            newSelected.clear();
                                            newSelected.add(it);
                                        } else {
                                            newSelected.delete(it);
                                        }
                                    }
                                    setSelected(newSelected);
                                }}
                            />
                        </div>
                        <div className="flex-1">
                            <div className={`text-sm leading-relaxed ${isAlreadyChecked ? 'text-gray-400 line-through' : 'text-gray-500'}`}>
                                {it}
                            </div>
                        </div>
                    </label>
                );
            })}
        </div>
    )
}