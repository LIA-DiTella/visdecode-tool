# aux_functions.py
import difflib

def get_diff_highlighted_html(before_code: str, after_code: str) -> str:
    """
    Returns a simple HTML diff (lines prefixed +/–) with color highlights.
    (Additions are green, removals red.)
    """
    diff_lines = []
    for line in difflib.ndiff(before_code.splitlines(), after_code.splitlines()):
        if line.startswith('+'):
            diff_lines.append(f'<span style="background-color: #e6ffe6;">{line}</span>')
        elif line.startswith('-'):
            diff_lines.append(f'<span style="background-color: #ffe6e6;">{line}</span>')
        else:
            diff_lines.append(line)
    return "\n".join(diff_lines)
