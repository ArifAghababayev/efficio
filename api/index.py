"""Vercel entry point: serves the FastAPI app from ml/api.py at /api/* on the same address as the website."""
import importlib.util
import pathlib
import sys

ML = pathlib.Path(__file__).resolve().parent.parent / "ml"
sys.path.insert(0, str(ML))                     # so ml/api.py can import config, ml_engine, generate_data

_spec = importlib.util.spec_from_file_location("efficio_ml_api", ML / "api.py")
_mod = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_mod)
app = _mod.app
