import http.server
import socketserver
import threading
import time
import json
import base64
import os
import sys
from pathlib import Path
from urllib.parse import quote

try:
    from selenium import webdriver
    from selenium.webdriver.common.by import By
    from selenium.webdriver.support.ui import WebDriverWait
    from selenium.webdriver.support import expected_conditions as EC
    from selenium.webdriver.chrome.service import Service
    from webdriver_manager.chrome import ChromeDriverManager
except ImportError:
    print("Selenium or webdriver-manager not installed. Install with:")
    print("pip install selenium webdriver-manager")
    sys.exit(1)

PROJECT_ROOT = str(Path(__file__).parent.parent)
STATIC_PDFS_DIR = os.path.join(PROJECT_ROOT, 'static', 'pdfs')
os.makedirs(STATIC_PDFS_DIR, exist_ok=True)

# Start a simple HTTP server in a background thread
PORT = 8000
Handler = http.server.SimpleHTTPRequestHandler

def start_server():
    os.chdir(PROJECT_ROOT)
    with socketserver.TCPServer(("", PORT), Handler) as httpd:
        print(f"Static server running at http://localhost:{PORT}")
        httpd.serve_forever()

server_thread = threading.Thread(target=start_server, daemon=True)
server_thread.start()
time.sleep(1)  # Give server time to start

print("Starting PDF generation...")

try:
    options = webdriver.ChromeOptions()
    options.add_argument("--headless")
    options.add_argument("--disable-gpu")
    
    driver = webdriver.Chrome(service=Service(ChromeDriverManager().install()), options=options)
    driver.set_window_size(1200, 1600)
    
    # Load the app
    driver.get(f"http://localhost:{PORT}/index.html")
    print("Waiting for app to load...")
    
    # Wait for employees to be loaded
    WebDriverWait(driver, 15).until(
        lambda d: d.execute_script("return window.app && window.app.employees && window.app.employees.length > 0")
    )
    
    # Get employees list
    employees = driver.execute_script("return window.app.employees")
    print(f"Found {len(employees)} employees")
    
    # Generate PDF for each employee
    for emp in employees:
        emp_id = emp.get('id')
        surname = emp.get('surname', 'unknown')
        name = emp.get('name', 'unknown')
        
        print(f"Generating PDF for {surname}_{name}...", end=" ", flush=True)
        
        # Call exportEmployeeToPDF with returnDataUri option
        try:
            data_uri = driver.execute_script(f"""
                return (async () => {{
                    return await window.app.exportEmployeeToPDF({emp_id}, {{ returnDataUri: true }});
                }})();
            """)
            
            if not data_uri:
                print("FAILED (no dataUri)")
                continue
            
            # Parse data URI and extract base64
            if not data_uri.startswith('data:application/pdf;base64,'):
                print("FAILED (unexpected format)")
                continue
            
            base64_data = data_uri.replace('data:application/pdf;base64,', '')
            pdf_bytes = base64.b64decode(base64_data)
            
            # Save to file
            safe_surname = surname.replace('/', '_').replace('\\', '_')
            safe_name = name.replace('/', '_').replace('\\', '_')
            filename = f"Личное_дело_{safe_surname}_{safe_name}.pdf"
            filepath = os.path.join(STATIC_PDFS_DIR, filename)
            
            with open(filepath, 'wb') as f:
                f.write(pdf_bytes)
            
            print(f"OK ({len(pdf_bytes)} bytes)")
        except Exception as e:
            print(f"ERROR: {e}")
    
    driver.quit()
    print("\nGeneration complete!")
    print(f"PDFs saved to: {STATIC_PDFS_DIR}")
    
except Exception as e:
    print(f"Error: {e}")
    sys.exit(1)
