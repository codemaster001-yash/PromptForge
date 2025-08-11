import sys
import os
import json
from pathlib import Path
from flask import Flask, request, jsonify, render_template, abort
import google.generativeai as genai
from datetime import datetime, timezone
import threading
import time
import webbrowser
from waitress import serve
import signal

# --- Path setup for PyInstaller ---
if getattr(sys, 'frozen', False):
    # If run as a bundle, the PyInstaller bootloader sets the path.
    base_path = sys._MEIPASS
else:
    # If run from source, the path is the current directory.
    base_path = os.path.abspath(".")

# --- Initialization ---
# Correctly set template and static folder paths for both modes (dev vs. exe)
app = Flask(__name__,
            template_folder=os.path.join(base_path, 'templates'),
            static_folder=os.path.join(base_path, 'static'))

# --- Configuration & Setup ---
try:
    DATA_DIR = Path.home() / 'Documents' / 'prompt_forge_data'
    WORKS_DIR = DATA_DIR / 'works'
    WORKFLOWS_DIR = DATA_DIR / 'workflows'
    CONFIG_FILE = DATA_DIR / 'config.json'
    
    WORKS_DIR.mkdir(parents=True, exist_ok=True)
    WORKFLOWS_DIR.mkdir(parents=True, exist_ok=True)
except Exception as e:
    DATA_DIR = Path('.') / 'prompt_forge_data'
    WORKS_DIR = DATA_DIR / 'works'
    WORKFLOWS_DIR = DATA_DIR / 'workflows'
    CONFIG_FILE = DATA_DIR / 'config.json'
    WORKS_DIR.mkdir(parents=True, exist_ok=True)
    WORKFLOWS_DIR.mkdir(parents=True, exist_ok=True)
    print(f"Could not use Documents folder, using local ./prompt_forge_data instead. Reason: {e}")

def get_config():
    if not CONFIG_FILE.is_file(): return {}
    try:
        with open(CONFIG_FILE, 'r', encoding='utf-8') as f: return json.load(f)
    except (json.JSONDecodeError, FileNotFoundError): return {}

def save_config(config):
    with open(CONFIG_FILE, 'w', encoding='utf-8') as f: json.dump(config, f, indent=2)

# --- Routes (No changes needed in your existing routes) ---

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/settings', methods=['GET'])
def get_settings():
    config = get_config()
    return jsonify({"gemini_api_key": config.get("gemini_api_key", "")})

@app.route('/api/settings', methods=['POST'])
def save_settings():
    data = request.get_json()
    if not data or 'gemini_api_key' not in data: return jsonify({"error": "API key is required"}), 400
    config = get_config()
    config['gemini_api_key'] = data['gemini_api_key']
    save_config(config)
    return jsonify({"message": "Settings saved successfully"}), 200

@app.route('/api/works', methods=['GET'])
def get_works():
    try:
        work_list = [{'name': d.name} for d in WORKS_DIR.iterdir() if d.is_dir()]
        return jsonify(sorted(work_list, key=lambda item: item['name']))
    except Exception as e: return jsonify({"error": f"Failed to read works directory: {e}"}), 500

@app.route('/api/works', methods=['POST'])
def create_work():
    data = request.get_json();
    if not data or not data.get('name', '').strip(): return jsonify({"error": "Work name is required"}), 400
    work_name = Path(data['name'].strip().replace(" ", "_")).name
    new_work_dir = WORKS_DIR / work_name
    if new_work_dir.exists(): return jsonify({"error": f"Work '{work_name}' already exists"}), 409
    new_work_dir.mkdir()
    return jsonify({"message": "Work created successfully", "name": work_name}), 201

@app.route('/api/works/<work_name>', methods=['DELETE'])
def delete_work(work_name):
    work_dir = WORKS_DIR / Path(work_name).name
    if not work_dir.is_dir(): abort(404)
    for item in work_dir.iterdir(): 
        if item.is_file():
            item.unlink()
    work_dir.rmdir()
    return jsonify({"message": "Work deleted"}), 200

