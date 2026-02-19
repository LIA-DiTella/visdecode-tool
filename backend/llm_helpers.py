import re, ast
import json
from abc import ABC, abstractmethod
from bot_client import send_message
from typing import List, Dict, Any


def _norm(s: str) -> str:
    return " ".join((s or "").lower().strip().split())


def _find_rule_by_tooltip(rules, tooltip: str):
    """
    Find a rule by exact tooltip match.
    Returns (rule_id, rule_meta) if found, otherwise (None, None).
    """
    t_norm = _norm(tooltip)

    # Only exact match
    for rid, meta in rules.items():
        if _norm(meta.get("tooltip", "")) == t_norm:
            return rid, meta

    # No exact match found
    return None, None


def _build_prompt_enriched(code: str, issue_tooltip: str, rule_id: str, meta: dict) -> str:
    return (
        "You are given a Python snippet that generates a chart and a specific visualization rule to address.\n"
        "Your task: propose ONLY the minimal line edits required to fix the issue. Do not refactor unrelated code.\n\n"
        f"ISSUE (tooltip): {issue_tooltip}\n"
        f"RULE_ID: {rule_id}\n"
        f"CONDITIONS: {meta.get('conditions','')}\n"
        f"EXPLANATION: {meta.get('explanation','')}\n"
        f"SEVERITY: {meta.get('severity','')}\n"
        f"SOURCE: {meta.get('source','')}\n\n"
        "Output format (STRICT): A JSON array of objects with keys 'change' and 'to'.\n"
        "Schema:\n"
        "class Change(BaseModel):\n"
        "    change: str\n"
        "    to: List[str]\n\n"
        "class ChangeList(RootModel[List[Change]]):\n"
        "    pass\n\n"
        "Editing rules (STRICT):\n"
        "- 'change' must be an exact line from the input CODE (match whitespace exactly).\n"
        "- 'to' is a list of full replacement lines. Each item represents ONE line. No trailing newline.\n"
        "- Make sure parenthesis are properly closed.\n"
        "- Never embed a '\\n' inside any single 'to' item. If you need two lines, use two separate items.\n"
        "- Use ['0'] to delete the line.\n"
        "- Only add imports if strictly necessary.\n"
        "- Do not add or remove unrelated whitespace.\n\n"
        "CONTROL BLOCKS (for/if/while/with/def/class):\n"
        "    * The CONTROL LINE must start at column 0 (NO leading spaces).\n"
        "    * The BODY lines must be indented with exactly 4 spaces relative to that control line.\n"
        "    * Always include both the control line AND its body lines within the SAME 'to' list (multiple items).\n"
        "    * Example (CORRECT):\n"
        "        \"to\": [\n"
        "            \"for i in range(len(data)):\",\n"
        "            \"    plt.text(i, data[i], str(data[i]))\"\n"
        "        ]\n"
        "Return JSON ONLY. No prose, no code fences, no comments.\n\n"
        "CODE:\n"
        f"{code}"
    )

