"""Small, conservative router that avoids spending search credits on timeless questions."""
import re

LIVE_TERMS = re.compile(r"\b(latest|current|today|today's|now|news|recent|live|price|prices|release|released|announcement|announced|score|update|updates|current events|search (?:the )?web|look up|find online)\b", re.I)
NEWS_TERMS = re.compile(r"\b(news|cricket|ipl|election|breaking|announcement|announced|current events)\b", re.I)

def needs_web_search(message: str) -> bool:
    return bool(LIVE_TERMS.search(message))

def search_topic(message: str) -> str:
    return "news" if NEWS_TERMS.search(message) else "general"
