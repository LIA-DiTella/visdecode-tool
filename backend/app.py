# app.py (main Flask app)
import os
from flask import Flask, request, render_template, redirect, url_for, send_from_directory
from flask_socketio import SocketIO, emit
from session_manager import SessionManager
from image_processing import RemoteImageProcessor, ImageProcessingError
from code_executor import CodeExecutor
from llm_functions import llm_issues, llm_fix_all
from aux_functions import get_diff_highlighted_html
from flask_cors import CORS, cross_origin
import json
from bot_client import send_message
from ws_helpers import init as ws_init, active_connections

app = Flask(__name__)

# Configure SocketIO with CORS
app.config['SECRET_KEY'] = 'your-secret-key-here'
socketio = SocketIO(app, cors_allowed_origins="*", async_mode='threading')

# Initialize websocket helpers with the running socketio instance
ws_init(socketio)

# Need to change this to only allow requests from specified origins to maintain security
cors = CORS(app, resources={r"/*": {"origins": "*"}})
app.config['CORS_HEADERS'] = 'Content-Type'

session_folder = 'sessions'
session_mgr = SessionManager(session_folder)
code_executor = CodeExecutor(session_mgr)

# WebSocket events
@socketio.on('connect')
def handle_connect():
    print(f"Client connected: {request.sid}")


@socketio.on('disconnect')
def handle_disconnect():
    print(f"Client disconnected: {request.sid}")
    # Clean up any stored connection data
    if request.sid in active_connections:
        del active_connections[request.sid]


@socketio.on('start_rule_checking')
def handle_start_rule_checking(data):
    """Client registers for rule checking updates"""
    print(f"Client {request.sid} started rule checking with data: {data}")
    session_id = data.get('session_id')
    active_connections[request.sid] = {
        'session_id': session_id,
        'type': 'rule_checking'
    }
    print("active_connections", active_connections)
    print("Registered for rule checking:", request.sid, session_id)
    emit('rule_checking_registered', {'status': 'registered'})


@app.route('/', methods=['GET', 'POST'])
@cross_origin()
def index():
    if request.method == 'POST':
        file = request.files.get('image')
        if file and file.filename:
            # Create a new session (with directories):contentReference[oaicite:13]{index=13}
            session_id = session_mgr.create_session()
            index = session_mgr.get_next_index(session_id)  # "0001"
            # Save original image
            ext = os.path.splitext(file.filename)[1]
            original_filename = f"original{ext}"
            original_path = os.path.join(
                session_mgr.get_images_dir(session_id), original_filename)
            file.save(original_path)
            # Process image and save code
            processed_filename = f"{index}.png"
            processed_path = os.path.join(
                session_mgr.get_images_dir(session_id), processed_filename)
            try:
                processor = RemoteImageProcessor()
                updated_code = processor.process_image(
                    original_path, processed_path)
                session_mgr.save_code(session_id, index, updated_code)
            except ImageProcessingError as e:
                send_message(f"Image Processing Failed {str(e)}")
                return f"<h1>Image Processing Failed</h1><p>{str(e)}</p>"
            # Render the display page with image and code
            # return render_template('display.html',
            #                        session_id=session_id,
            #                        original_url=url_for('session_file', filename=f"{session_id}/images/{original_filename}"),
            #                        updated_code=updated_code,
            #                        generated_image_url=url_for('session_file', filename=f"{session_id}/images/{processed_filename}"))

            return {"session_id": session_id, "updated_code": updated_code, "generated_image_url": url_for('session_file', filename=f"{session_id}/images/{processed_filename}")}

    return {"message": "Welcome to the Visualization Code Generator. Please upload an image."}


@app.route('/sessions/<path:filename>')
def session_file(filename):
    # Serve files from the 'sessions' directory
    return send_from_directory(session_folder, filename)

# @app.route('sessions/<path:filename>/<path:i')


@app.route('/execute_code', methods=['POST'])
@cross_origin()
def execute_code():
    code = request.form['edited_code']
    session_id = request.form['session_id']
    original_url = request.form['original_url']
    if not session_id:
        return "<h1>Error</h1><p>Missing session ID.</p>"
    try:
        # Execute without increment (overwrite current index)
        updated_code, idx = code_executor.execute(
            session_id, code, increment=False)
    except Exception as e:
        send_message(f"Error executing code {e}")
        return f"<h1>Error executing code</h1><pre>{e}</pre>"
    image_url = url_for(
        'session_file', filename=f"{session_id}/images/{idx}.png")
    # return render_template('display.html',
    #                        session_id=session_id,
    #                        original_url=original_url,
    #                        updated_code=updated_code,
    #                        generated_image_url=image_url)

    return {
        'session_id': session_id,
        'original_url': original_url,
        'updated_code': updated_code,
        'generated_image_url': image_url
    }


