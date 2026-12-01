# seed.py
# Seeds predefined reference data for skills, careers, and interest areas.
# Safe to run multiple times: only inserts rows that do not exist yet.

from database import Base, engine, SessionLocal
from models import Skill, Career, InterestArea

# Predefined list of interest areas.
INTEREST_AREAS = [
    "Web Development",
    "Data and Analytics",
    "Artificial Intelligence and ML",
    "Cybersecurity",
    "Cloud and DevOps",
    "Embedded and IoT",
    "Software Engineering",
    "Core Engineering and Design",
]

# Predefined list of careers with domains.
CAREERS = [
    {"title": "Software Developer", "domain": "Software Engineering"},
    {"title": "Web Developer", "domain": "Web Development"},
    {"title": "Data Analyst", "domain": "Data and Analytics"},
    {"title": "Machine Learning Engineer", "domain": "Artificial Intelligence and ML"},
    {"title": "Cloud and DevOps Engineer", "domain": "Cloud and DevOps"},
    {"title": "Cybersecurity Analyst", "domain": "Cybersecurity"},
    {"title": "Embedded Systems Engineer", "domain": "Embedded and IoT"},
    {"title": "Core Engineering Role", "domain": "Core Engineering and Design"},
]

# Predefined list of skills with categories.
SKILLS = [
    # Programming
    {"name": "Python", "category": "Programming"},
    {"name": "Java", "category": "Programming"},
    {"name": "C and C++", "category": "Programming"},
    {"name": "JavaScript", "category": "Programming"},
    {"name": "Object-Oriented Programming", "category": "Programming"},
    {"name": "Data Structures", "category": "Programming"},
    {"name": "Algorithms", "category": "Programming"},
    # Web
    {"name": "HTML and CSS", "category": "Web"},
    {"name": "React basics", "category": "Web"},
    {"name": "Node.js", "category": "Web"},
    {"name": "REST APIs", "category": "Web"},
    {"name": "FastAPI or Flask", "category": "Web"},
    # Data
    {"name": "SQL", "category": "Data"},
    {"name": "Data Analysis with Pandas", "category": "Data"},
    {"name": "Data Visualization", "category": "Data"},
    {"name": "Statistics", "category": "Data"},
    {"name": "Excel", "category": "Data"},
    # AI
    {"name": "Machine Learning basics", "category": "AI"},
    {"name": "Deep Learning basics", "category": "AI"},
    # Systems and Cloud
    {"name": "Operating Systems", "category": "Systems and Cloud"},
    {"name": "Computer Networks", "category": "Systems and Cloud"},
    {"name": "Linux", "category": "Systems and Cloud"},
    {"name": "Cloud basics", "category": "Systems and Cloud"},
    {"name": "Docker basics", "category": "Systems and Cloud"},
    # Security
    {"name": "Cybersecurity basics", "category": "Security"},
    # Embedded
    {"name": "Embedded C", "category": "Embedded"},
    {"name": "Arduino and Raspberry Pi", "category": "Embedded"},
    # Core Engineering
    {"name": "CAD basics", "category": "Core Engineering"},
    {"name": "MATLAB basics", "category": "Core Engineering"},
    # Design
    {"name": "UI/UX design", "category": "Design"},
    # Tools
    {"name": "Git and GitHub", "category": "Tools"},
    # Soft Skills
    {"name": "Problem solving", "category": "Soft Skills"},
    {"name": "Communication", "category": "Soft Skills"},
    {"name": "Teamwork", "category": "Soft Skills"},
    {"name": "Technical writing", "category": "Soft Skills"},
]


def seed_database():
    """Insert initial reference data if not already present."""
    # Ensure all tables exist before inserting records.
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    interest_areas_added = 0
    careers_added = 0
    skills_added = 0

    try:
        # Seed interest areas
        for name in INTEREST_AREAS:
            existing = db.query(InterestArea).filter(InterestArea.name == name).first()
            if not existing:
                db.add(InterestArea(name=name))
                interest_areas_added += 1

        # Seed careers
        for item in CAREERS:
            existing = db.query(Career).filter(Career.title == item["title"]).first()
            if not existing:
                db.add(Career(title=item["title"], domain=item["domain"]))
                careers_added += 1

        # Seed skills
        for item in SKILLS:
            existing = db.query(Skill).filter(Skill.name == item["name"]).first()
            if not existing:
                db.add(Skill(name=item["name"], category=item["category"]))
                skills_added += 1

        db.commit()

        total_added = interest_areas_added + careers_added + skills_added
        print("Seed completed successfully:")
        print(f"  - Interest areas added: {interest_areas_added}")
        print(f"  - Careers added: {careers_added}")
        print(f"  - Skills added: {skills_added}")
        print(f"Total rows added: {total_added}")

    except Exception as error:
        db.rollback()
        print(f"Error during database seed: {error}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
