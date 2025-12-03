import os
from typing import Any, Dict, List, Optional
from pymongo import MongoClient
from pymongo.database import Database
from dotenv import load_dotenv

# Import the global db instance when available
from config.database import db as global_db

load_dotenv()
DEFAULT_DB_NAME = None

def _resolve_db(db_or_client: Any) -> Database:
	"""Resolve a database object from a client or database instance"""
	# If None provided, use the global db instance
	if db_or_client is None:
		return global_db.db

	if isinstance(db_or_client, Database):
		return db_or_client
	if isinstance(db_or_client, MongoClient):
		# If a specific client provided, use its default DB
		return db_or_client[global_db.db.name]
	if hasattr(db_or_client, "db") and isinstance(db_or_client.db, Database):
		return db_or_client.db
	if hasattr(db_or_client, "database") and isinstance(db_or_client.database, Database):
		return db_or_client.database
	if isinstance(db_or_client, dict):
		client = db_or_client.get("client") or db_or_client.get("db") or db_or_client.get("database")
		if isinstance(client, (MongoClient, Database)):
			return _resolve_db(client)
	raise TypeError("Expected pymongo Database or MongoClient (or wrapper). Got: %r" % type(db_or_client))

def get_collection(db_or_client: Any, name: str):
	db_resolved = _resolve_db(db_or_client)
	return db_resolved.get_collection(name)

def save_interaction(interaction_doc: Dict, db_or_client: Any = None) -> Optional[str]:
	"""Insert an interaction document into the interactions collection.

	This function accepts either (interaction_doc) and uses the global DB,
	or (interaction_doc, db_or_client) to specify a different DB/client.
	"""
	try:
		col = get_collection(db_or_client, "interactions")
		result = col.insert_one(interaction_doc)
		return str(result.inserted_id)
	except Exception as e:
		print(f"❌ Failed to save interaction: {e}")
		return None

def fetch_user_history(db_or_client: Any, user_id: str, limit: int = 50) -> List[Dict]:
	"""Fetch the latest interactions for a user from assignments collection"""
	try:
		col = get_collection(db_or_client, "interactions")
		cursor = col.find({"user_id": user_id}).sort("created_at", -1).limit(limit)
		return list(cursor)
	except Exception as e:
		print(f"History fetch error: {e}")
		return []