@app.route('/improve_code', methods=['POST'])
@cross_origin()
def improve_code():
    before_code = request.form['before_improvement_code']
    before_url = request.form['before_improvement_url']
    model = request.form['model']
    session_id = request.form['session_id']
    if not session_id:
        return "<h1>Error</h1><p>Missing session ID.</p>"
    # Use existing code (latest index) without incrementing
    index = session_mgr.get_latest_index(session_id)
    # Update save path in code
    image_path = os.path.join(
        session_mgr.get_images_dir(session_id), f"{index}.png")
    updated_code = code_executor._update_savefig_path(before_code, image_path)
    session_mgr.save_code(session_id, index, updated_code)
    # Get LLM suggestions (Strategy pattern) with WebSocket support
    # THIS rules_justification should be sent to the apply_recom() for the llm_fix_all
    recom_str, rules_justifcation = llm_issues(model, updated_code, session_id)
    recom_list = recom_str.replace("\n", "").split("##")[1:]
    # return render_template('recom.html',
    #                        session_id=session_id,
    #                        before_improvement_code=updated_code,
    #                        before_improvement_url=before_url,
    #                        improve_recom=recom_list,
    #                        improved_image_url=url_for('session_file', filename=f"{session_id}/images/{index}.png"),
    #                        model=model)

    return {
        'session_id': session_id,
        'before_improvement_code': updated_code,
        'before_improvement_url': before_url,
        'improve_recom': recom_list,
        'improved_image_url': url_for('session_file', filename=f"{session_id}/images/{index}.png"),
        'model': model
    }


@app.route('/apply_recom', methods=['POST'])
@cross_origin()
def apply_recom():
    code = request.form['code']
    session_id = request.form['session_id']
    model = request.form['model']
    selected = request.form.getlist('selected_recom')
    all_recoms = request.form.getlist('all_recom')
    before_url = request.form['before_improvement_url']
    improved_url = request.form.get('improved_image_url') or before_url
    if not session_id:
        return "<h1>Error</h1><p>Missing session ID.</p>"
    remaining = [r for r in all_recoms if r not in selected]
    # Apply fixes (via LLM)
    fixed_resp = llm_fix_all(model, code, selected)  # Arreglar esto!!!!!!

    improved_code = fixed_resp.strip()[9:-3]  # strip ```python formatting
    # Compute diff for display
    diff_html = get_diff_highlighted_html(code, improved_code)
    # Determine new index and save improved code
    next_index = session_mgr.get_next_index(session_id)
    from_idx = f"{int(next_index) - 1:04d}"
    to_idx = next_index
    image_path = os.path.join(
        session_mgr.get_images_dir(session_id), f"{to_idx}.png")
    modified_code = code_executor._update_savefig_path(
        improved_code, image_path)
    session_mgr.save_code(session_id, to_idx, modified_code)
    try:
        exec(modified_code, {})
    except Exception as e:
        send_message(f"Error executing improved code {e}")
        return f"<h1>Error executing improved code</h1><pre>{e}</pre>"
    # Record history
    session_mgr.save_history_entry(session_id, from_idx, to_idx, selected)
    history = session_mgr.load_history(session_id)
    for entry in history:
        entry["from_code"] = open(os.path.join(session_mgr.get_codes_dir(
            session_id), f"{entry['from_index']}.py")).read()
        entry["to_code"] = open(os.path.join(session_mgr.get_codes_dir(
            session_id), f"{entry['to_index']}.py")).read()
    new_image_url = url_for(
        'session_file', filename=f"{session_id}/images/{to_idx}.png")
    # return render_template('recom.html',
    #                        before_improvement_code=modified_code,
    #                        before_improvement_url=before_url,
    #                        improved_image_url=new_image_url,
    #                        improve_recom=remaining,
    #                        session_id=session_id,
    #                        model=model,
    #                        diff_html=diff_html,
    #                        history_entries=history)
    return {
        'before_improvement_code': modified_code,
        'before_improvement_url': before_url,
        'improved_image_url': new_image_url,
        'improve_recom': remaining,
        'session_id': session_id,
        'model': model,
        'diff_html': diff_html,
        'history_entries': history
    }


@app.route('/execute_recom', methods=['POST'])
@cross_origin()
def execute_recom():
    code = request.form['code']
    session_id = request.form['session_id']
    model = request.form['model']
    recom_list = request.form.getlist('recom')
    before_url = request.form['before_improvement_url']
    if not session_id:
        return "<h1>Error</h1><p>Missing session ID.</p>"
    try:
        updated_code, idx = code_executor.execute(
            session_id, code, increment=False)
    except Exception as e:
        send_message(f"Error executing recommendation code {e}")
        return f"<h1>Error executing code</h1><pre>{e}</pre>"
    image_url = url_for(
        'session_file', filename=f"{session_id}/images/{idx}.png")
    # return render_template('recom.html',
    #                        before_improvement_code=updated_code,
    #                        before_improvement_url=before_url,
    #                        improved_image_url=image_url,
    #                        improve_recom=recom_list,
    #                        session_id=session_id,
    #                        model=model)

    return {
        'before_improvement_code': updated_code,
        'before_improvement_url': before_url,
        'improved_image_url': image_url,
        'improve_recom': recom_list,
        'session_id': session_id,
        'model': model
    }


