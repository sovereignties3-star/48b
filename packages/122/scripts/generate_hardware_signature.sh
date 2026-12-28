#!/bin/bash

# Set the path to the legislative document
DOCUMENT_PATH="./save_america_act.txt"  # Replace with the actual path to your document

# Check if the document exists
if [ ! -f "$DOCUMENT_PATH" ]; then
  echo "Error: Document not found at $DOCUMENT_PATH"
  exit 1
fi

# Generate the SHA-256 hash of the document
SHA256_HASH=$(sha256sum "$DOCUMENT_PATH" | awk '{print $1}')

# Check if sha256sum command was successful
if [ -z "$SHA256_HASH" ]; then
  echo "Error: Failed to generate SHA-256 hash."
  exit 1
fi

# Output the SHA-256 hash
echo "SHA256 Hash of Legislative Document:"
echo "$SHA256_HASH"

# Optional: Save the hash to a file (e.g., for inclusion in the signature block)
HASH_FILE="./document_hash.txt"
echo "$SHA256_HASH" > "$HASH_FILE"

echo "SHA256 hash saved to $HASH_FILE"

exit 0