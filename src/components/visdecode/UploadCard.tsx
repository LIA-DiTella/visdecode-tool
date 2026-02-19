import { motion } from "framer-motion"
import { Plus } from "lucide-react"
import { Card } from "@/components/ui/card"

export function UploadCard({ onClick }: { onClick: () => void }){
  return (
    <motion.button
      onClick={onClick}
      className="w-full h-full"
      whileHover={{ y: -2 }}
      transition={{ type: 'spring', stiffness: 260, damping: 18 }}
      aria-label="Upload"
    >
      <Card className="h-32 sm:h-40 lg:h-56 rounded-xl sm:rounded-2xl border-dashed border-2 flex items-center justify-center text-muted-foreground hover:text-foreground hover:shadow-md transition-colors">
        <div className="flex flex-col items-center gap-1 sm:gap-2">
          <div className="rounded-full p-2 sm:p-3 bg-accent/10">
            <Plus className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden />
          </div>
          <span className="text-sm sm:text-base font-medium">Upload</span>
        </div>
      </Card>
    </motion.button>
  )
}
