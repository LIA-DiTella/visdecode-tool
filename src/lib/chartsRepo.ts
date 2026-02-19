import { RuleViolation } from "@/types/ruleViolation"
import { STORAGE_KEYS } from "./constants"

export type ChartItem = {
  id: string
  title: string
  updatedAt: number
  code: string
  image_url: string
  suggestions?: string[]
  violations?: RuleViolation[]
  model?: string
}

const KEY = STORAGE_KEYS.CHARTS

const sampleCharts = [
  {
    "id": "2823380a-0ec1-4f34-9230-8efdfd75c86e",
    "title": "Sample 1",
    "updatedAt": 1756553345162,
    "code": "import matplotlib\r\nmatplotlib.use('Agg')\r\n \r\nimport matplotlib.pyplot as plt\r\nimport numpy as np\r\n\r\n# Data\r\nregions = ['North America', 'South America', 'Europe', 'Asia']\r\nrestaurants = [200, 180, 220, 240]\r\ncafes = [150, 170, 200, 190]\r\nbars = [100, 90, 110, 140]\r\n\r\n# Set the figure size\r\nplt.figure(figsize=(10, 5))\r\n\r\n# Set the bar width\r\nbar_width = 0.2\r\n\r\n# Set the positions of the bars on the x-axis\r\nr1 = np.arange(len(regions))\r\nr2 = [x + bar_width for x in r1]\r\nr3 = [x + bar_width for x in r2]\r\n\r\n# Make the plot\r\nplt.bar(r1, restaurants, color='b', width=bar_width, label='Restaurants')\r\nplt.bar(r2, cafes, color='g', width=bar_width, label='Cafes')\r\nplt.bar(r3, bars, color='r', width=bar_width, label='Bars')\r\n\r\n# Add xticks on the middle of the group bars\r\nplt.xlabel('Regions', fontweight='bold')\r\nplt.xticks([r + bar_width for r in range(len(regions))], regions, rotation=45)\r\n\r\n# Create legend & Show graphic\r\nplt.legend()\r\nplt.title('Number of food and beverage outlets in four regions in 2021')\r\nplt.tight_layout()\r\nplt.savefig('sessions/10359f87-b293-425f-a71b-1b52f5c7a6c8/images/0001.png', bbox_inches='tight', dpi=80)\r\nplt.clf()\r\n ",
    "image_url": "/sessions/2823380a-0ec1-4f34-9230-8efdfd75c86e/images/0001.png",
    "suggestions": [
      " Missing y‑axis label describing the metric being plotted",
      " Color scheme (blue, green, red) is not colorblind‑friendly",
      " Bars of the same category are too close, reducing group distinction",
      " Data values are not annotated on bars, making precise reading difficult",
      " Legend placement may overlap with data in some views",
      " Title is long and may not fit well on smaller screens"
    ],
    "model": "gemma3:12b"
  },
  {
    "id": "35acbb61-d261-4f6f-8a17-3a645205bfc2",
    "title": "Sample 2",
    "updatedAt": 1756747946680,
    "code": "",
    "image_url": "/sessions/35acbb61-d261-4f6f-8a17-3a645205bfc2/images/0001.png",
    "suggestions": [
      " Red arrows and red scatter points lack contrast against the white background, making them hard to distinguish.",
      " Purple dotted grid lines clash with red elements and reduce overall visual clarity.",
      " Title text is green, which may be too bright and inconsistent with the neutral color palette.",
      " Monospace font for the title breaks visual hierarchy and reads poorly at small sizes.",
      " X-axis label “Time” and Y-axis label “People” omit units, causing ambiguity.",
      " Y-axis limits extend to 960M while data max is 850M, creating unnecessary empty space.",
      " X-axis limits start at 1995, 5 years before the first data point, leaving extra unused area.",
      " Figure aspect ratio (6x3) is too wide, stretching the plot and compressing vertical detail.",
      " Quiver arrows are plotted with scale_units='xy' and scale=1, causing exaggerated vertical length.",
      " Arrow marker style “|” in the legend is misleading and does not represent the arrow shape.",
      " Legend placement at lower left overlaps with the scatter points, obscuring data.",
      " Scatter points sized at 100 are disproportionately large compared to arrow size, dominating the view."
    ],
    "model": "gemma3:12b"
  }
]

export const chartsRepo = {
  list(): ChartItem[] {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    try { return JSON.parse(raw) as ChartItem[] } catch { return [] }
  },
  get(id: string): ChartItem | undefined {
    return this.list().find(c => c.id === id)
  },
  upsert(item: ChartItem) {
    const list = this.list()
    const i = list.findIndex(c => c.id === item.id)
    if (i >= 0) list[i] = item; else list.unshift(item)
    localStorage.setItem(KEY, JSON.stringify(list))
  },
  remove(id: string) {
    const list = this.list().filter(c => c.id !== id)
    localStorage.setItem(KEY, JSON.stringify(list))
  },
  async create({ id, title, code, image_url }: { id: string, title: string, code: string, image_url: string }): Promise<ChartItem> {
    const item: ChartItem = { id, title, updatedAt: Date.now(), code, image_url }
    this.upsert(item)
    return item
  },
  async addSuggestions({ id, suggestions }: { id: string, suggestions: string[] }) {
    const item = this.get(id)
    if (!item) throw new Error('Chart not found')
    item.suggestions = suggestions
    this.upsert(item)
  },
  async addViolations({ id, violations }: { id: string, violations: RuleViolation[] }) {
    const item = this.get(id)
    if (!item) throw new Error('Chart not found')
    item.violations = violations
    this.upsert(item)
  },
  async addViolation({ id, violation }: { id: string, violation: RuleViolation }) {
    const item = this.get(id)
    if (!item) throw new Error('Chart not found')
    if (!item.violations) item.violations = []
    item.violations.push(violation)
    this.upsert(item)
  },
  async setModel({ id, model }: { id: string, model: string }) {
    const item = this.get(id)
    if (!item) throw new Error('Chart not found')
    item.model = model
    this.upsert(item)
  },
  async save(item: ChartItem) {
    item.updatedAt = Date.now()
    this.upsert(item)
  },
  async loadSamples() {
    sampleCharts.forEach(c => this.upsert(c))
  }
}
