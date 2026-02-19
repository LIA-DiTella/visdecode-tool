import { useEffect, useState } from "react"
import Editor from "@monaco-editor/react"

export function CodePanel({ value, onChange, readOnly = true, height = 300 }: {
  value: string
  onChange?: (v: string) => void
  readOnly?: boolean
  height?: number
}) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  if (!mounted) {
    return <textarea className="w-full h-[300px] rounded-md border p-2 font-mono text-sm" defaultValue={value} readOnly={readOnly} />
  }

  return (
    <Editor
      height={height}
      defaultLanguage="python"
      theme="vs-dark"
      value={value}
      onChange={(v) => onChange?.(v || '')}
      options={{ readOnly, minimap: { enabled: false }, fontSize: 13, scrollBeyondLastLine: false, padding: { top: 8 } }}
    />
  )
}
