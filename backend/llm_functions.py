# llm_functions.py
import ollama
import re
import ast
import json
from abc import ABC, abstractmethod
from bot_client import send_message
from llm_helpers import _find_rule_by_tooltip, _build_prompt_enriched, _build_prompt_enriched2, apply_changes, _build_prompt_enriched3
from typing import List, Dict, Any
from pydantic import BaseModel, RootModel, create_model


class LLMStrategy(ABC):
    """
    Abstract Strategy Interface for any LLM that can generate visualization feedback.
    """

    @abstractmethod
    def identify_issues(self, code: str, session_id: str = None) -> list:
        pass

    @abstractmethod
    def fix_issue(self, code: str, issue: str) -> str:
        pass

    @abstractmethod
    def fix_all(self, code: str, issues: list) -> str:
        pass


class OllamaLLM(LLMStrategy):
    """
    Concrete implementation of LLMStrategy using the Ollama library.
    """

    def __init__(self, model_name = "gemma3:27b"):
        self.model_name = "gpt-oss:20b"
        with open("rules_python.json", 'r') as f:
            rules_str = f.read()
        self.rules_dict = json.loads(rules_str)
        self.all_rules = list(self.rules_dict.keys())

    def chat(self, prompt: str, format=None) -> str:
        try:
            if format:
                res = ollama.chat(
                    model=self.model_name,
                    messages=[{'role': 'user', 'content': prompt}],
                    format=format
                )
            else:
                res = ollama.chat(
                    model=self.model_name,
                    messages=[{'role': 'user', 'content': prompt}]
                )
            return res.message.content
        except Exception as e:
            send_message(f"Error with the ollama response{e}")

    def get_prompt_identify_issues(self, rules, code):
        """ 
        This function is used for the prompt to identify issues.
        """

        prompt = f"""
        You are an expert in Python data visualization (Matplotlib/Seaborn).

        You will be given:
        1) A JSON dictionary of Python+Matplotlib visualization rules
        2) A Python plotting code snippet

        ### INPUT
        ## Rules (JSON dictionary):
        {rules}

        ## Python code:
        ```python
        {code}
        ```

        ### TASK
        - You MUST evaluate EVERY rule in the rules JSON, one by one. Do not skip any rule.
        - For each rule, decide whether the code VIOLATES that rule.
        * Set "applies": True if the rule is violated by the code.
        * Set "applies": False if the rule does not apply or there is insufficient evidence of violation.
        - Use the rule's "conditions" (and any other provided fields) to guide the decision.
        - The ONLY place where you may include reasoning is inside a short justification string for each rule.
        * Keep it concise, and refer to concrete code cues (functions, arguments, variables) when possible.
        * Do not invent facts that are not supported by the code.
        """

        return prompt

    # def identify_issues(self, code: str) -> list:
    #     prompt = (
    #         "You are an expert in data visualization."
    #         "Analyze the chart produced by the following Python code."
    #         "Identify all visual design issues—ignore any coding or technical errors."
    #         "List each issue clearly and concisely, using exactly one line per issue."
    #         "Each line must begin with #, and there should be no enumeration, explanations, or extra formatting."
    #     )
    #     response = self.chat(prompt + "\n\n" + code)
    #     issues = [line.strip() for line in response.splitlines() if line.strip().startswith("#")]
    #     send_message(str(issues))
    #     return issues

    def identify_issues(self, code: str, session_id: str = None) -> list:
        """
        LEO, this is the function that we are changing. Now the rules have the format defined in class Rule. 
        The Rule has the boolean that states if the rule applies to the chart and a justification.
        In the file rules_python.json is the description of each of the rules.
        Right now, we are returning a list with the names of the rules that apply. We want to change
        into a newer version where we do something like in the comentary (1) down below.

        """
        broken_rules = []
        rules_justification = dict()

        # Import WebSocket functions from ws_helpers if available (avoid circular import)
        try:
            from ws_helpers import send_progress_update, send_violation_found, send_checking_complete
            websocket_available = True
        except Exception:
            websocket_available = False

        # Send initial progress if WebSocket is available
        if session_id and websocket_available:
            send_progress_update(session_id, 0, len(
                self.all_rules), "Starting rule check...")

        print("ALL RULES:", self.all_rules)

        for i in range(len(self.all_rules)):

            selected_rules = self.all_rules[i:i+1]
            selected_rules_dict = {}
            current_rule_name = selected_rules[0]

            # Send progress update
            if session_id and websocket_available:
                send_progress_update(
                    session_id, i + 1, len(self.all_rules), current_rule_name)

            print("SELECTED RULES:", selected_rules)

            for k, v in self.rules_dict.items():
                if k in selected_rules:
                    selected_rules_dict[k] = v

            print("SELECTED RULES DICT:", selected_rules_dict)
            DynamicRuleDict = make_rule_dict(selected_rules)

            selected_rules_str = str(json.dumps(selected_rules_dict, indent=1))
            prompt = self.get_prompt_identify_issues(selected_rules_str, code)

            response = self.chat(prompt, DynamicRuleDict.model_json_schema())
            send_message(response)
            rules = DynamicRuleDict.model_validate_json(response)
            for e in rules:
                rule_name, rule = e

                if rule.applies:
                    rules_justification[rule_name] = rule.justification
                    broken_rules.append(
                        "# " + self.rules_dict[rule_name]["tooltip"])

                    # Send rule violation in real-time via WebSocket
                    if session_id and websocket_available:
                        send_violation_found(session_id, {
                            'rule_name': rule_name,
                            'rule_data': self.rules_dict[rule_name],
                            'justification': rule.justification,
                            'tooltip': self.rules_dict[rule_name]["tooltip"]
                        })

        # Send completion update
        if session_id and websocket_available:
            send_checking_complete(session_id, len(broken_rules))

        print("BROKEN RULES:", broken_rules)
        send_message(str(broken_rules))
        return broken_rules, rules_justification

    def extract_python_code(self, text: str):
        """
        Extracts Python code enclosed between ```python ... ``` markers.
        Returns:
        - str if one code block is found
        - the original text if none are found
        """

        pattern = r"```python\s+(.*?)\s*```"
        matches = re.findall(pattern, text, re.DOTALL)

        if not matches:
            return text
        return matches[0].strip()

    def fix_issue(self, code: str, issue: str, error=False) -> str:
        """
        `issue` is the tooltip string (e.g., 'Use a colorblind-safe palette.').
        Assumes:
        - self.rules_dict: dict of rules loaded from rules_python.json
        - self.chat(prompt, format=...) exists
        - ChangeList, apply_changes, send_message exist
        """

        # Try to resolve the tooltip to a rule
        rule_id, rule_meta = _find_rule_by_tooltip(self.rules_dict, issue)
        send_message(error)

        if rule_meta and not error:

            prompt = _build_prompt_enriched3(code, issue, rule_id, rule_meta)
            send_message("Dispatching prompt to LLM (schema-enforced).")

        else:
            # Fallback to your original, with the tooltip labeled explicitly
            prompt = (
                "Given a piece of Python code that generates a chart and a specific visualization design issue, "
                "identify only the minimal lines of code that need to be modified to fix the issue. "
                "Return the result strictly as a JSON array of objects, each with keys 'change' and 'to', "
                "conforming exactly to this schema:\n\n"
                "class Change(BaseModel):\n"
                "    change: str\n"
                "    to: List[str]\n\n"
                "class ChangeList(RootModel[List[Change]]):\n"
                "    pass\n\n"
                "Editing rules:\n"
                "- 'change' must be a line copied **verbatim** from the input CODE. This means:\n"
                "  * It must match exactly — including all characters, indentation, spaces, punctuation, and parentheses.\n"
                "  * Do NOT retype, reformat, rewrap, normalize, or partially copy it.\n"
                "  * Copy it character-for-character exactly as it appears.\n"
                "- If you modify a line, include that exact original line under 'change' and the updated version(s) under 'to'.\n"
                "- 'to' is a list of full replacement lines (each item is one line, no trailing newline).\n"
                "- Use ['0'] to delete the line.\n"
                "- Prefer small, localized parameter tweaks (e.g., color, marker, alpha, linewidth, labels, palettes) over full rewrites.\n"
                "- Only add imports if strictly necessary.\n"
                "- Return JSON only — no explanations, comments, code fences, or extra text.\n\n"
                "Indentation and structure rules:\n"
                "- When introducing new control blocks (like 'for', 'if', 'while', 'def', etc.),\n"
                "  ensure all nested lines appear **in the same 'to' list** and are **indented correctly**.\n"
                "- For example:\n"
                "    'to': [\n"
                "        'for i in range(n):',\n"
                "        '    ax.plot(x[i], y[i])'\n"
                "    ]\n"
                "  ensures correct indentation inside the new block.\n"
                "- Do not rely on automatic indentation — the replacements you output must already include correct indentation.\n\n"
                "Validation note:\n"
                "Your 'change' entries will be matched exactly (string equality) against the original code.\n"
                "If you alter even one space or punctuation mark, the change will be ignored.\n\n"
                f"Issue (tooltip): {issue}\n\n"
                "CODE:\n" + code
            )

        res = self.chat(prompt, format=ChangeList.model_json_schema())
        send_message(f"ollama response: {res}")
        send_message(f"Code Before: ```{code}```")
        changes = ChangeList.model_validate_json(res)

        fixed_code = apply_changes(code, changes)
        send_message(f"Code After: ```{fixed_code}```")

        try:
            exec(fixed_code)
        except Exception as e:

            send_message(f"Error found: {str(e)}, fixing....")
            fixed_code = self.fix_error(fixed_code, str(e))
            
        # send_message(f"Final Code:```{fixed_code}```")
        return fixed_code

    def fix_error(self, code, error):

        prompt = (
            "Given a piece of Python code, and this specific error, give me the code fixed with no extra text in the same format as the current code"
            f"Code: {code}"
            f"Error: {error}"
        )

        send_message(f"FIX LENTO : {error}")
        new_code = self.extract_python_code(self.chat(prompt))
        send_message(f"Code After FIX LENTO: ```{new_code}```")
        
        return new_code

    def fix_all(self, code: str, issues: list) -> str:

        updated_code = code

        for issue in issues:
            updated_code = self.fix_issue(updated_code, issue)

            pattern = r"python\s+(.*?)\s*"
            matches = re.findall(pattern, updated_code, re.DOTALL)

            for code in matches:
                send_message(str(code))

        return updated_code


class LLMFactory:

    """
    Factory to produce LLMStrategy implementations by model name.
    """
    @staticmethod
    def get_llm(model_name: str) -> LLMStrategy:
        return OllamaLLM(model_name)


def llm_issues(model: str, code: str, session_id: str = None) -> tuple:
    llm = LLMFactory.get_llm(model)
    rules_list, rules_justification = llm.identify_issues(code, session_id)
    return "#" + "#".join(rules_list), rules_justification


def llm_fix_all(model: str, code: str, issues: list) -> str:
    llm = LLMFactory.get_llm(model)
    return f"```python\n{llm.fix_all(code, issues)}\n```"

# class Change(BaseModel):
#     change: str
#     to: List[str]

class Change(BaseModel):
    change: str
    to: str

class ChangeList(RootModel[List[Change]]):
    pass

class Rule(BaseModel):

    applies: bool
    justification: str


def make_rule_dict(selected_rules: list[str]) -> type[BaseModel]:

    fields = {name: (Rule, ...) for name in selected_rules}
    return create_model("DynamicRuleDict", **fields)
