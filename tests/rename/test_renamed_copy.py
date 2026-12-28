"""A new project starts with green tests.

Each test renames a copy of this repository with ``scripts/rename.py`` and runs the
unit tier of the copy. The script rewrites the unit tests too, so a unit test that
holds a placeholder can pass here and fail in each new project.

This tier has its own directory and its own CI job, for 2 reasons:

* A run of the unit tier includes ``test_mutation_also_copy.py``, which runs the unit
  tier again. In ``tests/unit``, this test would thus start itself again with no end.
* It runs the full unit tier for each domain. That is too slow for the unit tier, which
  mutmut runs for each mutant.

A renamed project has no placeholder left, so it can delete this directory, its runner
``ci/test-python-rename.sh`` and the ``rename`` job in ``test.yml``.
"""

from __future__ import annotations

import shutil
import subprocess
import sys
from pathlib import Path

import pytest

_ROOT = Path(__file__).resolve().parents[2]
# Built from pieces, so that a rename of this repository does not rewrite them.
_EX = "".join(["e", "x"])
_PLACEHOLDER_DOMAIN = f"{_EX}ample_integration"


def _run(command: list[str], cwd: Path) -> subprocess.CompletedProcess[str]:
    return subprocess.run(command, cwd=cwd, capture_output=True, text=True, check=False)


def _git(cwd: Path, *args: str) -> str:
    result = _run(["git", *args], cwd)
    assert result.returncode == 0, result.stderr
    return result.stdout


def _copy_repository(target: Path) -> None:
    """Copy each file that git does not ignore, with uncommitted changes."""
    names = _git(_ROOT, "ls-files", "-z", "--cached", "--others", "--exclude-standard")
    for name in filter(None, names.split("\0")):
        source = _ROOT / name
        # A file that is deleted but not committed is still in the index.
        if source.is_file():
            (target / name).parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(source, target / name)
    _git(target, "init", "-q")
    _git(target, "add", "-A")
    # A new project has a commit, and a docs test reads `HEAD`.
    config = ["user.name=test", "user.email=test@example.com", "commit.gpgsign=false"]
    options = [part for value in config for part in ("-c", value)]
    _git(target, *options, "commit", "-q", "-m", "Start from the template")


@pytest.mark.parametrize(
    ("domain", "display"),
    [
        ("garden_log", "Garden Log"),
        # The new name starts with the CSS and id prefix of the template.
        (f"{_EX}_lab", "Ex Lab"),
    ],
)
def test_the_unit_tier_passes_after_a_rename(
    tmp_path: Path, domain: str, display: str
) -> None:
    copy = tmp_path / "project"
    copy.mkdir()
    _copy_repository(copy)

    rename = _run([sys.executable, "scripts/rename.py", domain, display], copy)
    assert rename.returncode == 0, rename.stdout + rename.stderr

    assert not (copy / "custom_components" / _PLACEHOLDER_DOMAIN).exists()
    # Only the script itself keeps the placeholder.
    left = _run(["git", "grep", "-l", _PLACEHOLDER_DOMAIN], copy).stdout.split()
    assert left == ["scripts/rename.py"]

    unit = _run(
        [
            sys.executable,
            "-m",
            "pytest",
            "tests/unit",
            "-q",
            "--tb=short",
            "-p",
            "no:pytest_homeassistant",
            "-p",
            "no:cacheprovider",
        ],
        copy,
    )
    assert unit.returncode == 0, unit.stdout[-6000:] + unit.stderr[-2000:]
