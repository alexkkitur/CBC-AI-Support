from pymongo import MongoClient
import os

class Database:
    _instance = None
    
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(Database, cls).__new__(cls)
            cls._instance._initialize()
        return cls._instance
    
    def _initialize(self):
        MONGODB_URI = os.getenv("MONGODB_URI")
        if not MONGODB_URI:
            raise ValueError("MONGODB_URI not found in .env file")
        
        print("Connecting to MongoDB Atlas...")
        self.client = MongoClient(MONGODB_URI)
        self.db = self.client["cbc_ai_db"]
        
        # Collections
        self.users = self.db["users"]
        self.assignments = self.db["assignments"]
        self.password_resets = self.db["password_resets"]
        self.analytics = self.db["analytics"]
        self.sessions = self.db["sessions"]
        self.conversations = self.db["conversations"]
        
        print("MongoDB connected successfully.")
    
    def get_collection(self, collection_name):
        return self.db[collection_name]

# Global database instance
db = Database()