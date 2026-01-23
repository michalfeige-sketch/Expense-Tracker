# SmartWash Pro 🧺

SmartWash Pro is an intelligent web application designed to simplify laundry care. It uses AI (OpenAI GPT-4o) to analyze clothing labels via your camera and provides precise, machine-specific washing instructions.

## ✨ Features

*   **AI Label Analysis**: Instantly decodes laundry symbols and fabric types from a photo.
*   **Machine Matching**: Select your washing machine brand (Samsung, Bosch, LG, etc.) into get tailored program recommendations.
*   **Virtual Closet**: Saves your scan history locally so you can check instructions later.
*   **Smart Warnings**: Alerts you about potential damage risks (e.g., "Hand Wash Only").
*   **Premium UI**: A clean, glassmorphism-inspired interface with dark/light mode support (coming soon).

## 🚀 Getting Started

### Prerequisites

*   A modern web browser (Chrome, Safari, Edge) on Mobile or Desktop.
*   An OpenAI API Key (for real AI analysis).

### Installation

1.  Clone the repository:
    ```bash
    git clone https://github.com/your-username/smartwash-pro.git
    ```
2.  Open `index.html` in your browser.

### Usage

1.  **Configure**: select your washing machine brand from the dashboard.
2.  **Scan**: Click the large camera button and photograph your clothing label.
3.  **Analyze**: The app will process the image and display the recommended program and temperature.
4.  **Save**: Click "Save to Closet" to store the result in your history.

## ⚙️ Configuration

To enable the AI features:
1.  Click the **Settings (⚙️)** icon in the top header.
2.  Enter your **OpenAI API Key**.
3.  The key is stored locally in your browser (LocalStorage) and never sent to our servers.

## 🛠️ Built With

*   **HTML5 & CSS3** (Variables, Flexbox, Grid, Glassmorphism)
*   **Vanilla JavaScript** (ES6+)
*   **OpenAI API** (GPT-4o Vision)

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.