@app.route('/api/works/<work_name>/templates', methods=['GET'])
def get_templates(work_name):
    work_dir = WORKS_DIR / Path(work_name).name
    if not work_dir.is_dir(): abort(404)
    templates = []
    for f in work_dir.glob('*.json'):
        with open(f, 'r', encoding='utf-8') as file: templates.append(json.load(file))
    return jsonify(sorted(templates, key=lambda t: t.get('name', '')))
    
@app.route('/api/works/all-templates', methods=['GET'])
def get_all_templates():
    all_templates = []
    for work_dir in WORKS_DIR.iterdir():
        if work_dir.is_dir():
            for f in work_dir.glob('*.json'):
                try:
                    with open(f, 'r', encoding='utf-8') as file:
                        template_data = json.load(file)
                        template_data['workCategory'] = work_dir.name
                        all_templates.append(template_data)
                except (json.JSONDecodeError, IOError):
                    continue
    return jsonify(sorted(all_templates, key=lambda t: t.get('name', '')))

def save_template_data(work_dir, template_data):
    template_file = work_dir / f"{template_data['id']}.json"
    with open(template_file, 'w', encoding='utf-8') as f: json.dump(template_data, f, indent=2)

@app.route('/api/works/<work_name>/templates', methods=['POST'])
def create_template(work_name):
    work_dir = WORKS_DIR / Path(work_name).name;
    if not work_dir.is_dir(): abort(404)
    data = request.get_json()
    template_id = data['name'].strip().replace(" ", "_")
    if (work_dir / f"{template_id}.json").exists(): return jsonify({"error": f"Template '{template_id}' already exists"}), 409
    now = datetime.now(timezone.utc).isoformat()
    data.update({'id': template_id, 'createdAt': now, 'updatedAt': now})
    save_template_data(work_dir, data)
    return jsonify(data), 201

@app.route('/api/works/<work_name>/templates/<template_id>', methods=['PUT'])
def update_template(work_name, template_id):
    work_dir = WORKS_DIR / Path(work_name).name;
    if not work_dir.is_dir(): abort(404)
    template_file = work_dir / f"{template_id}.json"
    if not template_file.is_file(): abort(404)
    data = request.get_json()
    with open(template_file, 'r', encoding='utf-8') as f: existing_data = json.load(f)
    existing_data.update({
        'name': data['name'], 'template': data['template'], 'variables': data.get('variables', []), 
        'tags': data.get('tags', []), 'updatedAt': datetime.now(timezone.utc).isoformat()
    })
    save_template_data(work_dir, existing_data)
    return jsonify(existing_data), 200

@app.route('/api/works/<work_name>/templates/<template_id>', methods=['DELETE'])
def delete_template(work_name, template_id):
    work_dir = WORKS_DIR / Path(work_name).name
    template_file = work_dir / f"{Path(template_id).name}.json"
    if not template_file.is_file(): abort(404)
    template_file.unlink()
    return jsonify(message="Template deleted"), 200

@app.route('/api/workflows', methods=['GET'])
def get_workflows():
    workflows = []
    try:
        for f in WORKFLOWS_DIR.glob('*.json'):
            with open(f, 'r', encoding='utf-8') as workflow_file:
                try:
                    data = json.load(workflow_file)
                    workflows.append({"id": data.get('id'), "name": data.get('name')})
                except json.JSONDecodeError:
                    continue
        return jsonify(sorted(workflows, key=lambda w: w.get('name', '')))
    except Exception as e:
        return jsonify({"error": f"Failed to read workflows: {str(e)}"}), 500

@app.route('/api/workflows', methods=['POST'])
def create_workflow():
    data = request.get_json();
    if not data or not data.get('name', '').strip(): return jsonify({"error": "Workflow name required"}), 400
    workflow_id = data['name'].strip().replace(" ", "_")
    if (WORKFLOWS_DIR / f"{workflow_id}.json").exists(): return jsonify({"error": f"Workflow '{workflow_id}' already exists"}), 409
    now = datetime.now(timezone.utc).isoformat()
    new_workflow = {"id": workflow_id, "name": data['name'], "createdAt": now, "updatedAt": now, "nodes": [], "connections": []}
    with open(WORKFLOWS_DIR / f"{workflow_id}.json", 'w', encoding='utf-8') as f: json.dump(new_workflow, f, indent=2)
    return jsonify(new_workflow), 201

