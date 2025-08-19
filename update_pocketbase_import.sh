#!/bin/bash

# Directory containing the files
DIR="/home/timothy/Workbench_OttoSped/2025-02_buildTMS/frontend/src/components"

# Find all .jsx files with the old import
find "$DIR" -type f -name "*.jsx" -print0 | xargs -0 sed -i 's|import { pb } from '"'"'../pocketbase'"'"';|import { pb } from '"'"'../services/pocketbase'"'"';|g'

echo "Updated PocketBase import in all modal components."
