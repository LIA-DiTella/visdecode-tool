import { Checkbox } from "@/components/ui/checkbox";

interface SuggestionsListProps {
    list: string[];
    selected: Set<string>;
    setSelected: (selected: Set<string>) => void;
    alreadyChecked?: string[];
    multiple?: boolean;
    scroll?: boolean;
}

/**
 * Component that displays a list of suggestions with checkboxes
 */
export function SuggestionsList({
    list,
    selected,
    setSelected,
    alreadyChecked = [],
    multiple = true,
    scroll = false,
}: SuggestionsListProps) {
    // Sort list: active items first, already checked items last
    const sortedList = [...list].sort((a, b) => {
        const aIsChecked = alreadyChecked.includes(a);
        const bIsChecked = alreadyChecked.includes(b);

        if (aIsChecked && !bIsChecked) return 1;
        if (!aIsChecked && bIsChecked) return -1;
        return 0;
    });

    const handleToggle = (item: string, isAlreadyChecked: boolean) => {
        if (isAlreadyChecked) return;

        const newSelected = new Set(selected);
        if (multiple) {
            if (newSelected.has(item)) {
                newSelected.delete(item);
            } else {
                newSelected.add(item);
            }
        } else {
            if (newSelected.has(item)) {
                newSelected.delete(item);
            } else {
                newSelected.clear();
                newSelected.add(item);
            }
        }
        setSelected(newSelected);
    };

    return (
        <div
            className={`flex flex-col w-full bg-white rounded-md border border-gray-100 ${scroll ? 'max-h-72 overflow-y-auto' : ''
                }`}
            style={{ maxWidth: "90%" }}
        >
            {sortedList.map((item, index) => {
                const isAlreadyChecked = alreadyChecked.includes(item);
                const isSelected = selected.has(item);

                return (
                    <label
                        key={index}
                        className={`flex items-center rounded-md gap-3 cursor-pointer group p-4 transition-all duration-200 ${isSelected ? 'bg-blue-50' : 'hover:bg-gray-50'
                            } ${isAlreadyChecked ? 'opacity-50 bg-gray-50' : ''
                            } ${index !== sortedList.length - 1 ? 'border-b border-gray-100' : ''
                            }`}
                    >
                        <div className="mt-1">
                            <Checkbox
                                checked={isSelected || isAlreadyChecked}
                                disabled={isAlreadyChecked}
                                onCheckedChange={() => handleToggle(item, isAlreadyChecked)}
                            />
                        </div>
                        <div className="flex-1">
                            <div
                                className={`text-sm leading-relaxed ${isAlreadyChecked ? 'text-gray-400 line-through' : 'text-gray-500'
                                    }`}
                            >
                                {item}
                            </div>
                        </div>
                    </label>
                );
            })}
        </div>
    );
}
