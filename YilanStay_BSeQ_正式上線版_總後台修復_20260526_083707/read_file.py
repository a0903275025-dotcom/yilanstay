
import sys

def read_file_safe(path):
    encodings = ['utf-8', 'utf-16', 'utf-16-le', 'utf-16-be', 'utf-8-sig']
    for enc in encodings:
        try:
            with open(path, 'r', encoding=enc) as f:
                content = f.read()
                print(f"--- Encoding: {enc} ---")
                print(content[:2000]) # Print first 2000 chars
                return
        except Exception:
            continue
    print("Could not read file with common encodings.")

if __name__ == "__main__":
    if len(sys.argv) > 1:
        read_file_safe(sys.argv[1])
    else:
        print("Usage: python read_file.py <path>")
