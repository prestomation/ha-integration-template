"""The unit tier must pass in the copy of the repository that mutmut makes.

mutmut runs the suite in a copy that holds only the source, the tests and the
``also_copy`` paths of ``[tool.mutmut]``. A unit test that reads another file fails
there, and the mutation gate then fails on the next PR that changes mutable Python,
not on the PR that caused the fault. This test makes the same copy and runs the unit
tier in it, so the PR that causes the fault fails.

It runs the tests and does not scan their source for paths. A scan cannot see a path
that a script under test builds.
"""

from __future__ import annotations

import os
import shutil
import subprocess
import sys
import tomllib
from pathlib import Path

import pytest

_ROOT = Path(__file__).resolve().parents[2]
_CONFIG = tomllib.loads((_ROOT / "pyproject.toml").read_text())["tool"]["mutmut"]
# mutmut always copies these 2, with no entry in `also_copy`.
_ALWAYS_COPIED = ["tests", "pyproject.toml"]


def _copy_like_mutmut(target: Path) -> None:
    """Copy what mutmut copies, in its order.

    As in mutmut, a bare file gets no parent directory, so a file entry that is
    before the entry that makes its directory fails here too.
    """
    # Installed packages and caches only make the copy slow.
    ignore = shutil.ignore_patterns("node_modules", "__pycache__")
    for name in [*_CONFIG["source_paths"], *_CONFIG["also_copy"], *_ALWAYS_COPIED]:
        source = _ROOT / name
        if source.is_dir():
            shutil.copytree(source, target / name, ignore=ignore, dirs_exist_ok=True)
        else:
            shutil.copy2(source, target / name)


@pytest.mark.skipif(
    "MUTANT_UNDER_TEST" in os.environ,
    reason="mutmut already runs the suite in its copy",
)
def test_the_unit_tier_passes_in_the_mutmut_copy(tmp_path: Path) -> None:
    # As with mutmut, the copy is a directory in a git repository that tracks no file
    # of the copy. Some scripts call git, and some tests skip when `.git` is not there.
    subprocess.run(["git", "init", "-q"], cwd=tmp_path, check=True)
    copy = tmp_path / "mutants"
    copy.mkdir()
    _copy_like_mutmut(copy)

    result = subprocess.run(
        [
            sys.executable,
            "-m",
            "pytest",
            *_CONFIG["pytest_add_cli_args_test_selection"],
            *_CONFIG["pytest_add_cli_args"],
            f"--ignore=tests/unit/{Path(__file__).name}",
            "-q",
            "--tb=line",
            "-p",
            "no:cacheprovider",
        ],
        cwd=copy,
        capture_output=True,
        text=True,
        check=False,
    )

    assert result.returncode == 0, (
        "The unit tier fails in the copy that mutmut makes. If a test reads a file "
        "that is not there, add it to `also_copy` in `[tool.mutmut]` (pyproject.toml)."
        "\n"
        f"{result.stdout[-4000:]}{result.stderr[-2000:]}"
    )
