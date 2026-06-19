import os
import time
import requests
import feedparser
from bs4 import BeautifulSoup
from flask import Flask, render_template, jsonify, request

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

# In-memory cache
cache = {
    "data": None,
    "last_fetched": 0
}
CACHE_DURATION = 1800 # 30 minutes in seconds

def fetch_and_parse_feed():
    try:
        # Fetch the feed XML
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
        response = requests.get(FEED_URL, headers=headers, timeout=15)
        if response.status_code != 200:
            print(f"Failed to fetch feed, status code: {response.status_code}")
            return None
        
        # Parse RSS feed
        feed = feedparser.parse(response.text)
        entries = feed.entries
        
        parsed_entries = []
        
        for entry in entries:
            title = entry.get("title", "")
            link = entry.get("link", "")
            updated = entry.get("updated", "")
            summary_html = entry.get("summary", "")
            
            # If summary is missing but content is present
            if not summary_html and "content" in entry:
                summary_html = entry.content[0].value
                
            soup = BeautifulSoup(summary_html, "html.parser")
            
            updates = []
            current_type = None
            current_content = []
            
            # Parse elements sequentially to group content under each H3 heading
            for element in soup.contents:
                if element.name == "h3":
                    # Save the previous block before starting a new one
                    if current_type is not None:
                        html_str = "".join(str(e) for e in current_content)
                        updates.append({
                            "type": current_type,
                            "html": html_str.strip(),
                            "text": BeautifulSoup(html_str, "html.parser").get_text().strip()
                        })
                    current_type = element.get_text().strip()
                    current_content = []
                else:
                    if current_type is not None:
                        current_content.append(element)
                    elif element.name is not None or str(element).strip():
                        # If content appears before any h3 tag, group it as standard "Update"
                        if current_type is None:
                            current_type = "Update"
                        current_content.append(element)
                        
            # Save the final block
            if current_type is not None:
                html_str = "".join(str(e) for e in current_content)
                updates.append({
                    "type": current_type,
                    "html": html_str.strip(),
                    "text": BeautifulSoup(html_str, "html.parser").get_text().strip()
                })
                
            parsed_entries.append({
                "date": title,
                "updated": updated,
                "link": link,
                "updates": updates
            })
            
        return parsed_entries
    except Exception as e:
        print(f"Error fetching/parsing feed: {e}")
        return None

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/release-notes")
def get_release_notes():
    force_refresh = request.args.get("refresh", "false").lower() == "true"
    now = time.time()
    
    if force_refresh or cache["data"] is None or (now - cache["last_fetched"]) > CACHE_DURATION:
        data = fetch_and_parse_feed()
        if data is not None:
            cache["data"] = data
            cache["last_fetched"] = now
            
    if cache["data"] is None:
        return jsonify({"error": "Failed to fetch or parse release notes. Please try again."}), 500
        
    return jsonify({
        "last_fetched": cache["last_fetched"],
        "entries": cache["data"]
    })

if __name__ == "__main__":
    # We use port 5001 since macOS AirPlay sometimes conflicts with 5000
    app.run(debug=True, host="127.0.0.1", port=5001)
