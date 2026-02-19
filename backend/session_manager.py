# session_manager.py
import os
import uuid
import json

class SessionManager:
    """
    Manages sessions, including directory setup, file indices, and history.
    (Single Responsibility: file and session management only):contentReference[oaicite:8]{index=8}.
    """
    def __init__(self, base_folder: str):
        self.base_folder = base_folder
        os.makedirs(self.base_folder, exist_ok=True)

    def create_session(self) -> str:
        session_id = str(uuid.uuid4())
        base = self.get_session_path(session_id)
        os.makedirs(os.path.join(base, 'images'), exist_ok=True)
        os.makedirs(os.path.join(base, 'codes'), exist_ok=True)
        return session_id

    def get_session_path(self, session_id: str) -> str:
        return os.path.join(self.base_folder, session_id)

    def get_images_dir(self, session_id: str) -> str:
        return os.path.join(self.get_session_path(session_id), 'images')

    def get_codes_dir(self, session_id: str) -> str:
        return os.path.join(self.get_session_path(session_id), 'codes')

    def get_next_index(self, session_id: str) -> str:
        images_dir = self.get_images_dir(session_id)
        existing = [f for f in os.listdir(images_dir)
                    if f.endswith('.png') and not f.startswith('original')]
        print(os.listdir(images_dir))
        if not existing:
            print('Doesnt exist giving index 0001')
            return "0001"
        existing.sort()
        try:
            last = int(existing[-1].split('.')[0])
        except ValueError:
            last = 0
            
        print('returning index diff')
        return f"{last + 1:04d}"

    def get_latest_index(self, session_id: str) -> str:
        images_dir = self.get_images_dir(session_id)
        existing = sorted([f for f in os.listdir(images_dir)
                           if f.endswith('.png') and not f.startswith('original')])
        if not existing:
            return "0001"
        try:
            last = int(existing[-1].split('.')[0])
        except ValueError:
            last = 0
        return f"{last:04d}"

    def save_code(self, session_id: str, index: str, code_str: str):
        code_path = os.path.join(self.get_codes_dir(session_id), f"{index}.py")
        with open(code_path, 'w') as f:
            f.write(code_str)

    def save_history_entry(self, session_id: str, from_index: str, to_index: str, recommendations: list):
        entry = {
            "from_index": from_index,
            "to_index": to_index,
            "recommendations": recommendations
        }
        history_path = os.path.join(self.get_session_path(session_id), 'history.jsonl')
        with open(history_path, 'a') as f:
            f.write(json.dumps(entry) + '\n')

    def load_history(self, session_id: str):
        history_path = os.path.join(self.get_session_path(session_id), 'history.jsonl')
        entries = []
        if os.path.exists(history_path):
            with open(history_path, 'r') as f:
                for line in f:
                    entries.append(json.loads(line))
        return entries
