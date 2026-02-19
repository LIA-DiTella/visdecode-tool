/**
 * Application-wide constants and configuration
 */

// API Configuration
export const API_BASE_URL = import.meta.env.VITE_BACKEND_URL;

// Model Configuration
export const DEFAULT_MODEL = "gemma3:27b";
export const AVAILABLE_MODELS = [DEFAULT_MODEL] as const;

// Storage Keys
export const STORAGE_KEYS = {
    CHARTS: 'visdecode:charts',
    LAST_TAB: 'visdecode:lastTab',
} as const;

// UI Configuration
export const UI_CONFIG = {
    MAX_CHART_HEIGHT: 384, // max-h-96 in pixels
    HISTORY_ANIMATION_DURATION: 200,
    IMAGE_WAIT_RETRY_DELAY: 500,
    STATUS_CHECK_INTERVAL: 10000,
} as const;

// File Upload Configuration
export const UPLOAD_CONFIG = {
    ACCEPTED_IMAGE_TYPES: 'image/*',
    DEFAULT_CHART_TITLE: 'Untitled Chart',
} as const;

// Chart Types for Title Generation
export const CHART_TYPES = [
    'Line Chart',
    'Bar Chart',
    'Scatter Plot',
    'Histogram',
    'Area Chart',
    'Box Plot',
    'Heatmap',
    'Pie Chart',
] as const;

export const CHART_DESCRIPTORS = [
    'Data Visualization',
    'Analysis',
    'Overview',
    'Report',
    'Dashboard',
    'Insights',
] as const;
