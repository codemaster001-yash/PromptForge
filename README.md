# PromptForge

PromptForge is a fully functional, responsive, single-page web application (SPA) that runs locally. It serves as a powerful tool for prompt engineers to create, manage, reuse, and enhance prompt templates efficiently.

## Features

-   **Local First**: All your data is stored locally on your machine.
-   **Work Categories**: Organize your prompt templates into high-level "Work" categories.
-   **Dynamic Templates**: Create templates with variables like `{topic}` or `{audience}`.
-   **Prompt Generation**: Easily generate final prompts by filling in your defined variables.
-   **AI Enhancement**: Integrate with Google's Gemini API to enhance and improve your generated prompts.
-   **Responsive Design**: A clean, dark-mode interface that works on all screen sizes.
-   **No External Frameworks**: Built with vanilla JavaScript, Python (Flask), HTML, and CSS for maximum clarity and control.

## Prerequisites

-   Python 3.6+
-   `pip` (Python package installer)

## Setup & Installation

1.  **Clone or Download:**
    Place all the project files (`app.py`, `requirements.txt`, `README.md`, and the `static` & `templates` folders) into a single directory named `PromptForge`.

2.  **Navigate to the Project Directory:**
    Open your terminal or command prompt and change to the `PromptForge` directory.
    ```sh
    cd path/to/PromptForge
    ```

3.  **Create a Virtual Environment (Recommended):**
    ```sh
    # For macOS/Linux
    python3 -m venv venv
    source venv/bin/activate

    # For Windows
    python -m venv venv
    .\\venv\\Scripts\\activate
    ```

4.  **Install Dependencies:**
    Install the required Python packages using `requirements.txt`.
    ```sh
    pip install -r requirements.txt
    ```

## How to Run the Application

1.  **Start the Backend Server:**
    With your virtual environment activated and while in the `PromptForge` directory, run the following command:
    ```sh
    python app.py
    ```
    You should see output indicating the server is running, typically at `http://127.0.0.1:5000`.

2.  **Open the Application in Your Browser:**
    Open your web browser and navigate to:
    [http://127.0.0.1:5000](http://127.0.0.1:5000)

    The PromptForge interface should load.

## Data Storage

The application will automatically create a folder named `prompt_forge_data` in your user's **Documents** directory (`~/Documents/prompt_forge_data`). This folder will contain:

-   `config.json`: Stores your Gemini API key securely.
-   `works/`: A directory containing sub-directories for each "Work" category you create. Each template is stored as a `.json` file within its respective category folder.

You will be prompted to enter your Gemini API key the first time you use the "Enhance with AI" feature. This key is stored locally in the `config.json` file and is **never** stored in your browser.
