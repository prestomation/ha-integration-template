#!/usr/bin/env bash
# Rename tier: rename a copy of the repository and run the unit tier of the copy.
# Needs git and `pip install pytest PyYAML ruff`. scripts/rename.py runs ruff.
#
# `-p no:pytest_homeassistant`: see ci/test-python-unit.sh.
set -euo pipefail
python -m pytest tests/rename -v -p no:pytest_homeassistant "$@"
