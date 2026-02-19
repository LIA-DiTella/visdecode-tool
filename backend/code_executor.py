# code_executor.py
import os
import re

class CodeExecutor:
    """
    Handles executing user code to generate plots. 
    Encapsulates execution steps so new strategies can be added (open/closed):contentReference[oaicite:10]{index=10}.
    """
    def __init__(self, session_manager):
        self.session_manager = session_manager

    """     def _update_savefig_path(self, code: str, image_path: str) -> str:
        # Redirect plt.savefig to the correct session image path
        image_path_unix = image_path.replace("\\", "/")
        print(f"Updating savefig path to: {image_path_unix}")
        modified_code = re.sub(
            r"(plt\.savefig\s*\()\s*(['\"][^'\"]+['\"]|[^,\)]+)",
            rf"\1'{image_path_unix}'",
            code
        )
        print("Modified code:")
        print(modified_code)
        return modified_code """

    def _update_savefig_path(self, code: str, image_path: str) -> str:
        # Normalize the path
        image_path_unix = image_path.replace("\\", "/")
        print(f"Updating savefig path to: {image_path_unix}")

        # Regex to capture existing plt.savefig(...) calls
        pattern = re.compile(
            r"(plt\.savefig\s*\()\s*(['\"][^'\"]*['\"]|[^,\)]+)",
            flags=re.DOTALL
        )

        if pattern.search(code):
            # Replace the first argument of plt.savefig with our new path
            modified_code = re.sub(
                        r"(plt\.savefig\s*\()\s*(['\"][^'\"]+['\"]|[^,\)]+)",
                        rf"\1'{image_path_unix}'",
                        code)
        else:
            # If no savefig present, just append a new one
            needs_import = (
                "import matplotlib.pyplot as plt" not in code
                and "from matplotlib import pyplot as plt" not in code
            )
            extra = ""
            if needs_import:
                extra += "\nimport matplotlib.pyplot as plt"
            extra += f"\nplt.savefig('{image_path_unix}')\n"
            modified_code = code.rstrip() + extra
        return modified_code


    def execute(self, session_id: str, code: str, increment: bool = False):
        """
        Executes code and produces an image. If increment=True, use a new index; 
        otherwise overwrite the latest. (Strategy pattern can swap execution method.)
        """
        if increment:
            index = self.session_manager.get_next_index(session_id)
        else:
            index = self.session_manager.get_latest_index(session_id)
        images_dir = self.session_manager.get_images_dir(session_id)
        image_filename = f"{index}.png"
        image_path = os.path.join(images_dir, image_filename)

        # Update save path and save code
        updated_code = self._update_savefig_path(code, image_path)
        self.session_manager.save_code(session_id, index, updated_code)

        # Execute the code safely
        try:
            exec(updated_code, {})
        except Exception as e:
            raise RuntimeError(f"Error executing code: {e}")

        if not os.path.exists(image_path):
            raise FileNotFoundError(f"No image created at {image_path}")

        return updated_code, index
