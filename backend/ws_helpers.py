from typing import Optional
from flask_socketio import SocketIO

# SocketIO instance will be initialized by the app at startup
socketio: Optional[SocketIO] = None

# Shared active connections dict used by the app and other modules
active_connections: dict = {}


def init(socketio_instance: SocketIO):
    """Initialize the module with the running SocketIO instance."""
    global socketio
    socketio = socketio_instance


def send_rule_update(session_id: str, update_data: dict):
    """Send rule checking updates to connected clients for a specific session."""
    if not socketio:
        return
    target_clients = [
        sid for sid, data in active_connections.items()
        if data.get('session_id') == session_id and data.get('type') == 'rule_checking'
    ]
    for client_sid in target_clients:
        socketio.emit('rule_update', update_data, room=client_sid)


def send_progress_update(session_id: str, current: int, total: int, checking_rule: str):
    send_rule_update(session_id, {
        'type': 'progress',
        'current': current,
        'total': total,
        'checking_rule': checking_rule
    })


def send_violation_found(session_id: str, rule_data: dict):
    send_rule_update(session_id, {
        'type': 'violation_found',
        'rule_data': rule_data
    })


def send_checking_complete(session_id: str, total_violations: int):
    send_rule_update(session_id, {
        'type': 'complete',
        'total_violations': total_violations
    })