@app.route('/api/workflows/<workflow_id>', methods=['GET'])
def get_workflow_details(workflow_id):
    workflow_file = WORKFLOWS_DIR / f"{Path(workflow_id).name}.json"
    if not workflow_file.is_file(): abort(404)
    with open(workflow_file, 'r', encoding='utf-8') as f: return jsonify(json.load(f))

@app.route('/api/workflows/<workflow_id>', methods=['PUT'])
def update_workflow(workflow_id):
    workflow_file = WORKFLOWS_DIR / f"{Path(workflow_id).name}.json"
    if not workflow_file.is_file(): abort(404)
    data = request.get_json()
    with open(workflow_file, 'r', encoding='utf-8') as f: existing_data = json.load(f)
    existing_data.update({ "name": data.get('name', existing_data['name']), "nodes": data.get('nodes', existing_data['nodes']), "connections": data.get('connections', existing_data['connections']), "updatedAt": datetime.now(timezone.utc).isoformat() })
    with open(workflow_file, 'w', encoding='utf-8') as f: json.dump(existing_data, f, indent=2)
    return jsonify(existing_data), 200

@app.route('/api/workflows/<workflow_id>', methods=['DELETE'])
def delete_workflow(workflow_id):
    workflow_file = WORKFLOWS_DIR / f"{Path(workflow_id).name}.json"
    if not workflow_file.is_file(): abort(404)
    try:
        workflow_file.unlink()
        return jsonify({"message": "Workflow deleted successfully"}), 200
    except Exception as e:
        return jsonify({"error": f"Error deleting workflow: {e}"}), 500

def execute_gemini_call(instruction):
    config = get_config(); api_key = config.get('gemini_api_key')
    if not api_key: abort(400, description="Gemini API key not set in Settings.")
    try:
        genai.configure(api_key=api_key)
        model = genai.GenerativeModel('gemini-1.0-pro')
        response = model.generate_content(instruction)
        if not response.parts and hasattr(response, 'prompt_feedback') and response.prompt_feedback.block_reason:
            return None, f"Request blocked. Reason: {response.prompt_feedback.block_reason.name}"
        return response.text, None
    except Exception as e: return None, f"Gemini API Error: {str(e)}"

@app.route('/api/enhance', methods=['POST'])
def enhance_prompt():
    data = request.get_json(); instruction = ("Refine and enhance the following prompt. Return ONLY the improved prompt text, without any preamble. Original Prompt:\n---\n" + data['prompt'])
    text, error = execute_gemini_call(instruction)
    if error: return jsonify({"error": error}), 500
    return jsonify({"enhanced_prompt": text})

@app.route('/api/run', methods=['POST'])
def run_prompt():
    data = request.get_json();
    text, error = execute_gemini_call(data['prompt'])
    if error: return jsonify({"error": error}), 500
    return jsonify({"response": text})

# --- NEW, RELIABLE QUIT ENDPOINT ---
@app.route('/api/quit', methods=['POST'])
def quit_app():
    """Shuts down the application process."""
    # Use os.kill to send a SIGINT signal to the current process.
    # This is a more forceful but reliable way to terminate the app.
    print("Shutdown signal received. Terminating application.")
    os.kill(os.getpid(), signal.SIGINT)
    return jsonify({"message": "Server is shutting down..."})

# --- NEW, ROBUST MAIN EXECUTION BLOCK ---
if __name__ == '__main__':
    # Define host and port
    HOST = "127.0.0.1"
    PORT = 5000
    
    # URL for the browser to open
    url = f"http://{HOST}:{PORT}"

    # Run the Flask app in a separate thread
    flask_thread = threading.Thread(target=lambda: serve(app, host=HOST, port=PORT))
    flask_thread.daemon = True
    flask_thread.start()

    # Welcome message
    print(f"Welcome to PromptForge! Starting server at {url}")

    # Give the server a moment to start up, then open the browser
    time.sleep(1) 
    webbrowser.open_new(url)

    # Keep the main thread alive to wait for the shutdown signal
    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        print("Application shut down.")