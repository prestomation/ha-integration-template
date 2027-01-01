"""The runs that push coverage data wait for each other.

2 runs that push to the data branch at the same time make the second push fail.
"""

from __future__ import annotations

from pathlib import Path

import yaml

_WORKFLOW = (
    Path(__file__).resolve().parents[2] / ".github/workflows/pytest_coverage.yml"
)


def test_the_runs_that_push_coverage_data_wait_for_each_other() -> None:
    job = yaml.safe_load(_WORKFLOW.read_text("utf-8"))["jobs"]["tests"]
    # A PR run pushes no data, so it gets a group of its own and does not wait.
    # `queue: max` keeps each waiting run. The default cancels the older one.
    assert job["concurrency"] == {
        "group": "coverage-data-"
        "${{ github.event_name == 'pull_request' && github.run_id || 'push' }}",
        "cancel-in-progress": False,
        "queue": "max",
    }
    # A hung run must not keep the queue closed for the default 6 hours.
    assert job["timeout-minutes"] <= 20
