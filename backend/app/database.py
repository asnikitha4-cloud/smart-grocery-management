import sqlite3
from pathlib import Path

from flask import current_app, g


SCHEMA_PATH = Path(__file__).resolve().parents[2] / 'database' / 'schema.sql'


def get_db() -> sqlite3.Connection:
	if 'database' not in g:
		database_path = current_app.config['DATABASE']
		if database_path != ':memory:':
			Path(database_path).parent.mkdir(parents=True, exist_ok=True)
		connection = sqlite3.connect(
			database_path,
			timeout=current_app.config.get('DATABASE_TIMEOUT_SECONDS', 30),
			isolation_level=None,
		)
		connection.row_factory = sqlite3.Row
		connection.execute('PRAGMA foreign_keys = ON')
		connection.execute('PRAGMA busy_timeout = 30000')
		if database_path != ':memory:':
			connection.execute('PRAGMA journal_mode = WAL')
		g.database = connection
	return g.database


def close_db(_error=None) -> None:
	connection = g.pop('database', None)
	if connection is not None:
		connection.close()


def init_db(app) -> None:
	database_path = app.config['DATABASE']
	if database_path != ':memory:':
		Path(database_path).parent.mkdir(parents=True, exist_ok=True)
	connection = sqlite3.connect(database_path, timeout=app.config.get('DATABASE_TIMEOUT_SECONDS', 30))
	try:
		connection.execute('PRAGMA foreign_keys = ON')
		connection.executescript(SCHEMA_PATH.read_text(encoding='utf-8'))
	finally:
		connection.close()
