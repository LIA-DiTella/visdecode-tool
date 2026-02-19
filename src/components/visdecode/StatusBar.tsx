import { useEffect, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { ServerStatus } from "@/types/chart";
import { API_BASE_URL, UI_CONFIG } from "@/lib/constants";

/**
 * Status bar showing the health of Ollama and ChartCoder servers
 * Displays in bottom-right corner and expands on hover
 */
export default function StatusBar() {
    const [status, setStatus] = useState<ServerStatus>({
        ollamaServer: false,
        chartCoderServer: false
    });
    const [hovered, setHovered] = useState<boolean>(false);

    useEffect(() => {
        const fetchStatus = async () => {
            try {
                const response = await fetch(`${API_BASE_URL}/stats`);
                if (response.ok) {
                    const data = await response.json();
                    setStatus({
                        ollamaServer: data.ollamaServer,
                        chartCoderServer: data.chartCoderServer
                    });
                }
            } catch (error) {
                console.error("Error fetching server status:", error);
            }
        };

        fetchStatus();
        const interval = setInterval(fetchStatus, UI_CONFIG.STATUS_CHECK_INTERVAL);

        return () => clearInterval(interval);
    }, []);

    return (
        <div
            className="fixed bottom-2 right-2 text-xs text-gray-400 z-50"
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            role="status"
            aria-label="Server status"
        >
            <div
                className={`bg-gray-800 p-1 rounded-full flex items-center transition-all duration-300 ease-in-out overflow-hidden ${hovered ? "w-48 sm:w-64" : "w-8 sm:w-10"
                    }`}
                style={{ minHeight: "32px" }}
            >
                <span
                    className={`flex items-center transition-opacity duration-300 text-nowrap text-xs ${hovered ? "opacity-100" : "opacity-0 pointer-events-none"
                        }`}
                >
                    <span className={`mr-1 sm:mr-2 ${status.ollamaServer ? 'text-green-400' : 'text-red-400'}`} aria-label={status.ollamaServer ? "Online" : "Offline"}>●</span>
                    <span className="mr-2 sm:mr-4 text-[10px] sm:text-xs">Ollama</span>
                    <span className={`mr-1 sm:mr-2 ${status.chartCoderServer ? 'text-green-400' : 'text-red-400'}`} aria-label={status.chartCoderServer ? "Online" : "Offline"}>●</span>
                    <span className="text-[10px] sm:text-xs">ChartCoder</span>
                </span>
                <span
                    className={`transition-opacity duration-300 absolute ${hovered ? "opacity-0 pointer-events-none" : "opacity-100"
                        }`}
                    aria-hidden={hovered}
                >
                    <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                </span>
            </div>
        </div>
    );
}