def _build_prompt_enriched2(code: str, issue_tooltip: str, rule_id: str, meta: dict) -> str:
    return (
        "You are given a Python snippet that generates a chart and a specific visualization rule to address.\n"
        "Your task: propose ONLY the minimal line edits required to fix the issue. Do not refactor unrelated code.\n\n"
        f"ISSUE (tooltip): {issue_tooltip}\n"
        f"RULE_ID: {rule_id}\n"
        f"CONDITIONS: {meta.get('conditions','')}\n"
        f"EXPLANATION: {meta.get('explanation','')}\n"
        f"SEVERITY: {meta.get('severity','')}\n"
        f"SOURCE: {meta.get('source','')}\n\n"
        "Output format (STRICT): A JSON array of objects with keys 'change' and 'to'.\n"
        "Schema:\n"
        "class Change(BaseModel):\n"
        "    change: str\n"
        "    to: List[str]\n\n"
        "class ChangeList(RootModel[List[Change]]):\n"
        "    pass\n\n"
        "Editing rules (STRICT):\n"
        "- 'change' must be an exact line from the input CODE (copy it character-for-character, including indentation and punctuation).\n"
        "- 'to' is a list of full replacement lines. Each item represents ONE complete line (no embedded newlines, no truncation).\n"
        "- When adding new code AFTER an existing line, always include the original line itself as the first element in 'to', "
        "followed by the new lines that should come immediately after it.\n"
        "- Do NOT remove or replace the original line when appending new logic — always preserve it first, then add the new lines.\n"
        "- Use ['0'] to delete a line entirely.\n"
        "- Ensure parentheses, quotes, and brackets are properly balanced and closed.\n"
        "- Never embed a '\\n' inside any single 'to' item. If you need two lines, use two separate list elements.\n"
        "- Only add imports if strictly necessary.\n"
        "- Do not add or remove unrelated whitespace.\n\n"
        "APPENDING EXAMPLE (CRITICAL):\n"
        "If the issue requires adding code after an existing line, do this:\n"
        "    Original code:\n"
        "        bars1 = ax.bar(x, y)\n"
        "    Correct JSON entry:\n"
        "        {\n"
        "            'change': 'bars1 = ax.bar(x, y)',\n"
        "            'to': [\n"
        "                'bars1 = ax.bar(x, y)',\n"
        "                'for bar in bars1:',\n"
        "                '    yval = bar.get_height()',\n"
        "                '    plt.text(bar.get_x() + bar.get_width()/2, yval, str(yval), ha=\"center\", va=\"bottom\")'\n"
        "            ]\n"
        "        }\n"
        "Incorrect (DO NOT DO THIS):\n"
        "        'to': [\n"
        "            'for bar in bars1:',  # ❌ missing the original line\n"
        "            '    ...'\n"
        "        ]\n\n"
        "CONTROL BLOCKS (for/if/while/with/def/class):\n"
        "    * The CONTROL LINE must start at column 0 (no leading spaces unless nested).\n"
        "    * BODY lines must be indented with exactly 4 spaces relative to that control line.\n"
        "    * Always include both the control line AND its body lines within the SAME 'to' list.\n"
        "    * Example (CORRECT):\n"
        "        \"to\": [\n"
        "            \"for i in range(len(data)):\",\n"
        "            \"    plt.text(i, data[i], str(data[i]))\"\n"
        "        ]\n\n"
        "Return JSON ONLY — no prose, comments, or code fences.\n\n"
        "CODE:\n"
        f"{code}"
    )

def _build_prompt_enriched3(code: str, issue_tooltip: str, rule_id: str, meta: dict) -> str:

    send_message("prompt 3")

    return f"""
        You are an assistant that edits Python code for data visualizations.
        You are given a Python snippet that generates a chart and a specific visualization issue to fix.

        Your task:
        - Identify ONLY the minimal lines of code that must be modified to resolve the issue.
        - Do NOT rewrite or refactor unrelated code.
        - Preserve the existing indentation and structure.
        - The resulting modified code must compile successfully when integrated into the full original snippet.
        - Each 'to' value must differ from its corresponding 'change' value (do not repeat identical lines).
        - Output the result strictly in the following JSON format:

        class Change(BaseModel):
            change: str  # literal line copied exactly from the input code
            to: str      # replacement code (can contain multiple lines but within one string)

        class ChangeList(RootModel[List[Change]]):
            pass

        Formatting rules:
        - 'change' must be an **exact literal** line from the provided CODE.
        - 'to' must include the **full replacement text** for that line (with correct indentation).
        - If a line must be deleted, set 'to' to '0'.
        - Return ONLY the JSON array, with no explanations, comments, or extra text.

        Example valid output:
        [
        {{"change": "plt.bar(x, y)", "to": "plt.bar(x, y, color='blue')"}},
        {{"change": "plt.title('Old')", "to": "0"}}
        ]

        RULE_ID: {rule_id}
        ISSUE: {issue_tooltip}
        CONDITIONS: {meta.get('conditions', '')}
        EXPLANATION: {meta.get('explanation', '')}

        CODE:
        {code}
        """


