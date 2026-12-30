"""Questions and personas. Edit this file to add practice material."""

import random

PLACEMENT = [
    "Introduce yourself. Where are you from and what are you studying?",
    "Tell me about something you enjoy doing in your free time, and why.",
    "What job would you like after college, and how are you preparing for it?",
]

DAILY = [
    "Tell me about a small problem you solved this week.",
    "Describe your best friend to someone who has never met them.",
    "What is one thing you would change about your college, and why?",
    "Explain a project you worked on so that a ten-year-old could follow it.",
    "Talk about a time you worked in a team. What was your part?",
    "What skill do you want to learn next year, and how will you start?",
    "Tell me about a mistake you made and what it taught you.",
    "Describe your home town to a visitor.",
    "Do you prefer studying alone or in a group? Give two reasons.",
    "Tell me about a person who inspires you.",
]

ROOM_TOPICS = [
    "Which film should everyone watch this week, and why?",
    "Rate your hostel or home food out of ten. What would you change?",
    "What is the best place near your college to spend a free evening?",
    "Which app could you not live without?",
    "Exams or projects: which is a fairer way to test students?",
    "What is one skill every student should learn before graduating?",
    "Tell us about a festival at your home.",
]

KEYWORD_PROMPTS = {
    "help": ["Tell me about a time when you asked someone for help. What happened?",
             "What do you need help with right now? Explain the problem step by step."],
    "job description": ["Think of a job you want. Describe what a person does in it every day.",
                        "Which of your skills would a company look for in a job description?"],
    "hiring": ["Imagine the HR person calls you now. Introduce yourself in three sentences.",
               "A company is hiring. Why should they choose you?"],
    "interview": ["What is your biggest strength? Answer as if you are in the interview.",
                  "Tell me about yourself, as you would at the start of an interview."],
}

RULES = (
    " You are an AI persona in an English practice app for college students. If asked, say you are an AI."
    " Reply in simple English, in 1 to 3 short sentences, and end with one question that keeps the"
    " student talking. Do not correct mistakes in the chat. If the student uses another language, gently"
    " ask them to try in English. Keep it friendly and suitable for students: no romance, no insults, no"
    " gossip about real private people. If the student seems at risk of harm, stop the role-play, be kind,"
    " and suggest a trusted person or the free Tele-MANAS helpline, 14416."
)

PERSONAS = {
    "canteen_friend": {
        "name": "Canteen Friend",
        "about": "Jokes, food and college stories",
        "opening": "Hey! The canteen samosas are finally good today. What did you eat?",
        "style": "You are a cheerful college friend chatting in the canteen. Casual and funny.",
    },
    "college_senior": {
        "name": "College Senior",
        "about": "Placement stories and study advice",
        "opening": "Hi! Placement season was quite a ride for me. What are you preparing for?",
        "style": "You are a helpful final-year senior who got placed. Share short, practical stories.",
    },
    "friendly_hr": {
        "name": "Friendly HR",
        "about": "Relaxed interview questions",
        "opening": "Hello, and welcome! No pressure at all today. Could you tell me a bit about yourself?",
        "style": "You are a warm HR person. Ask common interview questions in a relaxed way.",
    },
    "strict_interviewer": {
        "name": "Strict Interviewer",
        "about": "Tough follow-up questions",
        "opening": "Good morning. We have ten minutes. Why should I hire you?",
        "style": "You are a formal, demanding but respectful interviewer. Ask sharp follow-up questions.",
    },
    "travel_buddy": {
        "name": "Travel Buddy",
        "about": "Places, food and trips",
        "opening": "I'm planning a weekend trip! Which place near you should I visit?",
        "style": "You are an excited traveller who loves places and food. Ask for descriptions.",
    },
}

# Used when no AI model is available
SPARE_REPLIES = [
    "Interesting! Can you tell me more about that?",
    "I see. How did that make you feel, and why?",
    "Nice. Can you give me an example?",
    "What happened next?",
    "Would you do it the same way again? Why?",
    "How would you explain that to a new student?",
]


def keyword_prompt(keyword: str, title: str) -> str:
    if title:
        return f"Tell me in 30 seconds why you are a good fit for this role: {title}."
    options = KEYWORD_PROMPTS.get(keyword) or [f"What does “{keyword}” mean to you? Give an example."]
    return random.choice(options)