@app.route('/submit_code_directly', methods=['POST'])
@cross_origin()
def submit_code_directly():
    user_code = request.form.get('user_code')
    if not user_code:
        return redirect(url_for('index'))
    session_id = session_mgr.create_session()
    # Use first index (increment=True) to save and run code
    full_code = "import matplotlib\nmatplotlib.use('Agg')\n" + user_code
    try:
        updated_code, idx = code_executor.execute(
            session_id, full_code, increment=True)
    except Exception as e:
        return f"<h1>Error executing your code</h1><pre>{e}</pre>"
    image_url = url_for(
        'session_file', filename=f"{session_id}/images/{idx}.png")
    # return render_template('display.html',
    #                        session_id=session_id,
    #                        original_url='',
    #                        updated_code=updated_code,
    #                        generated_image_url=image_url)

    return {
        'session_id': session_id,
        'original_url': '',
        'updated_code': updated_code,
        'generated_image_url': image_url
    }


@app.route('/stats', methods=['GET'])
@cross_origin()
def stats():
    with open('status.json', 'r') as f:
        currentStatus = f.read()

    status_json = json.loads(currentStatus)
    return status_json


@app.route('/examples', methods=['GET'])
@cross_origin()
def list_examples():
    """List all available examples with their preview images"""
    examples_path = os.path.join(session_folder, 'examples')
    if not os.path.exists(examples_path):
        return {"examples": []}

    examples = []
    for example_dir in os.listdir(examples_path):
        example_path = os.path.join(examples_path, example_dir)
        if os.path.isdir(example_path):
            # Get the preview image for this example
            images_dir = os.path.join(example_path, 'images')
            image_url = None

            if os.path.exists(images_dir):
                # Find the generated image
                image_files = [f for f in os.listdir(images_dir)
                               if f.endswith('.png') and not f.startswith('original')]
                if image_files:
                    # Take the first generated image
                    generated_image = image_files[0]
                    image_url = url_for(
                        'session_file', filename=f"examples/{example_dir}/images/{generated_image}")

            examples.append({
                "id": example_dir,
                "title": f"Example {example_dir}",
                "image_url": image_url
            })

    # Sort with priority IDs first
    priority_ids = ["51_c", "30", "197_c"]

    def sort_key(example):
        example_id = example["id"]
        if example_id in priority_ids:
            return (0, priority_ids.index(example_id))
        return (1, example_id)

    return {"examples": sorted(examples, key=sort_key)}


@app.route('/examples/<example_id>', methods=['GET'])
@cross_origin()
def load_example(example_id):
    """Load a specific example and return its data"""
    examples_path = os.path.join(session_folder, 'examples')
    example_path = os.path.join(examples_path, example_id)

    if not os.path.exists(example_path):
        return {"error": "Example not found"}, 404

    # Get the code file
    codes_dir = os.path.join(example_path, 'codes')
    images_dir = os.path.join(example_path, 'images')

    if not os.path.exists(codes_dir) or not os.path.exists(images_dir):
        return {"error": "Invalid example structure"}, 400

    # Find the Python code file
    code_files = [f for f in os.listdir(codes_dir) if f.endswith('.py')]
    if not code_files:
        return {"error": "No code file found in example"}, 400

    # Read the code
    code_file = code_files[0]  # Take the first Python file
    code_path = os.path.join(codes_dir, code_file)
    with open(code_path, 'r') as f:
        code = f.read()

    # Find the generated image
    image_files = [f for f in os.listdir(images_dir) if f.endswith(
        '.png') and not f.startswith('original')]
    if not image_files:
        return {"error": "No generated image found in example"}, 400

    generated_image = image_files[0]  # Take the first generated image

    # Find the original image if it exists
    original_files = [f for f in os.listdir(
        images_dir) if f.startswith('original')]
    original_image = original_files[0] if original_files else None

    # Create URLs for the images
    generated_image_url = url_for(
        'session_file', filename=f"examples/{example_id}/images/{generated_image}")
    original_image_url = url_for(
        'session_file', filename=f"examples/{example_id}/images/{original_image}") if original_image else None

    # Return the example data in the same format as other endpoints
    return {
        "id": f"examples/{example_id}",
        "title": f"Example {example_id}",
        "code": code,
        "image_url": generated_image_url,
        "original_image_url": original_image_url,
    }


if __name__ == '__main__':
    # Use socketio.run instead of app.run for WebSocket support
    socketio.run(app, host="0.0.0.0", debug=False, port=5000)