def apply_changes(code: str, changes: "ChangeList") -> str:
    """
    Minimal, indentation-robust line editing.

    Behavior:
    - Delete if `to == ["0"]` or all items are "0" (ignoring whitespace).
    - Matching:
        * Primary: exact line match (original text of `change`, including indentation).
        * Fallback: stripped match (compare `line.lstrip()` with `change.lstrip()`).
      NOTE: All items from the changes list are pre-normalized by removing leading indentation
            for robust matching/replacement.
    - Replacement:
        * Split embedded newlines inside any `to` item.
        * Normalize tabs to 4 spaces.
        * Remove *all* leading indentation from each replacement line (left-strip).
        * Prefix each non-blank replacement line with the original line’s indentation.
        * If a replacement line opens a block (e.g., ends with ":" and starts with if/for/while/def/...),
          then all subsequent lines in that same `to` block gain +1 indentation level (4 spaces);
          further openers add more levels cumulatively.
        * Blank lines are preserved (no trailing spaces added).
    """
    # --- Helpers --------------------------------------------------------------
    def expand(s: str) -> str:
        return s.expandtabs(4)

    def leading_spaces_count(s: str) -> int:
        s = expand(s)
        return len(s) - len(s.lstrip(" "))

    BLOCK_OPENERS = re.compile(
        r"""^\s*(?:
            if|elif|else|for|while|with|try|except|finally|
            def|class|match|case
        )\b.*:\s*$""",
        re.IGNORECASE | re.VERBOSE,
    )

    def opens_block(text: str) -> bool:
        return bool(BLOCK_OPENERS.match(text))

    def flatten_to_lines(to_field) -> List[str]:
        """Split on embedded newlines, expand tabs, and strip *leading* indentation."""
        if isinstance(to_field, list):
            raw_parts = to_field
        else:
            raw_parts = [str(to_field)]
        out: List[str] = []
        for item in raw_parts:
            parts = str(item).splitlines() if "\n" in str(item) else [str(item)]
            for p in parts:
                p = expand(p)
                # remove all leading indentation from the change list, as requested
                out.append(p.lstrip())
        return out

    # --- Build lookup maps ----------------------------------------------------
    exact_map: Dict[str, List[str]] = {}
    stripped_map: Dict[str, List[str]] = {}

    for c in changes.root:
        # Keep an "exact" key as-is (for primary exact match),
        # but normalize the `to` lines by removing indentation
        exact_key = str(c.change)

        # stripped key removes indentation for robust fallback matching
        stripped_key = expand(exact_key).lstrip()

        # Normalize the to-lines now (tabs->spaces, remove all leading indentation)
        to_lines_norm = flatten_to_lines(c.to)

        exact_map[exact_key] = to_lines_norm
        stripped_map[stripped_key] = to_lines_norm

    # --- Process the code -----------------------------------------------------
    output: List[str] = []
    for raw_line in code.splitlines():
        # Compute original indentation (convert tabs to 4 spaces for accuracy)
        expanded = expand(raw_line)
        orig_indent_spaces = leading_spaces_count(raw_line)
        orig_indent = " " * orig_indent_spaces

        # Match selection: exact first, then stripped
        to_lines = exact_map.get(raw_line)
        if to_lines is None:
            to_lines = exact_map.get(expanded)  # try exact with tabs expanded
        if to_lines is None:
            to_lines = stripped_map.get(expand(raw_line).lstrip())

        # If no match, keep line as-is
        if to_lines is None:
            output.append(raw_line)
            continue

        # Deletion rules
        if len(to_lines) == 1 and to_lines[0].strip() == "0":
            # delete the matched original line
            continue
        if all((str(item).strip() == "0") for item in to_lines):
            continue

        # Apply replacements with dynamic block indentation
        block_depth = 0  # increments after any opener line
        for idx, repl in enumerate(to_lines):
            # Preserve blank lines (no trailing spaces)
            if repl.strip() == "":
                output.append("")  # keep a clean blank line
            else:
                # current indentation = original + (block_depth * 4 spaces)
                current_indent = orig_indent + (" " * (block_depth * 4))
                output.append(current_indent + repl)

            # After placing this line, check if it opens a block
            if opens_block(repl):
                block_depth += 1

    return "\n".join(output)

