# image_processing.py
import os
import re
import socket

class ImageProcessingError(Exception):
    pass

class RemoteImageProcessor:
    """
    Connects to a remote server via socket to process an image and receive matplotlib code.
    (Single Responsibility: handles remote code generation)
    """

    def __init__(self, host='127.0.0.1', port=5005):
        self.host = host
        self.port = port

    def send_image_and_receive_code(self, image_path):
        if not os.path.exists(image_path):
            raise ImageProcessingError(f"Image file '{image_path}' not found.")

        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            try:
                sock.connect((self.host, self.port))
                with open(image_path, "rb") as f:
                    while chunk := f.read(4096):
                        sock.sendall(chunk)
                sock.shutdown(socket.SHUT_WR)

                response = b""
                while True:
                    data = sock.recv(4096)
                    if not data:
                        break
                    response += data

                return response.decode("utf-8")
            except ConnectionRefusedError:
                send_to_channel(f"Could not connect to server at {self.host}:{self.port}")
                raise ImageProcessingError(f"Could not connect to server at {self.host}:{self.port}")
            except Exception as e:
                send_to_channel(f"An error occurred while sending image: {e}")
                raise ImageProcessingError(f"An error occurred while sending image: {e}")

    def process_image(self, input_path, output_path):
        raw_code = self.send_image_and_receive_code(input_path)
        code = raw_code.strip()[9:-3]  # Strip ```python ... ```
        cleaned_path = output_path.replace("\\", "/")

        updated_code = re.sub(
            r"(plt\.savefig\s*\()\s*(['\"][^'\"]+['\"]|[^,\)]+)",
            lambda m: f"{m.group(1)}'{cleaned_path}'",
            code
        )

        return "import matplotlib\nmatplotlib.use('Agg')\n" + updated_code
