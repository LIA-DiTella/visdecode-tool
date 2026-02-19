import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useEffect } from "react"
import { AVAILABLE_MODELS, DEFAULT_MODEL } from "@/lib/constants"

const models = [...AVAILABLE_MODELS] as string[]

export function ModelPicker({ value, onChange }: { value: string, onChange: (v: string) => void }) {
  useEffect(() => {
    if (!models.includes(value)) {
      onChange(models[0])
    }
  }, [value, onChange])

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-muted-foreground">Model:</span>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder={DEFAULT_MODEL} />
        </SelectTrigger>
        <SelectContent>
          {models.map(m => (
            <SelectItem key={m} value={m}>{m}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
