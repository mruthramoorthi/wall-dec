"""
WhatsApp Python Bridge Client
Sends messages and images from Python scripts through the local Inventory ERP WhatsApp service.

Usage:
    from whatsapp_client import send_message, send_image, get_status

    # Send a text message
    result = send_message("9489890471", "Hello from Python!")
    print(result)

    # Send an image message
    result = send_image("9489890471", "/path/to/image.jpg", caption="New stock arrived!")
    print(result)
"""

import os
import sys
import json
import urllib.request
import urllib.error

DEFAULT_BACKEND_URL = os.environ.get("ERP_BACKEND_URL", "http://localhost:4000")


def _post_json(endpoint: str, payload: dict) -> dict:
    url = f"{DEFAULT_BACKEND_URL.rstrip('/')}{endpoint}"
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        headers={"Content-Type": "application/json", "Accept": "application/json"}
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as err:
        body = err.read().decode("utf-8")
        try:
            return json.loads(body)
        except Exception:
            return {"success": False, "error": f"HTTP {err.code}: {err.reason}", "raw": body}
    except Exception as exc:
        return {"success": False, "error": str(exc)}


def _get_json(endpoint: str) -> dict:
    url = f"{DEFAULT_BACKEND_URL.rstrip('/')}{endpoint}"
    req = urllib.request.Request(url, headers={"Accept": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except Exception as exc:
        return {"connected": False, "status": "error", "error": str(exc)}


def get_status() -> dict:
    """
    Get current WhatsApp connection status, source number, and QR code (if unlinked).
    """
    return _get_json("/api/company/whatsapp-status")


def reconnect() -> dict:
    """
    Trigger a reconnection to WhatsApp if phone came back online.
    """
    return _post_json("/api/company/whatsapp-reconnect", {})


def reset_session() -> dict:
    """
    Reset WhatsApp credentials and request a fresh QR code.
    """
    return _post_json("/api/company/whatsapp-reset", {})


def send_message(phone_number: str, message_text: str) -> dict:
    """
    Send a WhatsApp text message to a phone number.
    
    Args:
        phone_number (str): The destination phone number (10 digits or with country code).
        message_text (str): Message content to send.
        
    Returns:
        dict: {"success": True/False, "messageId": "...", ...}
    """
    payload = {
        "to": str(phone_number).strip(),
        "text": message_text
    }
    return _post_json("/api/company/whatsapp-send", payload)


def send_image(phone_number: str, image_path_or_url: str, caption: str = "") -> dict:
    """
    Send an image to a WhatsApp phone number with an optional caption.
    
    Args:
        phone_number (str): Destination phone number.
        image_path_or_url (str): Local absolute/relative file path or HTTP URL.
        caption (str, optional): Text caption to accompany image.
        
    Returns:
        dict: {"success": True/False, "messageId": "...", ...}
    """
    if os.path.exists(image_path_or_url):
        image_target = os.path.abspath(image_path_or_url)
    else:
        image_target = image_path_or_url

    payload = {
        "to": str(phone_number).strip(),
        "image": image_target,
        "caption": caption
    }
    return _post_json("/api/company/whatsapp-send", payload)


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python3 whatsapp_client.py status | test <dest_phone> | send <phone> <message>")
        sys.exit(1)

    cmd = sys.argv[1].lower()
    if cmd == "status":
        st = get_status()
        print(json.dumps(st, indent=2))
    elif cmd == "test":
        phone = sys.argv[2] if len(sys.argv) > 2 else ""
        print(f"Sending test message to {phone}...")
        res = send_message(phone, "Hello! This is a test message from Python WhatsApp bridge.")
        print(json.dumps(res, indent=2))
    elif cmd == "send":
        phone = sys.argv[2]
        msg = " ".join(sys.argv[3:])
        print(f"Sending message to {phone}...")
        res = send_message(phone, msg)
        print(json.dumps(res, indent=2))
    else:
        print(f"Unknown command: {cmd}")
