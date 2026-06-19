# BigQuery Release Radar ⚡

BigQuery Release Radar is a modern, glassmorphic web application built with **Python Flask** and **Vanilla HTML/CSS/JavaScript**. It fetches, parses, categorizes, and displays the latest official Google Cloud BigQuery release notes and provides an integrated workflow to select and share updates directly to X (Twitter).

---

## 🚀 Key Features

* **Real-Time Feed Integration**: Fetches and parses the official Google Cloud BigQuery RSS Feed (`bigquery-release-notes.xml`) sequentially under each heading.
* **Chronological Timeline UI**: Groups and displays updates day-by-day in an elegant visual timeline containing color-coded classification badges.
* **Advanced Classification Filtering**:
  * ⭐ **Features** (Emerald)
  * ⚠️ **Issues** (Rose)
  * 🛑 **Deprecations & Breaking Changes** (Amber)
  * 🟣 **Announcements & Others** (Indigo)
* **Real-Time Search**: Instant full-text search across updates with a quick keyboard shortcut (`Ctrl + K` or `Cmd + K` to focus).
* **Robust In-Memory Caching**: Implements a 30-minute caching mechanism to ensure super-fast loads, with a manual **Refresh Feed** button (and rotating sync spinner) to force update contents on-demand.
* **Integrated X / Twitter Composer**:
  * Select single or multiple updates to share.
  * Real-time dark mode tweet preview card resembling the X interface.
  * Interactive character counter with a circular SVG progress ring (safeguards the 280-character limit).
  * Quick hashtag injection pills (`#BigQuery`, `#GoogleCloud`, `#DataEngineering`, etc.).
  * Direct handoff to X Web Intent.

---

## 🛠️ Technology Stack

* **Backend**: Python 3, Flask, `BeautifulSoup4` (for HTML parsing), and `feedparser` (for RSS parsing).
* **Frontend**: Vanilla HTML5, Vanilla CSS3 (featuring HSL variables, fluid layouts, floating glow blobs, and backdrop-filter glassmorphism), and Vanilla ES6 Javascript (state management & DOM events).
* **Deploy/Development**: macOS/Linux/Windows support, serving on custom port `5001`.

---

## 📦 Getting Started

### 1. Prerequisites
Ensure you have Python 3 installed.

### 2. Run the Server
If you've cloned the repository, navigate to the root directory and start the Flask server using the pre-configured virtual environment:
```bash
# Start the Flask app
./venv/bin/python app.py
```

### 3. Open in Browser
Open your browser and navigate to:
👉 **[http://127.0.0.1:5001](http://127.0.0.1:5001)**

---

## 📸 Technical Architecture

```
[Google Cloud Feed XML] 
       │
       ▼ (Parsed sequentially via BeautifulSoup)
  [Flask API] ─── (30m Cache & Force Sync)
       │
       ▼ (Clean JSON API Endpoint)
[Frontend Dashboard] ─── (Real-Time Search & Pills Filter)
       │
       ▼ (Tweet Selected Updates)
  [X Web Intent]
```

## 📄 License
This project is open-source and independent. All release note contents are copyright Google Cloud.
