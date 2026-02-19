import requests

BOT_API_URL = "http://localhost:5010/send_message"

def send_message(message: str):
    """
    Sends a message to the Discord bot via the FastAPI server.
    """
    try:
        message = str(message)[:1900]
        resp = requests.post(BOT_API_URL, json={"message": message})
        resp.raise_for_status()
        return resp.json()
    except requests.RequestException as e:
        print(f"⚠️ Failed to send message: {e}")
        return {"status": "error", "error": str(e)}
