import { Checkbox } from "@/components/ui/checkbox";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { RuleViolation } from "@/types/ruleViolation";
import { AlertCircle, CheckCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface RuleViolationsListProps {
    violations: RuleViolation[];
    selected: Set<string>;
    setSelected: (selected: Set<string>) => void;
    alreadyApplied?: string[];
    disabled?: boolean;
    isLoading?: boolean;
    scroll?: boolean;
    progress?: { current: number; total: number; rule: string };
}

export function RuleViolationsList({
    violations,
    selected,
    setSelected,
    alreadyApplied = [],
    disabled = false,
    isLoading = false,
    scroll = false,
    progress
}: RuleViolationsListProps) {
    // Sort violations: active items first, already applied items last
    const sortedViolations = [...violations].sort((a, b) => {
        const aIsApplied = alreadyApplied.includes(a.rule_name);
        const bIsApplied = alreadyApplied.includes(b.rule_name);

        if (aIsApplied && !bIsApplied) return 1;
        if (!aIsApplied && bIsApplied) return -1;
        return 0;
    });

    const handleToggle = (ruleName: string, isApplied: boolean) => {
        if (disabled || isApplied) return;

        const newSelected = new Set(selected);
        if (newSelected.has(ruleName)) {
            newSelected.delete(ruleName);
        } else {
            newSelected.add(ruleName);
        }
        setSelected(newSelected);
    };

    if (violations.length === 0 && !isLoading) {
        return (
            <div className="flex flex-col items-center justify-center w-full bg-white rounded-md border border-gray-100 p-8" style={{ maxWidth: "90%" }}>
                <CheckCircle className="h-12 w-12 text-green-500 mb-3" />
                <p className="text-gray-500 text-sm">No rule violations found!</p>
                <p className="text-gray-400 text-xs mt-1">Your chart follows best practices.</p>
            </div>
        );
    }

    return (
        <div
            className={`flex flex-col w-full bg-white rounded-md border border-gray-100 overflow-x-hidden ${scroll ? 'max-h-72 overflow-y-auto' : ''} ${disabled || isLoading ? 'opacity-60 pointer-events-none' : ''}`}
            style={{ maxWidth: "90%" }}
        >
            {isLoading && progress.total === 0 && (
                <div className="flex items-center justify-center p-8">
                    <div className="flex flex-col items-center gap-2">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                        <p className="text-gray-500 text-sm">Checking rules...</p>
                    </div>
                </div>
            )}

            <Accordion type="multiple" className="w-full">
                <AnimatePresence>
                    {sortedViolations.map((violation, index) => {
                        const isApplied = alreadyApplied.includes(violation.rule_name);
                        const isSelected = selected.has(violation.rule_name);

                        return (
                            <motion.div
                                key={violation.rule_name}
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                transition={{ duration: 0.2, delay: index * 0.05 }}
                            >
                                <AccordionItem
                                    value={violation.rule_name}
                                    className={`${index !== sortedViolations.length - 1 ? 'border-b border-gray-100' : 'border-b-0'}`}
                                >
                                    <div className={`flex items-start gap-3 group transition-all duration-200 ${isSelected ? 'bg-blue-50' : 'hover:bg-gray-50'
                                        } ${isApplied ? 'opacity-50 bg-gray-50' : ''}`}>
                                        <div className="pt-4 pl-4">
                                            <Checkbox
                                                checked={isSelected || isApplied}
                                                disabled={disabled || isApplied}
                                                onCheckedChange={() => handleToggle(violation.rule_name, isApplied)}
                                            />
                                        </div>

                                        <div className="flex-1 min-w-0">
                                            <AccordionTrigger
                                                className={`hover:no-underline py-4 pr-4 ${disabled || isApplied ? 'cursor-default' : 'cursor-pointer'}`}
                                                onClick={(e) => {
                                                    if (disabled || isApplied) {
                                                        e.preventDefault();
                                                    }
                                                }}
                                            >
                                                <div className="flex items-start gap-2 text-left flex-1 min-w-0">
                                                    <span className={`text-sm font-medium ${isApplied ? 'text-gray-400 line-through' : 'text-gray-700'}`}>
                                                        {violation.tooltip || violation.rule_name}
                                                    </span>
                                                </div>
                                            </AccordionTrigger>

                                            <AccordionContent className="pr-4 pb-4">
                                                <div className="space-y-3 text-sm">
                                                    {violation.rule_data?.explanation && (
                                                        <div>
                                                            <p className="font-medium text-gray-700 mb-1">Why this matters:</p>
                                                            <p className="text-gray-600 leading-relaxed">{violation.rule_data.explanation}</p>
                                                        </div>
                                                    )}

                                                    {violation.rule_data?.source && (
                                                        <div>
                                                            <p className="font-medium text-gray-700 mb-1">Source:</p>
                                                            <p className="text-gray-600 leading-relaxed italic">{violation.rule_data.source}</p>
                                                        </div>
                                                    )}

                                                    {violation.rule_data?.severity && (
                                                        <div>
                                                            <p className="font-medium text-gray-700 mb-1">Severity:</p>
                                                            <div className="flex items-center gap-1">
                                                                {Array.from({ length: violation.rule_data.severity }).map((_, i) => (
                                                                    <span key={i} className="text-amber-500">⚠️</span>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            </AccordionContent>
                                        </div>
                                    </div>
                                </AccordionItem>
                            </motion.div>
                        );
                    })}
                </AnimatePresence>
            </Accordion>

            {isLoading && progress.total > 0 && (
                <div className="flex flex-col gap-2 p-3 border-t border-gray-100 bg-blue-50 max-w-full">
                    <div className="flex items-center gap-2">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
                        <p className="text-blue-600 text-xs font-medium">
                            {/*  {progress ? `Checking rule ${progress.current} of ${progress.total}` : 'Checking remaining rules...'} */}
                            Checking Visualization Principles...
                        </p>
                    </div>
                    {progress && progress.rule && (
                        <p className="text-blue-500 text-xs truncate ml-6">{progress.rule}</p>
                    )}
                    {progress && progress.total > 0 && (
                        <div className="ml-6 max-w-full bg-blue-200 rounded-full h-1.5">
                            <div
                                className="bg-blue-600 h-1.5 rounded-full transition-all duration-300"
                                style={{ width: `${(progress.current / progress.total) * 100}%` }}
                            ></div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
