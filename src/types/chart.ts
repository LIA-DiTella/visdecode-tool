/**
 * Type definitions for chart-related data structures
 */

import { RuleViolation } from "./ruleViolation";

export interface ChartData {
    id: string;
    title: string;
    code: string;
    image_url: string;
    model?: string;
    suggestions?: string[];
    violations?: RuleViolation[];
}export interface GeneratedChartData {
    genCode: string;
    sessionId: string;
    generatedURL: string;
    generatedImage: string;
}

export interface ChartUploadData extends ChartData {
    updatedAt: number;
}

export interface RuleCheckingProgress {
    current: number;
    total: number;
    rule: string;
}

export interface ServerStatus {
    ollamaServer: boolean;
    chartCoderServer: boolean;
}

export interface ExampleChart {
    id: string;
    title: string;
    image_url: string;
    code?: string;
}
