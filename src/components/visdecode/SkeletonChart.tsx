import { Plus, Play } from "lucide-react";

export default function SkeletonChart({ isPlus = true, onClick = (): void => { }, src = "/skeletonChart.svg" }: { isPlus?: boolean, onClick?: () => void, src?: string }) {
    return (
        <div onClick={onClick} className="p-4 sm:p-6 flex justify-center items-center border-gray-300 border-2 w-44 h-44 sm:w-48 sm:h-48 rounded-lg relative shadow-lg cursor-pointer transition-transform duration-200 hover:scale-105">
            <img src={src} alt="Skeleton Chart" className="w-full h-full object-contain" />
            <div className="absolute right-0 bottom-0 translate-x-2 translate-y-2 sm:translate-x-3 sm:translate-y-3 bg-[#fcbb4a] rounded-full p-1 flex items-center justify-center">
                {isPlus ? <Plus color="white" strokeWidth={3} className="w-4 h-4 sm:w-5 sm:h-5" /> : <Play color="white" strokeWidth={1} fill="white" className="w-4 h-4 sm:w-5 sm:h-5" />}
            </div>
        </div>
    );
}