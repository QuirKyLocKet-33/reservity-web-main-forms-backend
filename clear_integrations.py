from db.database import SessionLocal, meta_integrations
session = SessionLocal()
session.execute(meta_integrations.delete())
session.commit()
print("All Meta integrations have been cleared from the database!")
