import { Outlet, useNavigate } from "react-router-dom";
import { useEffect, useState, useCallback } from "react";
import { Menu } from "lucide-react";
import { useGoogleLogin } from "@react-oauth/google";
import { Button } from "@/components/ui/button";
import StatusBar from "./StatusBar";

const SCROLL_THRESHOLD = 10;

/**
 * Main layout component with header, navigation, and status bar
 */
export default function MainLayout() {
    const navigate = useNavigate();
    const [scrolled, setScrolled] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);

    // Handle scroll events
    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > SCROLL_THRESHOLD);
        };

        window.addEventListener("scroll", handleScroll);
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    // Google login handler
    const login = useGoogleLogin({
        onSuccess: tokenResponse => console.log(tokenResponse),
    });

    // Close menu handler
    const handleCloseMenu = useCallback(() => setMenuOpen(false), []);

    // Toggle menu handler
    const handleToggleMenu = useCallback((e: React.MouseEvent) => {
        e.stopPropagation();
        setMenuOpen(prev => !prev);
    }, []);

    // Navigate to home
    const handleNavigateHome = useCallback(() => navigate("/"), [navigate]);

    return (
        <main className="min-h-screen p-3 sm:p-4 md:p-6" onClick={handleCloseMenu}>
            <header
                className={`mb-4 sm:mb-6 md:mb-8 flex items-end justify-between fixed top-0 left-0 right-0 z-50 px-3 sm:px-4 py-3 h-12 ${scrolled
                        ? "bg-black"
                        : "bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60"
                    }`}
            >
                <img
                    src={`logo-banner${scrolled ? "-white" : ""}.svg`}
                    alt="VisDecode Logo"
                    className="h-6 sm:h-8 max-w-[140px] sm:max-w-[160px] cursor-pointer"
                    onClick={handleNavigateHome}
                />

                {scrolled && (
                    <div className="flex items-center gap-4">
                        <Button
                            onClick={() => login()}
                            variant="ghost"
                            className="rounded-full p-1 px-3 sm:px-4 text-xs h-min bg-white"
                            aria-label="Get Started"
                        >
                            Get Started
                        </Button>
                        <button
                            onClick={handleToggleMenu}
                            className="w-6 h-6 text-white cursor-pointer"
                            aria-label="Toggle menu"
                            aria-expanded={menuOpen}
                        >
                            <Menu className="w-6 h-6" />
                        </button>
                    </div>
                )}

                <nav
                    className={`fixed top-0 left-0 right-0 z-40 transition-transform duration-300 ${menuOpen ? "translate-y-0" : "-translate-y-full"
                        } bg-white/90 dark:bg-black/80 backdrop-blur-lg shadow-lg`}
                    onClick={e => e.stopPropagation()}
                    aria-hidden={!menuOpen}
                >
                    <div className="flex flex-col gap-2 px-6 py-5">
                        <a
                            href="https://visdecode.ai"
                            className="text-lg font-semibold text-gray-900 dark:text-white hover:text-primary transition-colors"
                        >
                            Home
                        </a>
                        <a
                            href="https://github.com/LIA-DiTella/visdecode_webpage"
                            className="text-lg font-semibold text-gray-900 dark:text-white hover:text-primary transition-colors"
                        >
                            Github
                        </a>
                        <a
                            href="https://visdecode.ai/report"
                            className="text-lg font-semibold text-gray-900 dark:text-white hover:text-primary transition-colors"
                        >
                            Report
                        </a>
                        <Button
                            onClick={() => login()}
                            variant="ghost"
                            className="rounded-full px-5 py-2 text-base font-medium bg-primary text-white shadow hover:from-secondary hover:to-primary transition-all w-max mt-2"
                        >
                            Get Started
                        </Button>
                    </div>
                </nav>
            </header>

            <section className="px-2 sm:px-4" onClick={handleCloseMenu}>
                <Outlet />
                <StatusBar />
            </section>
        </main>
    )
}