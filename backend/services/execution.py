import subprocess
import sys
import tempfile
from pathlib import Path

from models.database import get_settings


def run_python_snippet(code: str) -> tuple[str, str, int, bool]:
    """
    Run Python in a subprocess with timeout.
    Writes code to a temp file to avoid shell injection.
    """
    settings = get_settings()
    timeout = max(1, settings.code_execution_timeout_seconds)
    timed_out = False
    stdout = ""
    stderr = ""
    exit_code = 1

    with tempfile.NamedTemporaryFile("w", suffix=".py", delete=False, encoding="utf-8") as f:
        f.write(code)
        path = f.name

    try:
        proc = subprocess.run(
            [sys.executable, path],
            capture_output=True,
            text=True,
            timeout=timeout,
            cwd=str(Path(path).parent),
        )
        stdout = proc.stdout or ""
        stderr = proc.stderr or ""
        exit_code = proc.returncode
    except subprocess.TimeoutExpired:
        timed_out = True
        stderr = f"Execution exceeded {timeout}s and was terminated."
        exit_code = -1
    finally:
        try:
            Path(path).unlink(missing_ok=True)
        except OSError:
            pass

    return stdout, stderr, exit_code, timed_out
